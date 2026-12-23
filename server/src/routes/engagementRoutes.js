import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/db.js';
import { authenticate, optionalAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import { aiLimiter, contactLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { createNotification } from '../services/auditService.js';
import { generateAssistantReply } from '../services/geminiService.js';
import { coarseIp } from '../utils/crypto.js';
import { uuidParamSchema } from '../validation/coreSchemas.js';

const router = Router();

const assistantSchema = z.object({
  message: z.string().trim().min(1, 'Enter a question').max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1200),
      })
    )
    .max(10)
    .optional()
    .default([]),
});

const reviewSchema = z.object({
  appointmentId: z.string().uuid(),
  professionalism: z.coerce.number().int().min(1).max(5),
  punctuality: z.coerce.number().int().min(1).max(5),
  careQuality: z.coerce.number().int().min(1).max(5),
  communication: z.coerce.number().int().min(1).max(5),
  overallExperience: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(''),
});

const complaintSchema = z.object({
  appointmentId: z.string().uuid().optional().nullable(),
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(1500),
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(190),
  subject: z.string().trim().min(3).max(180),
  message: z.string().trim().min(10).max(2000),
});

// --- CareX AI Assistant (Open to everyone per owner instruction; rate-limited + safety guardrails) ---
router.post(
  '/assistant/chat',
  optionalAuth,
  aiLimiter,
  requireCsrf,
  validate({ body: assistantSchema }),
  async (req, res, next) => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      let usage = null;
      if (req.user?.id) {
        usage = await db('assistant_usage')
          .where({ user_id: req.user.id, usage_date: today })
          .first();
        if (usage && usage.assistant_count >= 100) {
          return res.status(429).json({
            error: 'Daily AI assistant message limit reached. Please try again tomorrow.',
          });
        }
      }

      const reply = await generateAssistantReply(req.body);

      if (req.user?.id) {
        if (usage) {
          await db('assistant_usage')
            .where({ id: usage.id })
            .increment('assistant_count', 1);
        } else {
          await db('assistant_usage').insert({
            id: crypto.randomUUID(),
            user_id: req.user.id,
            usage_date: today,
            search_count: 0,
            assistant_count: 1,
          });
        }
      }

      res.json(reply);
    } catch (err) {
      next(err);
    }
  }
);

