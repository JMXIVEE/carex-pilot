import crypto from 'node:crypto';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { createHttpError } from '../middleware/errorHandler.js';
import {
  coarseIp,
  parseDeviceLabel,
  randomToken,
  sha256Hex,
  stripControlAndNewlines,
} from '../utils/crypto.js';
import { hashPassword, verifyDummyPassword, verifyPassword } from '../utils/password.js';
import {
  notifyOwnerRegistration,
  notifyOwnerSecurityAlert,
  sendUserPasswordResetEmail,
  sendUserWelcomeEmail,
} from './emailQueueService.js';
import { uploadCaretakerDocument, validateDocumentFile } from './documentService.js';

const GENERIC_LOGIN_ERROR = 'Email or password is incorrect.';
const UNIFORM_REGISTER_MESSAGE =
  'If the details are valid and the email is available, your account has been created. Please log in to continue.';
const UNIFORM_RESET_MESSAGE =
  'If an account exists for that email address, a password reset link has been sent.';

async function recordAuthEvent(trxOrDb, {
  userId = null,
  emailSubmitted,
  roleHint = null,
  actualRole = null,
  eventType,
  success = false,
  reason = null,
  ip,
  userAgent,
  ownerNotified = false,
}) {
  try {
    await trxOrDb('auth_events').insert({
      id: crypto.randomUUID(),
      user_id: userId,
      email_submitted: stripControlAndNewlines(emailSubmitted || '', 190).toLowerCase(),
      role_hint: roleHint || null,
      actual_role: actualRole || null,
      event_type: eventType,
      success: Boolean(success),
      reason: reason ? stripControlAndNewlines(reason, 120) : null,
      ip_coarse: coarseIp(ip),
      device_label: parseDeviceLabel(userAgent),
      owner_notified: Boolean(ownerNotified),
    });
  } catch (err) {
    logger.error('record_auth_event_failed', { eventType, error: err });
  }
}

