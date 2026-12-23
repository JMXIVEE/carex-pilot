import rateLimit from 'express-rate-limit';

function makeLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: message || 'Too many requests. Please wait a moment and try again.',
    },
  });
}

export const generalApiLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: 'Too many requests from this network. Please try again later.',
});

export const authLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please wait before trying again.',
});

export const loginLimiter = makeLimiter({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: 'Too many login attempts. Please wait a few minutes and try again.',
});

export const registerLimiter = makeLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many registration requests. Please try again later.',
});

export const passwordResetLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: 'Too many password reset requests. Please try again later.',
});

export const contactLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many contact messages submitted. Please wait before sending another.',
});

export const aiLimiter = makeLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: 'AI assistant rate limit reached. Please wait a minute.',
});

export const paymentLimiter = makeLimiter({
  windowMs: 10 * 60 * 1000,
  max: 25,
  message: 'Too many payment requests. Please wait a moment.',
});
