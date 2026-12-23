import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { getIntegrationModes } from '../config/modes.js';
import { escapeHtml, hasHeaderInjection, stripControlAndNewlines } from '../utils/crypto.js';

let transport = null;

function getTransport() {
  const modes = getIntegrationModes();
  if (!modes.smtp.live) return null;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
      connectionTimeout: 8000,
      socketTimeout: 10000,
    });
  }
  return transport;
}

function formatUtcAndIst(date = new Date()) {
  const utc = date.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const ist = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'medium',
    hour12: false,
  }).format(date) + ' IST';
  return { utc, ist };
}

function buildHtmlEnvelope(title, bodyRows) {
  const safeTitle = escapeHtml(title);
  const rowsHtml = bodyRows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#52605B;font-size:13px;font-weight:600;vertical-align:top;">${escapeHtml(
          label
        )}</td><td style="padding:6px 0;color:#1E2623;font-size:13px;vertical-align:top;">${escapeHtml(
          value
        )}</td></tr>`
    )
    .join('');

  return `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#F6F4EE;font-family:Arial,sans-serif;color:#1E2623;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E6E8E6;border-radius:16px;padding:24px;">
    <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#163832;font-weight:700;margin-bottom:8px;">CAREX PILOT</div>
    <h1 style="margin:0 0 16px;font-size:20px;color:#051F20;">${safeTitle}</h1>
    <table style="width:100%;border-collapse:collapse;">${rowsHtml}</table>
    <p style="margin:20px 0 0;font-size:12px;color:#52605B;border-top:1px solid #E6E8E6;padding-top:12px;">
      Security notice: CAREX PILOT never sends passwords, password hashes, session tokens, or reset links to the platform owner.
    </p>
  </div>
</body>
</html>`;
}

export async function deliverEmailNow({ to, subject, text, html, tag = 'email' }) {
  if (!to || hasHeaderInjection(to) || hasHeaderInjection(subject)) {
    throw new Error('Rejected invalid email header characters');
  }
  const cleanSubject = stripControlAndNewlines(subject, 160);
  const modes = getIntegrationModes();

  if (!modes.smtp.live) {
    // Explicit MOCK MODE — never claims email was delivered.
    console.log('\n[MOCK EMAIL] ----------------------------------------');
    console.log(`Tag:     ${tag}`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${cleanSubject}`);
    console.log(text);
    console.log('-----------------------------------------------------\n');
    return { delivered: false, mock: true };
  }

  const mailer = getTransport();
  await mailer.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: cleanSubject,
    text,
    html,
  });
  return { delivered: true, mock: false };
}

/**
 * Enqueues an email in MySQL background_jobs so SMTP failures never block auth/user flows.
 */
export async function enqueueEmailJob(payload) {
  try {
    const id = crypto.randomUUID();
    await db('background_jobs').insert({
      id,
      job_type: 'send_email',
      payload_json: JSON.stringify(payload),
      status: 'pending',
      attempts: 0,
      max_attempts: 3,
      run_after: db.fn.now(),
    });
    return id;
  } catch (err) {
    logger.error('enqueue_email_failed', { tag: payload?.tag, error: err });
    return null;
  }
}

