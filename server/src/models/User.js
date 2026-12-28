import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    profilePicture: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    lastSeenAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeObject = function toSafeObject({ isOnline = false, latestMessage = null } = {}) {
  return {
    _id: this._id.toString(),
    fullName: this.fullName,
    email: this.email,
    profilePicture: this.profilePicture || '',
    isOnline: Boolean(isOnline),
    lastSeenAt: this.lastSeenAt ? this.lastSeenAt.toISOString() : null,
    latestMessage,
    createdAt: this.createdAt ? this.createdAt.toISOString() : null,
    updatedAt: this.updatedAt ? this.updatedAt.toISOString() : null,
  };
};

export const User = mongoose.model('User', userSchema);
