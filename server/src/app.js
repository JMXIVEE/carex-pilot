import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { generalApiLimiter } from './middleware/rateLimit.js';
import {
  buildCorsMiddleware,
  buildHelmetMiddleware,
  requestLogger,
} from './middleware/security.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import caretakerRoutes from './routes/caretakerRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import engagementRoutes from './routes/engagementRoutes.js';
import matchingRoutes from './routes/matchingRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.TRUST_PROXY > 0) {
    app.set('trust proxy', env.TRUST_PROXY);
  }

  app.use(buildHelmetMiddleware());
  app.use(buildCorsMiddleware());
  app.use(cookieParser());
  // Reserve raw body strictly for payment webhook signature verification
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        if (req.originalUrl === '/api/payments/webhook') {
          req.rawBody = buf;
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));
  app.use(requestLogger);

  app.use('/api', generalApiLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/patient', patientRoutes);
  app.use('/api/caretakers', caretakerRoutes);
  app.use('/api/matching', matchingRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api/appointments', bookingRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/media', mediaRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api', engagementRoutes);
  app.use('/api', dashboardRoutes);

  app.use('/api/*', notFoundHandler);

  // Serve built React SPA from client/dist on the same origin (enables 1-URL Render deploy & phone access)
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const clientDistDir = path.resolve(__dirname, '../../client/dist');
  const clientIndexHtml = path.join(clientDistDir, 'index.html');
  if (fs.existsSync(clientIndexHtml)) {
    app.use(
      express.static(clientDistDir, {
        index: false,
        maxAge: '7d',
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(clientIndexHtml);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
