import { PrismaClient } from '@prisma/client';
import { appEnv, getScopedEnv } from './environment.js';
import { logger } from '../utils/logger.js';

// Prefer the environment-scoped URL, but never refuse to boot without it: a
// missing URL used to throw at import, which took down the whole serverless
// function and with it every route, including /health. Now the app starts, the
// database-backed routes answer 503 with the reason, and /health still reports.
const scopedDatabaseUrl = getScopedEnv('DATABASE_URL', { allowLegacyFallback: true });

export const databaseUrlSource = process.env[`DATABASE_URL_${appEnv.toUpperCase()}`]
  ? `DATABASE_URL_${appEnv.toUpperCase()}`
  : scopedDatabaseUrl
    ? 'DATABASE_URL'
    : null;

export const isDatabaseConfigured = Boolean(scopedDatabaseUrl);

if (!isDatabaseConfigured) {
  logger.error(`No database URL configured for ${appEnv}: set DATABASE_URL_${appEnv.toUpperCase()}. Database routes will answer 503.`);
} else if (databaseUrlSource === 'DATABASE_URL' && ['staging', 'production'].includes(appEnv)) {
  logger.warn(`Using DATABASE_URL for ${appEnv}; DATABASE_URL_${appEnv.toUpperCase()} is not set.`);
}

let client = null;

const buildClient = () =>
  new PrismaClient({
    ...(scopedDatabaseUrl ? { datasources: { db: { url: scopedDatabaseUrl } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

// Constructing PrismaClient needs the URL, so it is created on first use
// instead of at import time.
const prisma = new Proxy(
  {},
  {
    get(_target, property) {
      if (!client) client = buildClient();
      const value = client[property];
      return typeof value === 'function' ? value.bind(client) : value;
    },
    has(_target, property) {
      if (!client) client = buildClient();
      return property in client;
    },
  },
);

export default prisma;