export async function notifyOwnerRegistration({ role, fullName, email, city, verificationStatus }) {
  if (!env.ADMIN_NOTIFY_EMAIL) return;
  const { utc, ist } = formatUtcAndIst();
  const rows = [
    ['Event', 'New Account Registration'],
    ['Role', role],
    ['Full Name', stripControlAndNewlines(fullName, 120)],
    ['Email', stripControlAndNewlines(email, 190)],
    ['City', stripControlAndNewlines(city || 'Not provided', 80)],
    ['Verification', verificationStatus || (role === 'caretaker' ? 'pending' : 'n/a')],
    ['Time (UTC)', utc],
    ['Time (IST)', ist],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  await enqueueEmailJob({
    tag: 'owner_registration',
    to: env.ADMIN_NOTIFY_EMAIL,
    subject: `[CAREX PILOT] New ${role} registration`,
    text,
    html: buildHtmlEnvelope('New Account Registration', rows),
  });
}

export async function notifyOwnerSecurityAlert({ title, details }) {
  if (!env.ADMIN_NOTIFY_EMAIL) return;
  const { utc, ist } = formatUtcAndIst();
  const rows = [
    ...Object.entries(details).map(([k, v]) => [k, stripControlAndNewlines(String(v ?? ''), 190)]),
    ['Time (UTC)', utc],
    ['Time (IST)', ist],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  await enqueueEmailJob({
    tag: 'owner_security_alert',
    to: env.ADMIN_NOTIFY_EMAIL,
    subject: `[CAREX PILOT Security] ${stripControlAndNewlines(title, 100)}`,
    text,
    html: buildHtmlEnvelope(title, rows),
  });
}

export async function notifyOwnerDocumentSubmission({ caretakerName, documentTypes }) {
  if (!env.ADMIN_NOTIFY_EMAIL) return;
  const { utc, ist } = formatUtcAndIst();
  const rows = [
    ['Event', 'Caretaker Document Submission'],
    ['Caretaker', stripControlAndNewlines(caretakerName, 120)],
    ['Document Types', stripControlAndNewlines((documentTypes || []).join(', '), 200)],
    ['Time (UTC)', utc],
    ['Time (IST)', ist],
  ];
  await enqueueEmailJob({
    tag: 'owner_document_submission',
    to: env.ADMIN_NOTIFY_EMAIL,
    subject: '[CAREX PILOT] Caretaker documents submitted for review',
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: buildHtmlEnvelope('Caretaker Documents Submitted', rows),
  });
}

export async function sendUserWelcomeEmail({ to, fullName, role }) {
  const rows = [
    ['Hello', stripControlAndNewlines(fullName, 120)],
    ['Account Role', role],
    ['Next Step', role === 'caretaker'
      ? 'Log in to complete your profile and upload verification documents.'
      : 'Log in to complete your patient profile and care requirements.'],
  ];
  await enqueueEmailJob({
    tag: 'user_welcome',
    to,
    subject: 'Welcome to CAREX PILOT',
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: buildHtmlEnvelope('Welcome to CAREX PILOT', rows),
  });
}

export async function sendUserPasswordResetEmail({ to, fullName, resetUrl }) {
  const rows = [
    ['Hello', stripControlAndNewlines(fullName, 120)],
    ['Action', 'A password reset was requested for your CAREX PILOT account.'],
    ['Reset Link', resetUrl],
    ['Expiry', 'This link expires in 30 minutes and can be used once.'],
  ];
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\nIf you did not request this, you can safely ignore this email.`;
  await enqueueEmailJob({
    tag: 'user_password_reset',
    to,
    subject: 'CAREX PILOT — Password Reset Request',
    text,
    html: buildHtmlEnvelope('Password Reset Request', rows),
  });
}

export async function sendOwnerLoginDigestIfDue() {
  if (!env.ADMIN_NOTIFY_EMAIL || !env.NOTIFY_OWNER_ON_LOGIN) return 0;

  const events = await db('auth_events')
    .where({ event_type: 'login_success', success: true, owner_notified: false })
    .whereIn('actual_role', ['patient', 'caretaker'])
    .orderBy('created_at', 'asc')
    .limit(100);

  if (events.length === 0) return 0;

  const ids = events.map((e) => e.id);
  const { utc, ist } = formatUtcAndIst();
  const lines = events.map(
    (e) =>
      `${e.actual_role} | ${e.email_submitted} | ${e.ip_coarse || 'unknown'} | ${e.device_label || 'device'} | ${new Date(
        e.created_at
      ).toISOString()}`
  );
  const rows = [
    ['Digest Window', 'Up to last 15 minutes'],
    ['Total Logins', String(events.length)],
    ['Generated (UTC)', utc],
    ['Generated (IST)', ist],
    ['Events', lines.join('; ')],
  ];
  const text = [
    `CAREX PILOT 15-Minute Login Digest (${events.length} login(s))`,
    `Generated: ${utc} / ${ist}`,
    '',
    ...lines,
  ].join('\n');

  await db('auth_events').whereIn('id', ids).update({ owner_notified: true });
  await enqueueEmailJob({
    tag: 'owner_login_digest',
    to: env.ADMIN_NOTIFY_EMAIL,
    subject: `[CAREX PILOT] Login digest (${events.length} sign-ins)`,
    text,
    html: buildHtmlEnvelope('Sign-in Activity Digest', rows),
  });

  return events.length;
}
