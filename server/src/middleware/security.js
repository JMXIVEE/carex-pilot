import cors from 'cors';
import helmet from 'helmet';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export function buildHelmetMiddleware() {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          'https://maps.googleapis.com',
          'https://maps.gstatic.com',
          'https://checkout.razorpay.com',
        ],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          'https://maps.googleapis.com',
          'https://maps.gstatic.com',
          'https://*.googleusercontent.com',
          'https://images.unsplash.com',
        ],
        connectSrc: [
          "'self'",
          'https://maps.googleapis.com',
          'https://api.razorpay.com',
          'https://lumberjack.razorpay.com',
          ...env.corsOrigins,
        ],
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: env.isProd ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: env.isProd
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    noSniff: true,
    frameguard: { action: 'deny' },
  });
}

export function buildCorsMiddleware() {
  return cors((req, callback) => {
    const origin = req.get('origin');
    const host = req.get('host');

    const baseOpts = {
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Requested-With'],
      exposedHeaders: ['Content-Disposition'],
      maxAge: 600,
    };

    // Allow same-origin / server-to-server requests without Origin header
    if (!origin) return callback(null, { ...baseOpts, origin: true });

    // Allow configured CORS allowlist & APP_URL
    if (env.corsOrigins.includes(origin) || origin === env.APP_URL) {
      return callback(null, { ...baseOpts, origin: true });
    }

    // Allow exact same-host origin (single-URL Render / HTTPS tunnel / LAN phone access)
    try {
      const originHost = new URL(origin).host;
      if (host && originHost === host) {
        return callback(null, { ...baseOpts, origin: true });
      }
    } catch {
      // malformed origin header falls through to deny
    }

    return callback(new Error('Origin not allowed by CORS policy'));
  });
}

export function requestLogger(req, res, next) {
  const started = Date.now();
  res.on('finish', () => {
    logger.info('http_request', {
      method: req.method,
      path: req.originalUrl.split('?')[0],
      status: res.statusCode,
      durationMs: Date.now() - started,
      role: req.user?.role ?? 'anon',
    });
  });
  next();
}
