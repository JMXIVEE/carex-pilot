import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Resource not found.' });
}

export function errorHandler(err, req, res, _next) {
  if (err?.message === 'Origin not allowed by CORS policy') {
    return res.status(403).json({ error: 'Request origin is not permitted.' });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: `Uploaded file exceeds the ${env.MAX_UPLOAD_MB} MB limit.` });
  }

  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'A conflicting record already exists.' });
  }

  const status = Number.isInteger(err?.status) && err.status >= 400 && err.status < 600
    ? err.status
    : 500;

  if (status >= 500) {
    logger.error('unhandled_error', {
      path: req.originalUrl.split('?')[0],
      method: req.method,
      error: err,
    });
  }

  const safeMessage =
    status < 500 && err?.expose !== false && err?.message
      ? err.message
      : 'An unexpected server error occurred. Please try again.';

  return res.status(status).json({
    error: safeMessage,
    ...(!env.isProd && err?.code ? { code: err.code } : {}),
  });
}

export function createHttpError(status, message, code) {
  const err = new Error(message);
  err.status = status;
  err.expose = true;
  if (code) err.code = code;
  return err;
}
