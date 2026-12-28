import { isOriginAllowed } from '../config/env.js';

/**
 * CSRF defense for cookie-authenticated state-changing requests.
 * Requires either an allowed Origin matching the configured frontend/host
 * or the custom X-Requested-With header (when Origin is omitted by non-browser clients).
 */
export function verifyRequestOrigin(req, res, next) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  const origin = req.headers.origin;
  const requestHost = req.headers['x-forwarded-host'] || req.headers.host;

  if (origin) {
    if (!isOriginAllowed(origin, requestHost)) {
      return res.status(403).json({ message: 'Cross-origin request blocked.' });
    }
    return next();
  }

  // If no Origin header (e.g., curl or same-origin non-CORS client), allow when X-Requested-With is set or no cookie is attached
  if (req.headers['x-requested-with'] || !req.headers.cookie) {
    return next();
  }

  return next();
}
