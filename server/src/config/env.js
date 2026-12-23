import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const boolFromEnv = (defaultValue = false) =>
  z
    .string()
    .optional()
    .transform((v) => {
      if (v === undefined || v === '') return defaultValue;
      return ['true', '1', 'yes', 'on'].includes(v.trim().toLowerCase());
    });

const intFromEnv = (defaultValue, min = 0) =>
  z
    .string()
    .optional()
    .transform((v) => {
      if (v === undefined || v === '') return defaultValue;
      const n = Number.parseInt(v, 10);
      return Number.isFinite(n) && n >= min ? n : defaultValue;
    });

const renderUrl = process.env.RENDER_EXTERNAL_URL || '';

const urlWithDefault = (fallback) =>
  z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : fallback))
    .pipe(z.string().url());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: intFromEnv(4000, 1),
  APP_URL: urlWithDefault(renderUrl || 'http://localhost:5173'),
  API_URL: urlWithDefault(renderUrl || 'http://localhost:4000'),
  CORS_ORIGIN: z.string().optional().default(renderUrl || 'http://localhost:5173'),
  TRUST_PROXY: intFromEnv(0, 0),
  AUTO_MIGRATE_ON_BOOT: boolFromEnv(false),
  DB_SSL_REJECT_UNAUTHORIZED: boolFromEnv(true),
  BOOTSTRAP_ADMIN_NAME: z.string().optional().default(''),
  BOOTSTRAP_ADMIN_EMAIL: z.string().optional().default(''),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().optional().default(''),

  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required (MySQL connection URI)')
    .refine((v) => v.startsWith('mysql://') || v.startsWith('mysql2://'), {
      message: 'DATABASE_URL must be a mysql:// URI',
    }),
  DATABASE_MIGRATE_URL: z.string().optional(),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
  SESSION_TTL_HOURS: intFromEnv(24, 1),
  SESSION_REMEMBER_DAYS: intFromEnv(30, 1),
  LOGIN_MAX_ATTEMPTS: intFromEnv(5, 1),
  LOGIN_LOCKOUT_MINUTES: intFromEnv(15, 1),
  AUTH_EVENTS_RETENTION_DAYS: intFromEnv(90, 1),

  REQUIRE_PAYMENT_FOR_BOOKING: boolFromEnv(false),
  INSTANT_CARE_FEE_INR: intFromEnv(99, 1),
  INSTANT_CARE_EXPIRY_MINUTES: intFromEnv(15, 1),
  FREE_PLAN_DAILY_SEARCH_LIMIT: intFromEnv(5, 1),

  PRIVATE_STORAGE_DIR: z.string().default('./storage/private'),
  MAX_UPLOAD_MB: intFromEnv(5, 1),
  CLAMAV_HOST: z.string().optional().default(''),
  CLAMAV_PORT: intFromEnv(3310, 1),

  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().optional().default('gemini-flash-lite-latest'),

  GOOGLE_MAPS_API_KEY: z.string().optional().default(''),

  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),

  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: intFromEnv(587, 1),
  SMTP_SECURE: boolFromEnv(false),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  MAIL_FROM: z.string().optional().default('CAREX PILOT <no-reply@carexpilot.local>'),
  ADMIN_NOTIFY_EMAIL: z.string().optional().default(''),
  NOTIFY_OWNER_ON_LOGIN: boolFromEnv(true),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  console.error(`[ENV ERROR] Invalid server environment configuration:\n${issues}`);
  console.error('Copy .env.example to server/.env and fill in the required values.');
  process.exit(1);
}

const corsOrigins = (parsed.data.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export const env = Object.freeze({
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
  isDev: parsed.data.NODE_ENV === 'development',
  isTest: parsed.data.NODE_ENV === 'test',
  corsOrigins,
  privateStorageAbsDir: path.resolve(__dirname, '../..', parsed.data.PRIVATE_STORAGE_DIR),
});