export async function registerUser(input, meta, certificateFile = null) {
  const email = input.email.trim().toLowerCase();

  // Safety barrier: reject any attempt to sneak in admin role even if middleware bypassed
  if (input.role !== 'patient' && input.role !== 'caretaker') {
    throw createHttpError(403, 'Public registration is only available for patients and caretakers.');
  }

  // Compulsory certificate validation for Caretakers BEFORE creating account
  const certDocType = input.documentType || 'caregiving_certificate';
  if (input.role === 'caretaker') {
    validateDocumentFile(certDocType, certificateFile);
  }

  const existing = await db('users').select('id').where({ email }).first();
  if (existing) {
    // Non-enumerating uniform response — do not reveal account already exists.
    await recordAuthEvent(db, {
      userId: null,
      emailSubmitted: email,
      roleHint: input.role,
      actualRole: null,
      eventType: 'register',
      success: false,
      reason: 'duplicate_email_suppressed',
      ip: meta.ip,
      userAgent: meta.userAgent,
      ownerNotified: true,
    });
    return { message: UNIFORM_REGISTER_MESSAGE };
  }

  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(input.password);

  await db.transaction(async (trx) => {
    await trx('users').insert({
      id: userId,
      role: input.role,
      full_name: input.fullName,
      email,
      phone: input.phone || null,
      password_hash: passwordHash,
      is_active: true,
      is_blocked: false,
      is_demo: false,
    });

    if (input.role === 'patient') {
      await trx('patients').insert({
        id: crypto.randomUUID(),
        user_id: userId,
        is_primary: true,
        full_name: input.fullName,
        age: input.age ?? null,
        date_of_birth: input.dateOfBirth || null,
        gender: input.gender || null,
        address: input.address || null,
        area: input.area || null,
        city: input.city,
        emergency_contact: input.emergencyContact || null,
      });
      await trx('guardians').insert({
        id: crypto.randomUUID(),
        user_id: userId,
        city: input.city,
        emergency_phone: input.emergencyContact || input.phone || null,
      });
    } else {
      await trx('caretakers').insert({
        id: crypto.randomUUID(),
        user_id: userId,
        gender: input.gender || null,
        experience_years: input.experienceYears ?? 0,
        skills: JSON.stringify(input.skills || []),
        care_categories: JSON.stringify([]),
        qualifications: JSON.stringify(input.qualifications || []),
        certifications: JSON.stringify(input.certifications || []),
        languages: JSON.stringify(input.languages || []),
        service_location: input.serviceLocation || input.area || input.city,
        area: input.area || null,
        city: input.city,
        about: input.about || null,
        verification_status: 'pending',
      });
    }

    // Default Free subscription row
    await trx('subscriptions').insert({
      id: crypto.randomUUID(),
      user_id: userId,
      plan: 'free',
      status: 'active',
      price_inr: 0,
      starts_at: trx.fn.now(),
    });

    await trx('notifications').insert({
      id: crypto.randomUUID(),
      user_id: userId,
      type: 'welcome',
      title: 'Welcome to CAREX PILOT',
      body:
        input.role === 'caretaker'
          ? 'Your caretaker account is created with verification status Pending. Complete your profile and upload documents to appear in smart matching.'
          : 'Your account is ready. Add your care requirements to discover matched caretakers.',
      link: input.role === 'caretaker' ? '/caretaker' : '/patient',
    });

    await recordAuthEvent(trx, {
      userId,
      emailSubmitted: email,
      roleHint: input.role,
      actualRole: input.role,
      eventType: 'register',
      success: true,
      ip: meta.ip,
      userAgent: meta.userAgent,
      ownerNotified: true,
    });
  });

  // Immediately save & run Gemini AI qualification verification on the uploaded Caretaker certificate
  let verificationSummary = null;
  let finalVerificationStatus = input.role === 'caretaker' ? 'pending' : 'n/a';
  if (input.role === 'caretaker' && certificateFile) {
    try {
      const uploaded = await uploadCaretakerDocument(
        userId,
        input.fullName,
        certDocType,
        certificateFile
      );
      const parsedAnalysis =
        typeof uploaded.verification?.analysis_json === 'string'
          ? JSON.parse(uploaded.verification.analysis_json || '{}')
          : uploaded.verification?.analysis_json || {};
      finalVerificationStatus = uploaded.document?.status || 'admin_review_pending';
      verificationSummary = {
        status: finalVerificationStatus,
        awaitingAdminApproval: true,
        aiRecommendation: uploaded.verification?.ai_recommendation || 'manual_review',
        aiRecommendedApprove: Boolean(parsedAnalysis.aiRecommendedApprove),
        isQualifiedCaretaker: Boolean(parsedAnalysis.isQualifiedCaretaker),
        authenticityScore:
          typeof parsedAnalysis.authenticityScore === 'number' ? parsedAnalysis.authenticityScore : null,
        summary: parsedAnalysis.summary || 'Certificate reviewed by Gemini AI and sent to the Administrator for approval.',
        isMockAi: Boolean(uploaded.verification?.is_mock_ai),
      };
    } catch (err) {
      logger.error('signup_certificate_verification_failed', { userId, error: err });
    }
  }

  // Fire-and-forget queued emails (failure never fails registration)
  await Promise.allSettled([
    notifyOwnerRegistration({
      role: input.role,
      fullName: input.fullName,
      email,
      city: input.city,
      verificationStatus: finalVerificationStatus,
    }),
    sendUserWelcomeEmail({
      to: email,
      fullName: input.fullName,
      role: input.role,
    }),
  ]);

  return {
    message: UNIFORM_REGISTER_MESSAGE,
    ...(verificationSummary ? { verification: verificationSummary } : {}),
  };
}

