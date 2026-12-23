import { Router } from 'express';
import { db } from '../config/db.js';
import { getIntegrationModes, getPublicMockBanner } from '../config/modes.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await db.raw('SELECT 1');
    res.json({
      status: 'ok',
      database: 'connected',
      mockBanner: getPublicMockBanner(),
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      database: 'unavailable',
      mockBanner: getPublicMockBanner(),
    });
  }
});

// Patient protected overview (strictly scoped to req.user.id)
router.get('/patient/overview', authenticate, requireRole('patient'), async (req, res, next) => {
  try {
    const profile = await db('patients')
      .select(
        'id',
        'full_name',
        'age',
        'gender',
        'city',
        'area',
        'emergency_contact',
        'is_primary'
      )
      .where({ user_id: req.user.id, is_primary: true })
      .first();

    const subscription = await db('subscriptions')
      .select('plan', 'status', 'price_inr', 'expires_at')
      .where({ user_id: req.user.id, status: 'active' })
      .orderBy('created_at', 'desc')
      .first();

    const [{ unreadNotifications }] = await db('notifications')
      .where({ user_id: req.user.id, is_read: false })
      .count({ unreadNotifications: '*' });

    const [{ upcomingAppointments }] = await db('appointments')
      .where({ patient_user_id: req.user.id })
      .whereIn('status', ['pending_payment', 'pending', 'requested', 'accepted', 'confirmed', 'in_progress'])
      .count({ upcomingAppointments: '*' });

    res.json({
      user: req.user,
      profile: profile || null,
      subscription: subscription || { plan: 'free', status: 'active', price_inr: 0 },
      counts: {
        unreadNotifications: Number(unreadNotifications || 0),
        upcomingAppointments: Number(upcomingAppointments || 0),
      },
      mockBanner: getPublicMockBanner(),
    });
  } catch (err) {
    next(err);
  }
});

// Caretaker protected overview (strictly scoped to req.user.id)
router.get('/caretaker/overview', authenticate, requireRole('caretaker'), async (req, res, next) => {
  try {
    const profile = await db('caretakers')
      .select(
        'id',
        'verification_status',
        'experience_years',
        'city',
        'area',
        'hourly_rate_inr',
        'is_available_now',
        'avg_rating',
        'review_count'
      )
      .where({ user_id: req.user.id })
      .first();

    const [{ unreadNotifications }] = await db('notifications')
      .where({ user_id: req.user.id, is_read: false })
      .count({ unreadNotifications: '*' });

    let pendingRequests = 0;
    let upcomingAppointments = 0;
    let completedAppointments = 0;

    if (profile) {
      const counts = await db('appointments')
        .where({ caretaker_id: profile.id })
        .select('status')
        .count({ total: '*' })
        .groupBy('status');

      for (const row of counts) {
        const n = Number(row.total || 0);
        if (row.status === 'requested' || row.status === 'pending') pendingRequests += n;
        if (row.status === 'accepted' || row.status === 'confirmed' || row.status === 'in_progress') {
          upcomingAppointments += n;
        }
        if (row.status === 'completed') completedAppointments += n;
      }
    }

    res.json({
      user: req.user,
      profile: profile || null,
      counts: {
        unreadNotifications: Number(unreadNotifications || 0),
        pendingRequests,
        upcomingAppointments,
        completedAppointments,
      },
      mockBanner: getPublicMockBanner(),
    });
  } catch (err) {
    next(err);
  }
});

// Admin protected overview (deny by default; only role='admin')
router.get('/admin/overview', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const userCounts = await db('users')
      .select('role')
      .count({ total: '*' })
      .groupBy('role');

    const roleMap = { patient: 0, caretaker: 0, admin: 0 };
    for (const row of userCounts) roleMap[row.role] = Number(row.total || 0);

    const [{ verifiedCaretakers }] = await db('caretakers')
      .where({ verification_status: 'verified' })
      .count({ verifiedCaretakers: '*' });

    const [{ pendingDocuments }] = await db('caretaker_documents')
      .whereIn('status', ['uploaded', 'ai_reviewed', 'admin_review_pending'])
      .count({ pendingDocuments: '*' });

    const [{ recentAuthEvents }] = await db('auth_events')
      .count({ recentAuthEvents: '*' });

    res.json({
      user: req.user,
      stats: {
        totalUsers: roleMap.patient + roleMap.caretaker + roleMap.admin,
        totalPatients: roleMap.patient,
        totalCaretakers: roleMap.caretaker,
        totalAdmins: roleMap.admin,
        verifiedCaretakers: Number(verifiedCaretakers || 0),
        pendingDocuments: Number(pendingDocuments || 0),
        recentAuthEvents: Number(recentAuthEvents || 0),
      },
      integrations: getIntegrationModes(),
      mockBanner: getPublicMockBanner(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
