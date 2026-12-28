import express from 'express';
import bcrypt from 'bcrypt';
import { User } from '../models/User.js';
import { env, getCookieOptions, getClearCookieOptions } from '../config/env.js';
import { requireAuth, signSessionToken } from '../middleware/auth.js';
import { isValidEmail, normalizeString, isValidProfilePictureUrl } from '../utils/validation.js';

const BCRYPT_ROUNDS = 10;

export function createAuthRouter({ presence }) {
  const router = express.Router();

  router.post('/signup', async (req, res, next) => {
    try {
      const fullName = normalizeString(req.body?.fullName);
      const email = normalizeString(req.body?.email).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const profilePicture = normalizeString(req.body?.profilePicture);

      if (!fullName || fullName.length < 2 || fullName.length > 80) {
        return res.status(400).json({ message: 'Full name must be between 2 and 80 characters.' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ message: 'Please provide a valid email address.' });
      }
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters.' });
      }
      if (password.length > 128) {
        return res.status(400).json({ message: 'Password must be 128 characters or fewer.' });
      }
      if (!isValidProfilePictureUrl(profilePicture)) {
        return res.status(400).json({ message: 'Profile picture must be a valid http(s) URL.' });
      }

      const existing = await User.findOne({ email }).select('_id');
      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const user = await User.create({
        fullName,
        email,
        passwordHash,
        profilePicture,
      });

      const token = signSessionToken(user._id);
      res.cookie(env.cookieName, token, getCookieOptions(req));

      return res.status(201).json({
        user: user.toSafeObject({ isOnline: presence.isOnline(user._id) }),
      });
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }
      return next(error);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const email = normalizeString(req.body?.email).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!isValidEmail(email) || !password) {
        return res.status(400).json({ message: 'Please enter a valid email and password.' });
      }

      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      const token = signSessionToken(user._id);
      res.cookie(env.cookieName, token, getCookieOptions(req));

      return res.status(200).json({
        user: user.toSafeObject({ isOnline: presence.isOnline(user._id) }),
      });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/me', requireAuth, (req, res) => {
    return res.status(200).json({
      user: req.user.toSafeObject({ isOnline: presence.isOnline(req.userId) }),
    });
  });

  router.post('/logout', (req, res) => {
    res.clearCookie(env.cookieName, getClearCookieOptions(req));
    return res.status(200).json({ message: 'Logged out successfully.' });
  });

  return router;
}