export async function loginUser({ email, password, roleHint, rememberMe }, meta) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await db('users').where({ email: normalizedEmail }).first();

  if (!user) {
    await verifyDummyPassword(password);
    await recordAuthEvent(db, {
      emailSubmitted: normalizedEmail,
      roleHint,
      eventType: 'login_failure',
      success: false,
      reason: 'unknown_account',
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    await checkFailedLoginBurst(normalizedEmail, meta);
    throw createHttpError(401, GENERIC_LOGIN_ERROR);
  }

  // Check active lockout
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    await verifyDummyPassword(password);
    await recordAuthEvent(db, {
      userId: user.id,
      emailSubmitted: normalizedEmail,
      roleHint,
      actualRole: user.role,
      eventType: 'login_lockout',
      success: false,
      reason: 'account_locked',
      ip: meta.ip,
      userAgent: meta.userAgent,
      ownerNotified: true,
    });
    throw createHttpError(
      429,
      `Account temporarily locked due to multiple failed sign-in attempts. Try again in ${env.LOGIN_LOCKOUT_MINUTES} minutes.`
    );
  }

  const passwordValid = await verifyPassword(user.password_hash, password);
  const roleHintMismatch = Boolean(roleHint && roleHint !== user.role);

  if (!passwordValid || roleHintMismatch || !user.is_active || user.is_blocked) {
    const newAttempts = (user.failed_login_attempts || 0) + 1;
    const shouldLock = newAttempts >= env.LOGIN_MAX_ATTEMPTS;
    const lockedUntil = shouldLock
      ? new Date(Date.now() + env.LOGIN_LOCKOUT_MINUTES * 60 * 1000)
      : null;

    await db('users')
      .where({ id: user.id })
      .update({
        failed_login_attempts: shouldLock ? 0 : newAttempts,
        locked_until: lockedUntil,
      });

    await recordAuthEvent(db, {
      userId: user.id,
      emailSubmitted: normalizedEmail,
      roleHint,
      actualRole: user.role,
      eventType: shouldLock ? 'login_lockout' : 'login_failure',
      success: false,
      reason: !passwordValid
        ? 'invalid_password'
        : roleHintMismatch
          ? 'role_hint_mismatch'
          : 'account_inactive_or_blocked',
      ip: meta.ip,
      userAgent: meta.userAgent,
      ownerNotified: shouldLock,
    });

    if (shouldLock) {
      await notifyOwnerSecurityAlert({
        title: 'Account Lockout Alert',
        details: {
          Role: user.role,
          Email: normalizedEmail,
          Attempts: `${newAttempts} consecutive failures`,
          Lockout: `${env.LOGIN_LOCKOUT_MINUTES} minutes`,
          Network: coarseIp(meta.ip),
          Device: parseDeviceLabel(meta.userAgent),
        },
      });
      throw createHttpError(
        429,
        `Account temporarily locked due to multiple failed sign-in attempts. Try again in ${env.LOGIN_LOCKOUT_MINUTES} minutes.`
      );
    }

    await checkFailedLoginBurst(normalizedEmail, meta);
    // Generic identical error regardless of wrong password vs wrong role hint vs unknown email
    throw createHttpError(401, GENERIC_LOGIN_ERROR);
  }

  // Successful login — reset failure counter & create opaque session
  const rawSessionToken = randomToken(32);
  const tokenHash = sha256Hex(rawSessionToken);
  const csrfToken = randomToken(24);
  const maxAgeMs = rememberMe
    ? env.SESSION_REMEMBER_DAYS * 24 * 60 * 60 * 1000
    : env.SESSION_TTL_HOURS * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + maxAgeMs);

  await db.transaction(async (trx) => {
    await trx('users').where({ id: user.id }).update({
      failed_login_attempts: 0,
      locked_until: null,
      last_login_at: trx.fn.now(),
    });

    await trx('sessions').insert({
      id: crypto.randomUUID(),
      token_hash: tokenHash,
      user_id: user.id,
      csrf_token: csrfToken,
      remember_me: Boolean(rememberMe),
      expires_at: expiresAt,
      ip_coarse: coarseIp(meta.ip),
      device_label: parseDeviceLabel(meta.userAgent),
    });

    await recordAuthEvent(trx, {
      userId: user.id,
      emailSubmitted: normalizedEmail,
      roleHint,
      actualRole: user.role,
      eventType: 'login_success',
      success: true,
      ip: meta.ip,
      userAgent: meta.userAgent,
      // Admin logins notify immediately; patient/caretaker logins batch into 15-min digest
      ownerNotified: user.role === 'admin' || !env.NOTIFY_OWNER_ON_LOGIN,
    });
  });

  if (user.role === 'admin') {
    await notifyOwnerSecurityAlert({
      title: 'Administrator Sign-In',
      details: {
        Role: 'admin',
        Email: normalizedEmail,
        Network: coarseIp(meta.ip),
        Device: parseDeviceLabel(meta.userAgent),
      },
    });
  }

  return {
    rawSessionToken,
    csrfToken,
    maxAgeMs,
    user: {
      id: user.id,
      role: user.role,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
      photoUrl: user.profile_photo_path ? `/api/media/photos/${user.profile_photo_path}` : null,
      isDemo: Boolean(user.is_demo),
    },
    redirectTo:
      user.role === 'admin'
        ? '/admin'
        : user.role === 'caretaker'
          ? '/caretaker'
          : '/patient',
  };
}

