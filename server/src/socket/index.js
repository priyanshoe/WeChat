import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { isOriginAllowed } from '../config/env.js';
import {
  extractTokenFromCookieHeader,
  verifySessionToken,
} from '../middleware/auth.js';
import { User } from '../models/User.js';
import { Message } from '../models/Message.js';
import { PresenceTracker } from './presence.js';

export function getUserRoom(userId) {
  return `user:${String(userId)}`;
}

export function createSocketServer(httpServer = null) {
  const presence = new PresenceTracker();

  const ioOptions = {
    cors: {
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (isOriginAllowed(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    },
    allowRequest(req, callback) {
      const origin = req.headers.origin;
      const requestHost = String(
        req.headers['x-forwarded-host'] || req.headers.host || ''
      )
        .split(',')[0]
        .trim();
      if (isOriginAllowed(origin, requestHost)) {
        return callback(null, true);
      }
      return callback('Origin not allowed', false);
    },
  };

  const io = httpServer ? new Server(httpServer, ioOptions) : new Server(ioOptions);

  // Authenticate every socket connection with the exact same HTTP-only JWT cookie
  io.use(async (socket, next) => {
    try {
      const origin = socket.handshake.headers.origin;
      const requestHost = String(
        socket.handshake.headers['x-forwarded-host'] ||
          socket.handshake.headers.host ||
          ''
      )
        .split(',')[0]
        .trim();

      if (origin && !isOriginAllowed(origin, requestHost)) {
        return next(new Error('Origin not allowed.'));
      }

      const token = extractTokenFromCookieHeader(socket.handshake.headers.cookie);
      const userId = verifySessionToken(token);

      if (!userId) {
        return next(new Error('Authentication required.'));
      }

      const user = await User.findById(userId);
      if (!user) {
        return next(new Error('Session is no longer valid.'));
      }

      socket.data.userId = user._id.toString();
      socket.data.user = user;
      return next();
    } catch {
      return next(new Error('Authentication failed.'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId;
    const room = getUserRoom(userId);
    socket.join(room);

    const { becameOnline } = presence.addConnection(userId, socket.id);

    // Send the full online snapshot to the newly connected socket
    socket.emit('presence:snapshot', {
      onlineUserIds: presence.getOnlineUserIds(),
    });

    if (becameOnline) {
      socket.broadcast.emit('presence:update', {
        userId,
        isOnline: true,
        lastSeenAt: null,
      });
    }

    socket.on('message:send', async (payload, callback) => {
      const ack = typeof callback === 'function' ? callback : () => {};

      try {
        // Sender is ALWAYS derived from the verified JWT session
        const senderId = socket.data.userId;
        const receiverId =
          typeof payload?.receiverId === 'string'
            ? payload.receiverId.trim()
            : '';
        const text =
          typeof payload?.text === 'string' ? payload.text.trim() : '';
        const clientTempId =
          typeof payload?.clientTempId === 'string' &&
          payload.clientTempId.trim().length > 0
            ? payload.clientTempId.trim().slice(0, 100)
            : null;

        if (!receiverId || !mongoose.isValidObjectId(receiverId)) {
          return ack({ ok: false, error: 'A valid recipient is required.' });
        }

        if (receiverId === senderId) {
          return ack({ ok: false, error: 'You cannot send messages to yourself.' });
        }

        if (!text) {
          return ack({ ok: false, error: 'Message text cannot be empty.' });
        }

        if (text.length > 2000) {
          return ack({
            ok: false,
            error: 'Message must be 2000 characters or fewer.',
          });
        }

        const recipient = await User.findById(receiverId).select('_id');
        if (!recipient) {
          return ack({ ok: false, error: 'Recipient not found.' });
        }

        // Idempotency guard: if a retry arrives with the same (senderId, clientTempId), return existing message
        if (clientTempId) {
          const existing = await Message.findOne({ senderId, clientTempId });
          if (existing) {
            return ack({ ok: true, message: existing.toSafeObject() });
          }
        }

        const message = await Message.create({
          senderId,
          receiverId: recipient._id,
          text,
          clientTempId,
        });

        const safeMessage = message.toSafeObject();

        // Deliver strictly to the sender's and recipient's personal rooms
        io.to(getUserRoom(senderId))
          .to(getUserRoom(recipient._id))
          .emit('message:new', safeMessage);

        return ack({ ok: true, message: safeMessage });
      } catch (error) {
        // Handle duplicate key race on (senderId, clientTempId)
        if (error?.code === 11000 && payload?.clientTempId) {
          const existing = await Message.findOne({
            senderId: socket.data.userId,
            clientTempId: String(payload.clientTempId).trim(),
          });
          if (existing) {
            return ack({ ok: true, message: existing.toSafeObject() });
          }
        }
        return ack({ ok: false, error: 'Failed to save message. Please try again.' });
      }
    });

    socket.on('disconnect', async () => {
      const { becameOffline } = presence.removeConnection(userId, socket.id);
      if (becameOffline) {
        const lastSeenAt = new Date();
        try {
          await User.findByIdAndUpdate(userId, { lastSeenAt });
        } catch {
          // Non-fatal if server is shutting down
        }
        io.emit('presence:update', {
          userId,
          isOnline: false,
          lastSeenAt: lastSeenAt.toISOString(),
        });
      }
    });
  });

  return { io, presence };
}
