import { getPublicMockBanner } from '../config/modes.js';
import {
  csrfCookieOptions,
  CSRF_COOKIE_NAME,
  issuePreAuthCsrfCookie,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from '../middleware/auth.js';
import {
  loginUser,
  logoutUser,
  registerUser,
  requestPasswordReset,
  resetPassword,
} from '../services/authService.js';

function requestMeta(req) {
  return {
    ip: req.ip || req.socket?.remoteAddress || 'unknown',
    userAgent: req.get('user-agent') || '',
  };
}

export async function getCsrf(req, res) {
  const token = req.session?.csrfToken || issuePreAuthCsrfCookie(req, res);
  res.json({ csrfToken: token, mockBanner: getPublicMockBanner() });
}

export async function getMe(req, res) {
  res.json({
    user: req.user,
    csrfToken: req.session.csrfToken,
    mockBanner: getPublicMockBanner(),
  });
}

export async function register(req, res, next) {
  try {
    const result = await registerUser(req.body, requestMeta(req), req.file || null);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await loginUser(req.body, requestMeta(req));
    res.cookie(SESSION_COOKIE_NAME, result.rawSessionToken, sessionCookieOptions(result.maxAgeMs));
    res.cookie(CSRF_COOKIE_NAME, result.csrfToken, csrfCookieOptions());
    res.json({
      user: result.user,
      csrfToken: result.csrfToken,
      redirectTo: result.redirectTo,
      mockBanner: getPublicMockBanner(),
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    await logoutUser(req.session?.id, req.user, requestMeta(req));
    res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
    const newCsrf = issuePreAuthCsrfCookie(req, res);
    res.json({ message: 'You have been logged out.', csrfToken: newCsrf });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const result = await requestPasswordReset(req.body.email, requestMeta(req));
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function resetPasswordHandler(req, res, next) {
  try {
    const result = await resetPassword(req.body, requestMeta(req));
    res.json(result);
  } catch (err) {
    next(err);
  }
}
