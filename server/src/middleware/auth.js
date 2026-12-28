import { parseCookie } from 'cookie';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export function signSessionToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') {
    return null;
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (!payload || typeof payload !== 'object' || !payload.sub) {
      return null;
    }
    return String(payload.sub);
  } catch {
    return null;
  }
}

export function extractTokenFromCookieHeader(cookieHeader) {
  if (!cookieHeader || typeof cookieHeader !== 'string') {
    return null;
  }
  const parsed = parseCookie(cookieHeader);
  return parsed?.[env.cookieName] || null;
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[env.cookieName];
    const userId = verifySessionToken(token);

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({ message: 'Session is no longer valid.' });
    }

    req.user = user;
    req.userId = user._id.toString();
    return next();
  } catch (error) {
    return next(error);
  }
}
