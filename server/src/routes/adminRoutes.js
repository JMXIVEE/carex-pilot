import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/db.js';
import { getIntegrationModes, getPublicMockBanner } from '../config/modes.js';
import { authenticate, requireCsrf, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { logAdminAction } from '../services/auditService.js';
import { uuidParamSchema } from '../validation/coreSchemas.js';

const router = Router();
router.use(authenticate, requireRole('admin'));

// Real DB stats + chart datasets (zero invented statistics)
router.get('/analytics', async (req, res, next) => {
  try {
    const [
      roleCounts,
      verifiedCt,
      pendingDocs,
      apptCounts,
      subCounts,
      revenueRow,
      instantCnt,
      complaintCnt,
      verificationBreakdown,
      monthlyGrowth,
    ] = await Promise.all([
      db('users').select('role').count({ total: '*' }).groupBy('role'),
      db('caretakers').where({ verification_status: 'verified' }).count({ cnt: '*' }).first(),
      db('caretaker_documents')
        .whereIn('status', ['uploaded', 'ai_reviewed', 'admin_review_pending'])
        .count({ cnt: '*' })
        .first(),
      db('appointments').select('status').count({ total: '*' }).groupBy('status'),
      db('subscriptions').where({ status: 'active' }).select('plan').count({ total: '*' }).groupBy('plan'),
      db('payments').where({ status: 'successful' }).sum({ total: 'amount_inr' }).first(),
      db('instant_care_requests').count({ cnt: '*' }).first(),
      db('complaints').whereIn('status', ['open', 'investigating']).count({ cnt: '*' }).first(),
      db('caretakers').select('verification_status as status').count({ total: '*' }).groupBy('verification_status'),
      db('users')
        .select(db.raw("DATE_FORMAT(created_at, '%Y-%m') as month"))
        .count({ users: '*' })
        .groupByRaw("DATE_FORMAT(created_at, '%Y-%m')")
        .orderBy('month', 'asc')
        .limit(12),
    ]);

    const roles = { patient: 0, caretaker: 0, admin: 0 };
    for (const r of roleCounts) roles[r.role] = Number(r.total || 0);

    let totalAppts = 0;
    let completedAppts = 0;
    const appointmentsChart = apptCounts.map((a) => {
      const n = Number(a.total || 0);
      totalAppts += n;
      if (a.status === 'completed') completedAppts += n;
      return { name: a.status.replaceAll('_', ' '), value: n };
    });

    const activePaidSubs = subCounts
      .filter((s) => s.plan !== 'free')
      .reduce((acc, s) => acc + Number(s.total || 0), 0);

    const subscriptionsChart = subCounts.map((s) => ({
      name: s.plan,
      value: Number(s.total || 0),
    }));

    const verificationChart = verificationBreakdown.map((v) => ({
      name: String(v.status).replaceAll('_', ' '),
      value: Number(v.total || 0),
    }));

    const revenueByMonth = await db('payments')
      .select(db.raw("DATE_FORMAT(created_at, '%Y-%m') as month"))
      .sum({ revenue: 'amount_inr' })
      .where({ status: 'successful' })
      .groupByRaw("DATE_FORMAT(created_at, '%Y-%m')")
      .orderBy('month', 'asc')
      .limit(12);

    res.json({
      stats: {
        totalUsers: roles.patient + roles.caretaker + roles.admin,
        totalPatients: roles.patient,
        totalCaretakers: roles.caretaker,
        verifiedCaretakers: Number(verifiedCt?.cnt || 0),
        pendingDocuments: Number(pendingDocs?.cnt || 0),
        totalAppointments: totalAppts,
        completedAppointments: completedAppts,
        activeSubscriptions: activePaidSubs,
        totalRevenueInr: Number(revenueRow?.total || 0),
        instantCareRequests: Number(instantCnt?.cnt || 0),
        pendingComplaints: Number(complaintCnt?.cnt || 0),
      },
      charts: {
        userGrowth: monthlyGrowth.map((m) => ({ month: m.month, users: Number(m.users || 0) })),
        appointments: appointmentsChart,
        subscriptions: subscriptionsChart,
        verification: verificationChart,
        revenue: revenueByMonth.map((r) => ({ month: r.month, revenue: Number(r.revenue || 0) })),
      },
      integrations: getIntegrationModes(),
      mockBanner: getPublicMockBanner(),
    });
  } catch (err) {
    next(err);
  }
});

// Users management
router.get('/users', async (req, res, next) => {
  try {
    let q = db('users')
      .select('id', 'role', 'full_name', 'email', 'phone', 'is_active', 'is_blocked', 'is_demo', 'last_login_at', 'created_at')
      .orderBy('created_at', 'desc');
    if (req.query.role && ['patient', 'caretaker', 'admin'].includes(req.query.role)) {
      q = q.where({ role: req.query.role });
    }
    res.json({ users: await q.limit(200) });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/users/:id/status',
  requireCsrf,
  validate({
    params: uuidParamSchema,
    body: z.object({ isBlocked: z.boolean() }),
  }),
  async (req, res, next) => {
    try {
      if (req.params.id === req.user.id) {
        return res.status(400).json({ error: 'You cannot block your own administrator account.' });
      }
      const updated = await db('users')
        .where({ id: req.params.id })
        .update({ is_blocked: req.body.isBlocked });
      if (!updated) return res.status(404).json({ error: 'User not found.' });

      await logAdminAction({
        adminId: req.user.id,
        action: req.body.isBlocked ? 'user_blocked' : 'user_unblocked',
        entityType: 'user',
        entityId: req.params.id,
        ip: req.ip || '',
      });
      res.json({ updated: true });
    } catch (err) {
      next(err);
    }
  }
);

// Moderate reviews
router.get('/reviews', async (_req, res, next) => {
  try {
    const rows = await db('reviews as r')
      .join('users as pu', 'pu.id', 'r.patient_user_id')
      .join('caretakers as c', 'c.id', 'r.caretaker_id')
      .join('users as cu', 'cu.id', 'c.user_id')
      .select('r.*', 'pu.full_name as patient_name', 'cu.full_name as caretaker_name')
      .orderBy('r.created_at', 'desc')
      .limit(100);
    res.json({ reviews: rows });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/reviews/:id/visibility',
  requireCsrf,
  validate({ params: uuidParamSchema, body: z.object({ isHidden: z.boolean() }) }),
  async (req, res, next) => {
    try {
      const review = await db('reviews').where({ id: req.params.id }).first();
      if (!review) return res.status(404).json({ error: 'Review not found.' });
      await db('reviews')
        .where({ id: review.id })
        .update({ is_hidden: req.body.isHidden, moderated_by: req.user.id });

      await logAdminAction({
        adminId: req.user.id,
        action: req.body.isHidden ? 'review_hidden' : 'review_restored',
        entityType: 'review',
        entityId: review.id,
        ip: req.ip || '',
      });
      res.json({ updated: true });
    } catch (err) {
      next(err);
    }
  }
);

// Complaints management
router.patch(
  '/complaints/:id',
  requireCsrf,
  validate({
    params: uuidParamSchema,
    body: z.object({
      status: z.enum(['open', 'investigating', 'resolved', 'dismissed']),
      adminNotes: z.string().trim().max(1000).optional().default(''),
    }),
  }),
  async (req, res, next) => {
    try {
      const updated = await db('complaints')
        .where({ id: req.params.id })
        .update({
          status: req.body.status,
          admin_notes: req.body.adminNotes || null,
          resolved_by: req.user.id,
          updated_at: db.fn.now(),
        });
      if (!updated) return res.status(404).json({ error: 'Complaint not found.' });
      await logAdminAction({
        adminId: req.user.id,
        action: `complaint_${req.body.status}`,
        entityType: 'complaint',
        entityId: req.params.id,
        ip: req.ip || '',
      });
      res.json({ updated: true });
    } catch (err) {
      next(err);
    }
  }
);

// Audit logs & contact messages
router.get('/logs', async (_req, res, next) => {
  try {
    const logs = await db('admin_logs as l')
      .join('users as u', 'u.id', 'l.admin_id')
      .select('l.*', 'u.full_name as admin_name')
      .orderBy('l.created_at', 'desc')
      .limit(150);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.get('/contact-messages', async (_req, res, next) => {
  try {
    const messages = await db('contact_messages').orderBy('created_at', 'desc').limit(100);
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

router.get('/subscriptions', async (_req, res, next) => {
  try {
    const rows = await db('subscriptions as s')
      .join('users as u', 'u.id', 's.user_id')
      .select('s.*', 'u.full_name', 'u.email')
      .orderBy('s.created_at', 'desc')
      .limit(150);
    res.json({ subscriptions: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
