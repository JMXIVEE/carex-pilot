import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import {
  deliverEmailNow,
  sendOwnerLoginDigestIfDue,
} from '../services/emailQueueService.js';

let jobTimer = null;
let digestTimer = null;
let cleanupTimer = null;
let running = false;

async function processPendingJobs() {
  if (running) return;
  running = true;
  try {
    const jobs = await db('background_jobs')
      .where({ status: 'pending' })
      .where('run_after', '<=', db.fn.now())
      .orderBy('created_at', 'asc')
      .limit(10);

    for (const job of jobs) {
      // Optimistic lock claim
      const claimed = await db('background_jobs')
        .where({ id: job.id, status: 'pending' })
        .update({
          status: 'processing',
          locked_at: db.fn.now(),
          attempts: job.attempts + 1,
        });
      if (!claimed) continue;

      try {
        const payload =
          typeof job.payload_json === 'string'
            ? JSON.parse(job.payload_json)
            : job.payload_json;

        if (job.job_type === 'send_email') {
          await deliverEmailNow(payload);
        } else {
          logger.warn('unknown_background_job', { jobType: job.job_type, id: job.id });
        }

        await db('background_jobs')
          .where({ id: job.id })
          .update({ status: 'completed', last_error: null });
      } catch (err) {
        const nextAttempt = job.attempts + 1;
        const exhausted = nextAttempt >= job.max_attempts;
        const backoffSeconds = Math.min(300, 15 * 2 ** nextAttempt);
        await db('background_jobs')
          .where({ id: job.id })
          .update({
            status: exhausted ? 'failed' : 'pending',
            last_error: String(err?.message || 'job_failed').slice(0, 500),
            run_after: new Date(Date.now() + backoffSeconds * 1000),
          });
        logger.error('background_job_error', { jobId: job.id, exhausted, error: err });
      }
    }
  } catch (err) {
    // Keep worker alive even if DB is temporarily restarting
    logger.warn('background_worker_poll_error', { error: err });
  } finally {
    running = false;
  }
}

async function pruneOldAuthEvents() {
  try {
    const cutoff = new Date(
      Date.now() - env.AUTH_EVENTS_RETENTION_DAYS * 24 * 60 * 60 * 1000
    );
    const deleted = await db('auth_events').where('created_at', '<', cutoff).del();
    if (deleted > 0) {
      logger.info('auth_events_pruned', { deleted, retentionDays: env.AUTH_EVENTS_RETENTION_DAYS });
    }
  } catch (err) {
    logger.warn('auth_events_prune_error', { error: err });
  }
}

export function startBackgroundWorker() {
  if (jobTimer) return;
  jobTimer = setInterval(processPendingJobs, 4000);
  // 15-minute batched digest for successful patient/caretaker logins
  digestTimer = setInterval(() => {
    sendOwnerLoginDigestIfDue().catch((err) =>
      logger.error('owner_login_digest_error', { error: err })
    );
  }, 15 * 60 * 1000);
  // Daily retention pruning
  cleanupTimer = setInterval(pruneOldAuthEvents, 24 * 60 * 60 * 1000);

  // Kick once shortly after boot
  setTimeout(processPendingJobs, 1500);
}

export function stopBackgroundWorker() {
  if (jobTimer) clearInterval(jobTimer);
  if (digestTimer) clearInterval(digestTimer);
  if (cleanupTimer) clearInterval(cleanupTimer);
  jobTimer = null;
  digestTimer = null;
  cleanupTimer = null;
}

export { processPendingJobs };