// --- Notifications ---
router.get('/notifications', authenticate, async (req, res, next) => {
  try {
    const notifications = await db('notifications')
      .where({ user_id: req.user.id })
      .orderBy('created_at', 'desc')
      .limit(60);
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/notifications/:id/read',
  authenticate,
  requireCsrf,
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const updated = await db('notifications')
        .where({ id: req.params.id, user_id: req.user.id })
        .update({ is_read: true });
      if (!updated) return res.status(404).json({ error: 'Notification not found.' });
      res.json({ read: true });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/notifications/read-all', authenticate, requireCsrf, async (req, res, next) => {
  try {
    await db('notifications')
      .where({ user_id: req.user.id, is_read: false })
      .update({ is_read: true });
    res.json({ readAll: true });
  } catch (err) {
    next(err);
  }
});

// --- Ratings & Reviews (completed appointments only, once per appointment) ---
router.get('/reviews/caretaker/:id', validate({ params: uuidParamSchema }), async (req, res, next) => {
  try {
    const reviews = await db('reviews as r')
      .join('users as u', 'u.id', 'r.patient_user_id')
      .select(
        'r.id',
        'r.professionalism',
        'r.punctuality',
        'r.care_quality',
        'r.communication',
        'r.overall_experience',
        'r.average_score',
        'r.comment',
        'r.created_at',
        'u.full_name as reviewer_name'
      )
      .where({ 'r.caretaker_id': req.params.id, 'r.is_hidden': false })
      .orderBy('r.created_at', 'desc')
      .limit(50);
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews/mine', authenticate, async (req, res, next) => {
  try {
    let q = db('reviews as r')
      .join('caretakers as c', 'c.id', 'r.caretaker_id')
      .join('users as cu', 'cu.id', 'c.user_id')
      .select('r.*', 'cu.full_name as caretaker_name')
      .orderBy('r.created_at', 'desc');

    if (req.user.role === 'patient') q = q.where('r.patient_user_id', req.user.id);
    else if (req.user.role === 'caretaker') q = q.where('c.user_id', req.user.id);

    res.json({ reviews: await q.limit(50) });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/reviews',
  authenticate,
  requireRole('patient'),
  requireCsrf,
  validate({ body: reviewSchema }),
  async (req, res, next) => {
    try {
      const appt = await db('appointments as a')
        .join('caretakers as c', 'c.id', 'a.caretaker_id')
        .select('a.*', 'c.user_id as caretaker_user_id')
        .where({ 'a.id': req.body.appointmentId, 'a.patient_user_id': req.user.id })
        .first();

      if (!appt) {
        return res.status(404).json({ error: 'Appointment not found.' });
      }
      if (appt.status !== 'completed') {
        return res.status(400).json({ error: 'Only completed appointments can be reviewed.' });
      }

      const avg =
        Math.round(
          ((req.body.professionalism +
            req.body.punctuality +
            req.body.careQuality +
            req.body.communication +
            req.body.overallExperience) /
            5) *
            100
        ) / 100;

      const id = crypto.randomUUID();
      await db.transaction(async (trx) => {
        await trx('reviews').insert({
          id,
          appointment_id: appt.id,
          patient_user_id: req.user.id,
          caretaker_id: appt.caretaker_id,
          professionalism: req.body.professionalism,
          punctuality: req.body.punctuality,
          care_quality: req.body.careQuality,
          communication: req.body.communication,
          overall_experience: req.body.overallExperience,
          average_score: avg,
          comment: req.body.comment || null,
        });

        const stats = await trx('reviews')
          .where({ caretaker_id: appt.caretaker_id, is_hidden: false })
          .avg({ avgRating: 'average_score' })
          .count({ cnt: '*' })
          .first();

        await trx('caretakers')
          .where({ id: appt.caretaker_id })
          .update({
            avg_rating: Number(stats.avgRating || 0).toFixed(2),
            review_count: Number(stats.cnt || 0),
          });
      });

      await createNotification({
        userId: appt.caretaker_user_id,
        type: 'review_received',
        title: 'New Care Review Received',
        body: `You received a ${avg.toFixed(1)}/5 review for ${appt.service_type}.`,
        link: '/caretaker',
      }).catch(() => {});

      const review = await db('reviews').where({ id }).first();
      res.status(201).json({ review });
    } catch (err) {
      next(err);
    }
  }
);

// --- Complaints ---
router.get('/complaints', authenticate, async (req, res, next) => {
  try {
    let q = db('complaints').orderBy('created_at', 'desc');
    if (req.user.role !== 'admin') q = q.where({ reporter_id: req.user.id });
    res.json({ complaints: await q.limit(60) });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/complaints',
  authenticate,
  requireCsrf,
  validate({ body: complaintSchema }),
  async (req, res, next) => {
    try {
      const id = crypto.randomUUID();
      await db('complaints').insert({
        id,
        reporter_id: req.user.id,
        appointment_id: req.body.appointmentId || null,
        subject: req.body.subject,
        description: req.body.description,
        status: 'open',
      });
      const complaint = await db('complaints').where({ id }).first();
      res.status(201).json({ complaint });
    } catch (err) {
      next(err);
    }
  }
);

// --- Public Contact Us form (validated, rate-limited, stored in DB) ---
router.post(
  '/contact',
  contactLimiter,
  validate({ body: contactSchema }),
  async (req, res, next) => {
    try {
      const id = crypto.randomUUID();
      await db('contact_messages').insert({
        id,
        name: req.body.name,
        email: req.body.email,
        subject: req.body.subject,
        message: req.body.message,
        status: 'new',
        ip_coarse: coarseIp(req.ip || ''),
      });
      res.status(201).json({
        message: 'Thank you for reaching out. Your message has been recorded for our team.',
      });
    } catch (err) {
      next(err);
    }
  }
);

// --- Public verified showcase (Landing Page — strictly real DB records, labeled if Demo!) ---
router.get('/public/showcase', async (_req, res, next) => {
  try {
    const caretakers = await db('caretakers as c')
      .join('users as u', 'u.id', 'c.user_id')
      .select(
        'c.id',
        'u.full_name as fullName',
        'c.area',
        'c.city',
        'c.experience_years as experienceYears',
        'c.skills',
        'c.hourly_rate_inr as hourlyRateInr',
        'c.avg_rating as avgRating',
        'c.review_count as reviewCount',
        'c.verification_status as verificationStatus',
        'c.is_available_now as isAvailableNow',
        'c.is_demo as isDemo'
      )
      .where('c.verification_status', 'verified')
      .where('u.is_active', true)
      .where('u.is_blocked', false)
      .limit(6);

    const testimonials = await db('reviews as r')
      .join('users as u', 'u.id', 'r.patient_user_id')
      .select('r.id', 'r.average_score as score', 'r.comment', 'r.created_at', 'u.full_name as author')
      .where('r.is_hidden', false)
      .whereNotNull('r.comment')
      .where('r.comment', '!=', '')
      .orderBy('r.created_at', 'desc')
      .limit(6);

    res.json({
      caretakers: caretakers.map((c) => ({
        ...c,
        skills: typeof c.skills === 'string' ? JSON.parse(c.skills) : c.skills || [],
        isDemo: Boolean(c.isDemo),
        isAvailableNow: Boolean(c.isAvailableNow),
      })),
      testimonials,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
