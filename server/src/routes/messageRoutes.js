import express from 'express';
import mongoose from 'mongoose';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

export function createMessageRouter() {
  const router = express.Router();

  router.use(requireAuth);

  // Strictly scoped to messages exchanged between the authenticated user and :userId
  router.get('/:userId', async (req, res, next) => {
    try {
      const { userId } = req.params;

      if (!mongoose.isValidObjectId(userId)) {
        return res.status(400).json({ message: 'Invalid user ID.' });
      }

      if (userId === req.userId) {
        return res.status(400).json({ message: 'Cannot fetch messages with yourself.' });
      }

      const otherUser = await User.findById(userId).select('_id');
      if (!otherUser) {
        return res.status(404).json({ message: 'User not found.' });
      }

      const currentObjectId = new mongoose.Types.ObjectId(req.userId);
      const otherObjectId = new mongoose.Types.ObjectId(userId);

      const messages = await Message.find({
        $or: [
          { senderId: currentObjectId, receiverId: otherObjectId },
          { senderId: otherObjectId, receiverId: currentObjectId },
        ],
      }).sort({ createdAt: 1, _id: 1 });

      return res.status(200).json({
        messages: messages.map((msg) => msg.toSafeObject()),
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
