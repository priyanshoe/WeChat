import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    clientTempId: {
      type: String,
      default: null,
      maxlength: 100,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ senderId: 1, receiverId: 1, createdAt: 1 });
messageSchema.index(
  { senderId: 1, clientTempId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientTempId: { $type: 'string' } },
  }
);

messageSchema.methods.toSafeObject = function toSafeObject() {
  return {
    _id: this._id.toString(),
    senderId: this.senderId.toString(),
    receiverId: this.receiverId.toString(),
    text: this.text,
    clientTempId: this.clientTempId || null,
    createdAt: this.createdAt ? this.createdAt.toISOString() : new Date().toISOString(),
  };
};

export const Message = mongoose.model('Message', messageSchema);
