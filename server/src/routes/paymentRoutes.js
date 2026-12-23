import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { authenticate, requireCsrf, requireRole } from '../middleware/auth.js';
import { paymentLimiter } from '../middleware/rateLimit.js';
import { getActiveSubscriptionForUser, PLAN_LIMITS } from '../middleware/subscriptionGuard.js';
import { validate } from '../middleware/validate.js';
import {
  createPaymentOrder,
  processPaymentWebhook,
  verifyAndFinalizePayment,
} from '../services/paymentService.js';
import { uuidParamSchema } from '../validation/coreSchemas.js';

const router = Router();

const createOrderSchema = z.object({
  purpose: z.enum(['subscription', 'instant_care', 'booking']),
  plan: z.enum(['premium', 'family']).optional(),
  appointmentId: z.string().uuid().optional(),
  instantCareRequestId: z.string().uuid().optional(),
});

const verifySchema = z.object({
  paymentId: z.string().uuid(),
  orderId: z.string().max(120).optional(),
  gatewayPaymentId: z.string().max(120).optional(),
  signature: z.string().max(256).optional(),
  simulateOutcome: z.enum(['succeed', 'fail', 'cancel']).optional(),
  paymentMethod: z.string().trim().max(40).optional(),
});

// Raw-body webhook (no CSRF — authenticated via X-Razorpay-Signature HMAC-SHA256)
router.post('/webhook', async (req, res, next) => {
  try {
    const result = await processPaymentWebhook({
      rawBody: req.rawBody,
      signature: req.get('X-Razorpay-Signature'),
      eventIdHeader: req.get('X-Razorpay-Event-Id'),
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Public plans listing
router.get('/plans', (_req, res) => {
  res.json({
    plans: [
      {
        id: 'free',
        name: 'Free',
        priceInr: PLAN_LIMITS.free.priceInr,
        period: 'forever',
        features: [
          'Basic caretaker search',
          'Profile viewing',
          'Normal appointment booking',
          'Up to 5 smart matches per day',
        ],
      },
      {
        id: 'premium',
        name: 'Premium',
        priceInr: PLAN_LIMITS.premium.priceInr,
        period: 'month',
        features: [
          'Priority caretaker matching',
          'Unlimited searches & matches',
          'Faster booking requests',
          'CareX AI Assistant access',
        ],
      },
      {
        id: 'family',
        name: 'Family Care',
        priceInr: PLAN_LIMITS.family.priceInr,
        period: 'month',
        features: [
          'Up to 6 patient profiles',
          'Priority matching',
          'Appointment management',
          'CareX AI Assistant & enhanced support',
        ],
      },
    ],
  });
});

// Current user subscription & history
router.get('/subscription', authenticate, async (req, res, next) => {
  try {
    const active = await getActiveSubscriptionForUser(req.user.id);
    const history = await db('subscriptions')
      .where({ user_id: req.user.id })
      .orderBy('created_at', 'desc')
      .limit(25);
    res.json({ active, history });
  } catch (err) {
    next(err);
  }
});

router.post('/subscription/cancel', authenticate, requireCsrf, async (req, res, next) => {
  try {
    await db('subscriptions')
      .where({ user_id: req.user.id, status: 'active' })
      .whereNot({ plan: 'free' })
      .update({ status: 'cancelled', cancelled_at: db.fn.now() });

    const active = await getActiveSubscriptionForUser(req.user.id);
    res.json({ active, message: 'Paid subscription cancelled. You are now on the Free plan.' });
  } catch (err) {
    next(err);
  }
});

// User payments list & single receipt
router.get('/', authenticate, async (req, res, next) => {
  try {
    let q = db('payments').orderBy('created_at', 'desc');
    if (req.user.role !== 'admin') q = q.where({ user_id: req.user.id });
    const payments = await q.limit(100);
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.get(
  '/:id',
  authenticate,
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const payment = await db('payments').where({ id: req.params.id }).first();
      if (!payment) return res.status(404).json({ error: 'Payment not found.' });
      if (req.user.role !== 'admin' && payment.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to view this receipt.' });
      }
      res.json({
        payment,
        razorpayKeyId: payment.gateway === 'razorpay' ? env.RAZORPAY_KEY_ID : null,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/order',
  authenticate,
  requireRole('patient'),
  paymentLimiter,
  requireCsrf,
  validate({ body: createOrderSchema }),
  async (req, res, next) => {
    try {
      const result = await createPaymentOrder({
        user: req.user,
        ...req.body,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/verify',
  authenticate,
  paymentLimiter,
  requireCsrf,
  validate({ body: verifySchema }),
  async (req, res, next) => {
    try {
      const result = await verifyAndFinalizePayment({
        user: req.user,
        ...req.body,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
