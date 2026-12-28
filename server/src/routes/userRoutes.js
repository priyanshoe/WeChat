import express from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Message } from '../models/Message.js';
import { requireAuth } from '../middleware/auth.js';
import { normalizeString, isValidProfilePictureUrl } from '../utils/validation.js';

export function createUserRouter({ io, presence }) {
  const router = express.Router();

  router.use(requireAuth);

  // List all registered users except the logged-in user, with online status and latest message
  router.get('/', async (req, res, next) => {
    try {
      const currentObjectId = new mongoose.Types.ObjectId(req.userId);
      const users = await User.find({ _id: { $ne: currentObjectId } }).sort({ fullName: 1 });

      const latestByPartner = new Map();

      if (users.length > 0) {
        const summaries = await Message.aggregate([
          {
            $match: {
              $or: [
                { senderId: currentObjectId },
                { receiverId: currentObjectId },
              ],
            },
          },
          { $sort: { createdAt: -1 } },
          {
            $project: {
              partnerId: {
                $cond: [
                  { $eq: ['$senderId', currentObjectId] },
                  '$receiverId',
                  '$senderId',
                ],
              },
              senderId: 1,
              receiverId: 1,
              text: 1,
              createdAt: 1,
            },
          },
          {
            $group: {
              _id: '$partnerId',
              message: { $first: '$$ROOT' },
            },
          },
        ]);

        for (const row of summaries) {
          const msg = row.message;
          latestByPartner.set(row._id.toString(), {
            _id: msg._id.toString(),
            senderId: msg.senderId.toString(),
            receiverId: msg.receiverId.toString(),
            text: msg.text,
            createdAt: msg.createdAt ? new Date(msg.createdAt).toISOString() : null,
          });
        }
      }

      const payload = users.map((u) => {
        const id = u._id.toString();
        return u.toSafeObject({
          isOnline: presence.isOnline(id),
          latestMessage: latestByPartner.get(id) || null,
        });
      });

      return res.status(200).json({ users: payload });
    } catch (error) {
      return next(error);
    }
  });

  // Update the currently authenticated user's profile
  router.patch('/me', async (req, res, next) => {
    try {
      const updates = {};

      if (Object.prototype.hasOwnProperty.call(req.body || {}, 'fullName')) {
        const fullName = normalizeString(req.body.fullName);
        if (!fullName || fullName.length < 2 || fullName.length > 80) {
          return res.status(400).json({ message: 'Full name must be between 2 and 80 characters.' });
        }
        updates.fullName = fullName;
      }

      if (Object.prototype.hasOwnProperty.call(req.body || {}, 'profilePicture')) {
        const profilePicture = normalizeString(req.body.profilePicture);
        if (profilePicture.length > 500) {
          return res.status(400).json({ message: 'Profile picture URL must be 500 characters or fewer.' });
        }
        if (!isValidProfilePictureUrl(profilePicture)) {
          return res.status(400).json({ message: 'Profile picture must be a valid http(s) URL.' });
        }
        updates.profilePicture = profilePicture;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: 'No valid profile fields provided to update.' });
      }

      const updatedUser = await User.findByIdAndUpdate(
        req.userId,
        { $set: updates },
        { returnDocument: 'after', runValidators: true }
      );

      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found.' });
      }

      const safeUser = updatedUser.toSafeObject({
        isOnline: presence.isOnline(updatedUser._id),
      });

      if (io) {
        io.emit('user:updated', safeUser);
      }

      return res.status(200).json({ user: safeUser });
    } catch (error) {
      return next(error);
    }
  });

  // Fetch a single user's safe public profile
  router.get('/:id', async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: 'Invalid user ID.' });
      }

      const found = await User.findById(id);
      if (!found) {
        return res.status(404).json({ message: 'User not found.' });
      }

      return res.status(200).json({
        user: found.toSafeObject({
          isOnline: presence.isOnline(found._id),
        }),
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
