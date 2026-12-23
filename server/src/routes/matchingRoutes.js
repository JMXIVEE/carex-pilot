import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../config/db.js';
import { authenticate, optionalAuth, requireCsrf, requireRole } from '../middleware/auth.js';
import {
  consumeDailySearchQuota,
  getActiveSubscriptionForUser,
} from '../middleware/subscriptionGuard.js';
import { searchAndMatchCaretakers } from '../services/matchingService.js';

const router = Router();

// Public discovery / search (authenticated patients track Free plan daily smart-match limit)
router.get('/search', optionalAuth, async (req, res, next) => {
  try {
    let quota = null;
    if (req.user?.role === 'patient' && req.query.smart === 'true') {
      const sub = await getActiveSubscriptionForUser(req.user.id);
      quota = await consumeDailySearchQuota(req.user.id, sub.plan);
      if (!quota.allowed) {
        return res.status(403).json({
          error: `Daily smart match limit (${quota.limit}) reached on the Free plan. Upgrade to Premium or Family Care for unlimited matching.`,
          code: 'SEARCH_LIMIT_REACHED',
          quota,
        });
      }
    }

    const caretakers = await searchAndMatchCaretakers(req.query, req.user);
    res.json({ caretakers, quota });
  } catch (err) {
    next(err);
  }
});

// Smart match using a saved care_requirement ID
router.get(
  '/requirement/:id',
  authenticate,
  requireRole('patient'),
  async (req, res, next) => {
    try {
      const sub = await getActiveSubscriptionForUser(req.user.id);
      const quota = await consumeDailySearchQuota(req.user.id, sub.plan);
      if (!quota.allowed) {
        return res.status(403).json({
          error: `Daily smart match limit (${quota.limit}) reached on the Free plan. Upgrade to Premium or Family Care for unlimited matching.`,
          code: 'SEARCH_LIMIT_REACHED',
          quota,
        });
      }

      const requirement = await db('care_requirements')
        .where({ id: req.params.id, user_id: req.user.id })
        .first();
      if (!requirement) {
        return res.status(404).json({ error: 'Care requirement not found.' });
      }

      let skills = [];
      try {
        skills =
          typeof requirement.required_skills === 'string'
            ? JSON.parse(requirement.required_skills)
            : requirement.required_skills || [];
      } catch {
        skills = [];
      }

      const caretakers = await searchAndMatchCaretakers(
        {
          careType: requirement.care_type,
          skills,
          preferredDate: requirement.preferred_date
            ? String(requirement.preferred_date).slice(0, 10)
            : '',
          preferredStartTime: requirement.preferred_start_time || '',
          durationHours: requirement.service_duration_hours,
          city: requirement.city,
          lat: requirement.lat ?? '',
          lng: requirement.lng ?? '',
          preferredGender: requirement.preferred_gender || '',
          sort: req.query.sort || 'best_match',
        },
        req.user
      );

      res.json({ requirement, caretakers, quota, priorityMatching: sub.limits.priorityMatching });
    } catch (err) {
      next(err);
    }
  }
);

// Favorites toggle (patient only)
router.get('/favorites', authenticate, requireRole('patient'), async (req, res, next) => {
  try {
    const rows = await db('favorites as f')
      .join('caretakers as c', 'c.id', 'f.caretaker_id')
      .join('users as u', 'u.id', 'c.user_id')
      .select(
        'c.id',
        'u.full_name as fullName',
        'c.city',
        'c.area',
        'c.hourly_rate_inr as hourlyRateInr',
        'c.verification_status as verificationStatus',
        'c.avg_rating as avgRating',
        'c.review_count as reviewCount',
        'c.experience_years as experienceYears'
      )
      .where('f.user_id', req.user.id);
    res.json({ favorites: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/favorites/:caretakerId', authenticate, requireRole('patient'), requireCsrf, async (req, res, next) => {
  try {
    const caretakerId = req.params.caretakerId;
    const exists = await db('caretakers').select('id').where({ id: caretakerId }).first();
    if (!exists) return res.status(404).json({ error: 'Caretaker not found.' });

    const fav = await db('favorites')
      .where({ user_id: req.user.id, caretaker_id: caretakerId })
      .first();

    if (fav) {
      await db('favorites').where({ id: fav.id }).del();
      return res.json({ isFavorite: false });
    }

    await db('favorites').insert({
      id: crypto.randomUUID(),
      user_id: req.user.id,
      caretaker_id: caretakerId,
    });
    return res.status(201).json({ isFavorite: true });
  } catch (err) {
    next(err);
  }
});

export default router;
