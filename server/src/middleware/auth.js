import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { randomToken, safeEqualStrings, sha256Hex } from '../utils/crypto.js';

export const SESSION_COOKIE_NAME = 'carex_session';
export const CSRF_COOKIE_NAME = 'carex_csrf';

export function sessionCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
    ...(maxAgeMs !== undefined ? { maxAge: maxAgeMs } : {}),
  };
}

export function csrfCookieOptions() {
  return {
    httpOnly: false, // readable by same-origin frontend to send X-CSRF-Token header
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
  };
}

export function issuePreAuthCsrfCookie(req, res) {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  if (existing && typeof existing === 'string' && existing.length >= 24) {
    return existing;
  }
  const token = randomToken(24);
  res.cookie(CSRF_COOKIE_NAME, token, csrfCookieOptions());
  return token;
}

async function resolveSession(req) {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 20) {
    return null;
  }

  const tokenHash = sha256Hex(rawToken);
  const row = await db('sessions as s')
    .join('users as u', 'u.id', 's.user_id')
    .select(
      's.id as session_id',
      's.csrf_token',
      's.expires_at',
      's.remember_me',
      'u.id',
      'u.role',
      'u.full_name',
      'u.email',
      'u.phone',
      'u.profile_photo_path',
      'u.is_active',
      'u.is_blocked',
      'u.is_demo',
      'u.last_login_at',
      'u.created_at'
    )
    .where('s.token_hash', tokenHash)
    .whereNull('s.revoked_at')
    .where('s.expires_at', '>', db.fn.now())
    .first();

  if (!row || !row.is_active || row.is_blocked) {
    return null;
  }

  return {
    user: {
      id: row.id,
      role: row.role,
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      photoUrl: row.profile_photo_path ? `/api/media/photos/${row.profile_photo_path}` : null,
      isDemo: Boolean(row.is_demo),
      lastLoginAt: row.last_login_at,
      createdAt: row.created_at,
    },
    session: {
      id: row.session_id,
      csrfToken: row.csrf_token,
      expiresAt: row.expires_at,
      rememberMe: Boolean(row.remember_me),
    },
  };
}

export async function optionalAuth(req, _res, next) {
  try {
    const resolved = await resolveSession(req);
    if (resolved) {
      req.user = resolved.user;
      req.session = resolved.session;
    }
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function authenticate(req, res, next) {
  try {
    const resolved = await resolveSession(req);
    if (!resolved) {
      res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    req.user = resolved.user;
    req.session = resolved.session;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    return next();
  };
}

/**
 * Verifies X-CSRF-Token on state-changing requests.
 * - Authenticated requests compare header against session.csrfToken stored in DB.
 * - Pre-auth requests compare header against carex_csrf double-submit cookie.
 */
export function requireCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const headerToken = req.get('X-CSRF-Token');
  if (!headerToken || typeof headerToken !== 'string') {
    return res.status(403).json({ error: 'Security token missing. Please refresh and try again.' });
  }

  if (req.session?.csrfToken) {
    if (!safeEqualStrings(headerToken, req.session.csrfToken)) {
      return res.status(403).json({ error: 'Invalid security token. Please refresh and try again.' });
    }
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  if (!cookieToken || !safeEqualStrings(headerToken, cookieToken)) {
    return res.status(403).json({ error: 'Invalid security token. Please refresh and try again.' });
  }
  return next();
}
