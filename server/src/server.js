import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { db, pingDatabase } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { getIntegrationModes } from './config/modes.js';
import { startBackgroundWorker, stopBackgroundWorker } from './jobs/worker.js';
import { hashPassword } from './utils/password.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runStartupTasks() {
  if (env.AUTO_MIGRATE_ON_BOOT) {
    const [batch, log] = await db.migrate.latest({
      directory: path.resolve(__dirname, 'db/migrations'),
    });
    logger.info('database_migrations_ready', { batch, applied: log.length });
  }

  // Optional one-time initial Admin bootstrap for cloud hosts without an interactive shell (e.g. Render free tier)
  const bootEmail = env.BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase();
  const bootPassword = env.BOOTSTRAP_ADMIN_PASSWORD;
  const bootName = env.BOOTSTRAP_ADMIN_NAME.trim() || 'CAREX PILOT Admin';
  if (bootEmail && bootPassword) {
    if (bootPassword.length < 12 || !/[A-Za-z]/.test(bootPassword) || !/[0-9]/.test(bootPassword)) {
      logger.warn('bootstrap_admin_skipped_weak_password');
    } else {
      const existing = await db('users').select('id').where({ email: bootEmail }).first();
      if (!existing) {
        const passwordHash = await hashPassword(bootPassword);
        await db('users').insert({
          id: crypto.randomUUID(),
          role: 'admin',
          full_name: bootName,
          email: bootEmail,
          phone: null,
          password_hash: passwordHash,
          is_active: true,
          is_blocked: false,
          email_verified_at: db.fn.now(),
          is_demo: false,
        });
        logger.info('bootstrap_admin_created', { email: bootEmail });
      }
    }
  }
}

const app = createApp();
const modes = getIntegrationModes();

const server = app.listen(env.PORT, '0.0.0.0', async () => {
  logger.info('server_started', {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    modes: Object.fromEntries(Object.entries(modes).map(([k, v]) => [k, v.mode])),
  });

  try {
    await pingDatabase();
    logger.info('database_connected');
    await runStartupTasks();
    startBackgroundWorker();
  } catch (err) {
    logger.error('database_connection_failed', {
      message: 'MySQL is not reachable yet. Run scripts/setup-mysql.sql, configure server/.env, and start MySQL 8.0.',
      error: err,
    });
  }
});

async function shutdown(signal) {
  logger.info('server_shutting_down', { signal });
  stopBackgroundWorker();
  server.close(async () => {
    try {
      await db.destroy();
    } finally {
      process.exit(0);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
