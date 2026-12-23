const REDACT_KEYS = new Set([
  'password',
  'passwordHash',
  'password_hash',
  'confirmPassword',
  'currentPassword',
  'newPassword',
  'token',
  'resetToken',
  'sessionToken',
  'csrfToken',
  'authorization',
  'cookie',
  'set-cookie',
  'secret',
  'apiKey',
  'smtpPass',
  'SMTP_PASS',
  'RAZORPAY_KEY_SECRET',
  'RAZORPAY_WEBHOOK_SECRET',
  'GEMINI_API_KEY',
  'JWT_SECRET',
]);

function redact(value, depth = 0) {
  if (depth > 4) return '[Truncated]';
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  if (value instanceof Error) {
    return { name: value.name, message: value.message };
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));

  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (REDACT_KEYS.has(k) || REDACT_KEYS.has(k.toLowerCase())) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = redact(v, depth + 1);
    }
  }
  return out;
}

function write(level, message, meta) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    msg: String(message),
    ...(meta !== undefined ? { meta: redact(meta) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === 'error' || level === 'warn') {
    console.error(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (msg, meta) => write('info', msg, meta),
  warn: (msg, meta) => write('warn', msg, meta),
  error: (msg, meta) => write('error', msg, meta),
  debug: (msg, meta) => {
    if (process.env.NODE_ENV === 'development') write('debug', msg, meta);
  },
};
