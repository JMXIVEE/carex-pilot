import knex from 'knex';
import { env } from './env.js';

function buildConnection(uri) {
  const parsed = new URL(uri);
  const isLocal = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ''),
    ...(isLocal && !env.isProd
      ? { allowPublicKeyRetrieval: true }
      : { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED } }),
  };
}

export const db = knex({
  client: 'mysql2',
  connection: buildConnection(env.DATABASE_URL),
  pool: {
    min: env.isProd ? 2 : 1,
    max: env.isProd ? 15 : 10,
  },
  acquireConnectionTimeout: 10000,
});

export async function pingDatabase() {
  await db.raw('SELECT 1');
  return true;
}