async function checkFailedLoginBurst(emailSubmitted, meta) {
  try {
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
    const [{ cnt }] = await db('auth_events')
      .where({ email_submitted: emailSubmitted, event_type: 'login_failure' })
      .where('created_at', '>=', tenMinAgo)
      .count({ cnt: '*' });

    const count = Number(cnt || 0);
    if (count === 3) {
      await notifyOwnerSecurityAlert({
        title: 'Failed Login Burst Detected',
        details: {
          Email: emailSubmitted,
          FailuresIn10Min: String(count),
          Network: coarseIp(meta.ip),
          Device: parseDeviceLabel(meta.userAgent),
        },
      });
    }
  } catch (err) {
    logger.error('failed_burst_check_error', { error: err });
  }
}

export async function logoutUser(sessionId, user, meta) {
  if (sessionId) {
    await db('sessions').where({ id: sessionId }).update({ revoked_at: db.fn.now() });
  }
  if (user) {
    await recordAuthEvent(db, {
      userId: user.id,
      emailSubmitted: user.email,
      actualRole: user.role,
      eventType: 'logout',
      success: true,
      ip: meta.ip,
      userAgent: meta.userAgent,
      ownerNotified: true,
    });
  }
}

export async function requestPasswordReset(email, meta) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await db('users').where({ email: normalizedEmail, is_active: true }).first();

  await recordAuthEvent(db, {
    userId: user?.id ?? null,
    emailSubmitted: normalizedEmail,
    actualRole: user?.role ?? null,
    eventType: 'password_reset_request',
    success: Boolean(user),
    ip: meta.ip,
    userAgent: meta.userAgent,
    ownerNotified: true,
  });

  if (user) {
    const rawToken = randomToken(32);
    const tokenHash = sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await db('password_resets').insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      token_hash: tokenHash,
      expires_at: expiresAt,
    });

    const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
    await sendUserPasswordResetEmail({
      to: user.email,
      fullName: user.full_name,
      resetUrl,
    });
  }

  return { message: UNIFORM_RESET_MESSAGE };
}

export async function resetPassword({ token, password }, meta) {
  const tokenHash = sha256Hex(token);
  const resetRow = await db('password_resets')
    .where({ token_hash: tokenHash })
    .whereNull('used_at')
    .where('expires_at', '>', db.fn.now())
    .first();

  if (!resetRow) {
    throw createHttpError(400, 'This password reset link is invalid or has expired.');
  }

  const newHash = await hashPassword(password);

  await db.transaction(async (trx) => {
    await trx('password_resets')
      .where({ id: resetRow.id })
      .update({ used_at: trx.fn.now() });

    await trx('users').where({ id: resetRow.user_id }).update({
      password_hash: newHash,
      failed_login_attempts: 0,
      locked_until: null,
    });

    // Revoke all existing sessions after password change
    await trx('sessions')
      .where({ user_id: resetRow.user_id })
      .whereNull('revoked_at')
      .update({ revoked_at: trx.fn.now() });

    const user = await trx('users').select('email', 'role').where({ id: resetRow.user_id }).first();
    await recordAuthEvent(trx, {
      userId: resetRow.user_id,
      emailSubmitted: user?.email || 'unknown',
      actualRole: user?.role || null,
      eventType: 'password_reset_complete',
      success: true,
      ip: meta.ip,
      userAgent: meta.userAgent,
      ownerNotified: true,
    });
  });

  return { message: 'Your password has been updated. Please log in with your new password.' };
}
