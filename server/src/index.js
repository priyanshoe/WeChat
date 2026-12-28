import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { createSocketServer } from './socket/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const clientDir = path.resolve(rootDir, 'client');
const distDir = path.resolve(rootDir, 'dist');

async function startServer() {
  const dbInfo = await connectDatabase();
  if (dbInfo.mode === 'in-memory') {
    console.log('[DB] Running with in-memory MongoDB instance (set MONGODB_URI in server/.env for persistent storage).');
  } else {
    console.log('[DB] Connected to MongoDB.');
  }

  if (env.usingEphemeralJwtSecret) {
    console.log('[Auth] JWT_SECRET not set; using ephemeral in-memory secret for this process.');
  }

  // Create unattached Socket.IO server so Express/Vite can be wrapped cleanly before attach()
  const { io, presence } = createSocketServer();
  const app = createApp({ io, presence });

  // Mount the React client when SERVE_CLIENT=true (used by the unified preview server)
  if (env.serveClient) {
    if (env.isProduction && fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
          return next();
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        configFile: path.join(clientDir, 'vite.config.js'),
        root: clientDir,
        server: {
          middlewareMode: true,
          hmr: process.env.DISABLE_HMR !== 'true',
          watch: process.env.DISABLE_HMR === 'true' ? null : {},
        },
        appType: 'spa',
      });
      app.use((req, res, next) => {
        if (req.url?.startsWith('/socket.io')) {
          return next();
        }
        return vite.middlewares(req, res, next);
      });
    }
  }

  // Create HTTP server with Express app BEFORE attaching Socket.IO
  const httpServer = http.createServer(app);
  io.attach(httpServer);

  httpServer.listen(env.port, '0.0.0.0', () => {
    console.log(`[Server] Listening on http://localhost:${env.port}`);
  });

  async function shutdown() {
    io.close();
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((error) => {
  console.error('[Startup Failed]', error?.message || error);
  process.exit(1);
});
