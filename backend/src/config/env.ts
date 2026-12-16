import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().min(1).default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),
});

const parsed = envSchema.safeParse(process.env);
const nodeEnv = parsed.success ? parsed.data.NODE_ENV : (process.env.NODE_ENV ?? 'development');

if (!parsed.success) {
  if (nodeEnv === 'production') {
    console.error('Fatal production environment validation error:', parsed.error.flatten().fieldErrors);
    process.exit(1);
  }
  console.warn(
    'Environment validation warning (development fallback active):',
    parsed.error.flatten().fieldErrors
  );
}

const rawClientUrls = parsed.success
  ? parsed.data.CLIENT_URL
  : (process.env.CLIENT_URL ?? 'http://localhost:5173');

const clientOrigins = rawClientUrls
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const jwtSecret = process.env.JWT_SECRET ?? '';
if (nodeEnv === 'production' && jwtSecret.length < 32) {
  console.error('Fatal production security error: JWT_SECRET must be at least 32 characters in production.');
  process.exit(1);
}

export const env = {
  NODE_ENV: nodeEnv,
  PORT: parsed.success ? parsed.data.PORT : Number(process.env.PORT ?? 5000),
  CLIENT_URL: clientOrigins[0] ?? 'http://localhost:5173',
  CLIENT_ORIGINS: clientOrigins.length > 0 ? clientOrigins : ['http://localhost:5173'],
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? '7d',
  RATE_LIMIT_WINDOW_MS: parsed.success
    ? parsed.data.RATE_LIMIT_WINDOW_MS
    : Number(process.env.RATE_LIMIT_WINDOW_MS ?? 900000),
  RATE_LIMIT_MAX_REQUESTS: parsed.success
    ? parsed.data.RATE_LIMIT_MAX_REQUESTS
    : Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 100),
};
