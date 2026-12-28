import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { isOriginAllowed } from './config/env.js';
import { verifyRequestOrigin } from './middleware/originCheck.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createUserRouter } from './routes/userRoutes.js';
import { createMessageRouter } from './routes/messageRoutes.js';

export function createApp({ io = null, presence }) {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      const requestHost = req.headers['x-forwarded-host'] || req.headers.host;
      if (isOriginAllowed(origin, requestHost)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(new Error('CORS origin not allowed'));
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(verifyRequestOrigin);

  app.get('/api/health', (req, res) => {
    res.status(200).json({ ok: true });
  });

  app.use('/api/auth', createAuthRouter({ presence }));
  app.use('/api/users', createUserRouter({ io, presence }));
  app.use('/api/messages', createMessageRouter());

  // 404 handler for unknown API routes
  app.use('/api', (req, res) => {
    res.status(404).json({ message: 'API endpoint not found.' });
  });

  app.get(["/", "/health"], (req, res) => {
    res.status(404).json({ message: 'server running' });
  });

  // Centralized error handler
  app.use((err, req, res, _next) => {
    if (err?.message === 'CORS origin not allowed') {
      return res.status(403).json({ message: 'CORS origin not allowed.' });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'Invalid JSON request body.' });
    }
    console.error('[Server Error]', err?.message || err);
    return res.status(500).json({ message: 'Internal server error.' });
  });

  return app;
}
