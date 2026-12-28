import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PRODUCTION = NODE_ENV === 'production';

// Generate an ephemeral in-memory secret only when JWT_SECRET is omitted outside production
let resolvedJwtSecret = process.env.JWT_SECRET?.trim() || '';
let usingEphemeralJwtSecret = false;

if (!resolvedJwtSecret) {
  resolvedJwtSecret = crypto.randomBytes(32).toString('hex');
  usingEphemeralJwtSecret = true;
}

export function getAllowedOrigins() {
  const raw = [
    process.env.CLIENT_ORIGIN || '',
    process.env.APP_URL || '',
  ]
    .join(',')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (raw.length === 0) {
    return ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173', 'http://127.0.0.1:3000'];
  }

  return [...new Set(raw)];
}

export function isOriginAllowed(origin, requestHost) {
  if (!origin) return true;
  const normalizedOrigin = origin.replace(/\/+$/, '');
  const allowedOrigins = getAllowedOrigins();

  if (allowedOrigins.includes(normalizedOrigin)) {
    return true;
  }

  if (requestHost) {
    try {
      const originHost = new URL(normalizedOrigin).host;
      const normalizedRequestHost = String(requestHost).split(',')[0].trim();
      if (originHost === normalizedRequestHost) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

function parseOptionalBoolean(value) {
  if (value === undefined || value === '') return undefined;
  const lower = String(value).toLowerCase();
  if (lower === 'true') return true;
  if (lower === 'false') return false;
  return undefined;
}

export const env = {
  port: Number(process.env.PORT) || 8000,
  nodeEnv: NODE_ENV,
  isProduction: IS_PRODUCTION,
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  allowInMemoryDb: process.env.ALLOW_IN_MEMORY_DB === 'true',
  serveClient: process.env.SERVE_CLIENT === 'true',
  jwtSecret: resolvedJwtSecret,
  usingEphemeralJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'token',
  cookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
  cookieSecureOverride: parseOptionalBoolean(process.env.COOKIE_SECURE),
  cookieSameSiteOverride: process.env.COOKIE_SAMESITE?.trim().toLowerCase() || undefined,
  cookiePartitionedOverride: parseOptionalBoolean(process.env.COOKIE_PARTITIONED),
};

export function getCookieOptions(req) {
  const forwardedProto = String(req?.headers?.['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isHttps = Boolean(req?.secure) || forwardedProto === 'https';

  const secure =
    env.cookieSecureOverride !== undefined ? env.cookieSecureOverride : isHttps;

  const sameSite =
    env.cookieSameSiteOverride || (secure ? 'none' : 'lax');

  const partitioned =
    env.cookiePartitionedOverride !== undefined
      ? env.cookiePartitionedOverride
      : secure && sameSite === 'none';

  const options = {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: env.cookieMaxAgeMs,
  };

  if (partitioned) {
    options.partitioned = true;
  }

  return options;
}

export function getClearCookieOptions(req) {
  const options = getCookieOptions(req);
  delete options.maxAge;
  return options;
}
