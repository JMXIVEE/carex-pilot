import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { authenticate, requireCsrf, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createNotification } from '../services/auditService.js';
import {
  createAppointment,
  getAppointmentByIdForUser,
  listAppointmentsForUser,
  transitionAppointmentStatus,
} from '../services/bookingService.js';
import { searchAndMatchCaretakers } from '../services/matchingService.js';
import { CARE_CATEGORIES, uuidParamSchema } from '../validation/coreSchemas.js';

const router = Router();

const createBookingSchema = z.object({
  caretakerId: z.string().uuid(),
  patientId: z.string().uuid().optional().nullable(),
  requirementId: z.string().uuid().optional().nullable(),
  serviceType: z.enum(CARE_CATEGORIES),
  slotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  endTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  careNotes: z.string().trim().max(1000).optional().default(''),
  address: z.string().trim().max(255).optional().default(''),
  area: z.string().trim().max(120).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
});

const statusUpdateSchema = z.object({
  status: z.enum(['accepted', 'rejected', 'confirmed', 'in_progress', 'completed', 'cancelled']),
});

const instantCareSchema = z.object({
  patientId: z.string().uuid().optional().nullable(),
  careType: z.enum(CARE_CATEGORIES),
  city: z.string().trim().min(2).max(80),
  area: z.string().trim().max(120).optional().default(''),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  preferredTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  durationHours: z.coerce.number().min(1).max(12).default(2),
  notes: z.string().trim().max(600).optional().default(''),
});

// --- Appointments ---
router.get('/', authenticate, async (req, res, next) => {
  try {
    const appointments = await listAppointmentsForUser(req.user);
    res.json({ appointments });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  authenticate,
  requireRole('patient'),
  requireCsrf,
  validate({ body: createBookingSchema }),
  async (req, res, next) => {
    try {
      const result = await createAppointment(req.user, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/:id',
  authenticate,
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const appointment = await getAppointmentByIdForUser(req.params.id, req.user);
      res.json({ appointment });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/status',
  authenticate,
  requireCsrf,
  validate({ params: uuidParamSchema, body: statusUpdateSchema }),
  async (req, res, next) => {
    try {
      const appointment = await transitionAppointmentStatus(
        req.params.id,
        req.user,
        req.body.status
      );
      res.json({ appointment });
    } catch (err) {
      next(err);
    }
  }
);

// --- Instant Care (₹99) ---
router.get('/instant/requests', authenticate, async (req, res, next) => {
  try {
    // Expire overdue searching requests cleanly with [MOCK] refund rule
    const overdue = await db('instant_care_requests')
      .where({ status: 'searching' })
      .where('expires_at', '<', db.fn.now());

    for (const ic of overdue) {
      await db('instant_care_requests').where({ id: ic.id }).update({
        status: 'refunded',
        is_mock_refund: !env.RAZORPAY_KEY_SECRET,
        updated_at: db.fn.now(),
      });
      await createNotification({
        userId: ic.patient_user_id,
        type: 'instant_care_expired',
        title: 'Instant Care Request Expired',
        body: 'No caretaker accepted within the priority window. Your ₹99 request has been marked refunded.',
        link: '/patient',
      }).catch(() => {});
    }

    let q = db('instant_care_requests').orderBy('created_at', 'desc');
    if (req.user.role === 'patient') {
      q = q.where({ patient_user_id: req.user.id });
    } else if (req.user.role === 'caretaker') {
      q = q.whereIn('status', ['searching', 'requested', 'accepted']);
    }
    const requests = await q.limit(50);
    res.json({ requests, feeInr: env.INSTANT_CARE_FEE_INR, expiryMinutes: env.INSTANT_CARE_EXPIRY_MINUTES });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/instant',
  authenticate,
  requireRole('patient'),
  requireCsrf,
  validate({ body: instantCareSchema }),
  async (req, res, next) => {
    try {
      const id = crypto.randomUUID();
      await db('instant_care_requests').insert({
        id,
        patient_user_id: req.user.id,
        patient_id: req.body.patientId || null,
        care_type: req.body.careType,
        city: req.body.city,
        area: req.body.area || null,
        preferred_date: req.body.preferredDate,
        preferred_time:
          req.body.preferredTime.length === 5
            ? `${req.body.preferredTime}:00`
            : req.body.preferredTime,
        duration_hours: req.body.durationHours,
        fee_inr: env.INSTANT_CARE_FEE_INR,
        status: 'pending_payment',
        notes: req.body.notes || null,
      });

      const matches = await searchAndMatchCaretakers(
        {
          careType: req.body.careType,
          city: req.body.city,
          availableNow: true,
          sort: 'best_match',
        },
        req.user
      );

      const request = await db('instant_care_requests').where({ id }).first();
      res.status(201).json({
        request,
        suggestedCaretakers: matches.slice(0, 5),
        disclaimer:
          'Availability is not guaranteed. Instant Care is not an emergency medical service — call local emergency services (112 / 108) for emergencies.',
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
