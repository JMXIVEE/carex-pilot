import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const migrateUrl = process.env.DATABASE_MIGRATE_URL || process.env.DATABASE_URL;

function parseConnection(uri) {
  if (!uri) return undefined;
  const parsed = new URL(uri);
  const isLocal = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ''),
    ...(isLocal
      ? { allowPublicKeyRetrieval: true }
      : { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' } }),
  };
}

/** @type {import("knex").Knex.Config} */
const config = {
  development: {
    client: 'mysql2',
    connection: parseConnection(migrateUrl),
    pool: { min: 1, max: 10 },
    migrations: {
      directory: path.join(__dirname, 'src/db/migrations'),
      tableName: 'knex_migrations',
      loadExtensions: ['.js'],
    },
    seeds: {
      directory: path.join(__dirname, 'src/db/seeds'),
      loadExtensions: ['.js'],
    },
  },
  production: {
    client: 'mysql2',
    connection: parseConnection(migrateUrl),
    pool: { min: 2, max: 15 },
    migrations: {
      directory: path.join(__dirname, 'src/db/migrations'),
      tableName: 'knex_migrations',
      loadExtensions: ['.js'],
    },
  },
};

export default config;
