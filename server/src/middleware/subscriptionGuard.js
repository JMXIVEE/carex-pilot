import { db } from '../config/db.js';
import { env } from '../config/env.js';

export const PLAN_LIMITS = {
  free: {
    priceInr: 0,
    maxPatientProfiles: 1,
    dailySearchLimit: env.FREE_PLAN_DAILY_SEARCH_LIMIT,
    assistantAccess: false,
    priorityMatching: false,
  },
  premium: {
    priceInr: 199,
    maxPatientProfiles: 1,
    dailySearchLimit: Infinity,
    assistantAccess: true,
    priorityMatching: true,
  },
  family: {
    priceInr: 499,
    maxPatientProfiles: 6,
    dailySearchLimit: Infinity,
    assistantAccess: true,
    priorityMatching: true,
  },
};

export async function getActiveSubscriptionForUser(userId) {
  const row = await db('subscriptions')
    .where({ user_id: userId, status: 'active' })
    .orderBy('created_at', 'desc')
    .first();

  if (!row) {
    return { plan: 'free', status: 'active', price_inr: 0, limits: PLAN_LIMITS.free };
  }

  // Expire elapsed paid subscriptions cleanly on read
  if (row.plan !== 'free' && row.expires_at && new Date(row.expires_at) < new Date()) {
    await db('subscriptions').where({ id: row.id }).update({ status: 'expired' });
    return { plan: 'free', status: 'active', price_inr: 0, limits: PLAN_LIMITS.free };
  }

  const limits = PLAN_LIMITS[row.plan] || PLAN_LIMITS.free;
  return { ...row, limits };
}

export async function attachSubscription(req, _res, next) {
  try {
    if (!req.user) return next();
    req.subscription = await getActiveSubscriptionForUser(req.user.id);
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requirePlan(...allowedPlans) {
  return async (req, res, next) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Authentication required.' });
      if (req.user.role === 'admin') return next();
      const sub = req.subscription || (await getActiveSubscriptionForUser(req.user.id));
      req.subscription = sub;
      if (!allowedPlans.includes(sub.plan)) {
        return res.status(403).json({
          error: `This feature requires a ${allowedPlans.join(' or ')} subscription plan.`,
          code: 'PLAN_REQUIRED',
          requiredPlans: allowedPlans,
          currentPlan: sub.plan,
        });
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export async function consumeDailySearchQuota(userId, plan) {
  const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  const today = new Date().toISOString().slice(0, 10);

  let row = await db('assistant_usage')
    .where({ user_id: userId, usage_date: today })
    .first();

  if (!row) {
    await db('assistant_usage').insert({
      id: (await import('node:crypto')).randomUUID(),
      user_id: userId,
      usage_date: today,
      search_count: 1,
      assistant_count: 0,
    });
    return { allowed: true, used: 1, limit: limits.dailySearchLimit };
  }

  if (Number.isFinite(limits.dailySearchLimit) && row.search_count >= limits.dailySearchLimit) {
    return { allowed: false, used: row.search_count, limit: limits.dailySearchLimit };
  }

  await db('assistant_usage')
    .where({ id: row.id })
    .increment('search_count', 1);

  return { allowed: true, used: row.search_count + 1, limit: limits.dailySearchLimit };
}
