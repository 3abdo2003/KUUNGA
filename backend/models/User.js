import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, trim: true, default: '' },
    phoneNormalized: { type: String, index: true, default: '' },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['customer', 'guard', 'admin'],
      default: 'customer',
      index: true,
    },
    city: { type: String, trim: true, default: '' },
    customerTier: {
      type: String,
      enum: ['Active', 'VIP'],
      default: 'Active',
    },
    status: {
      type: String,
      enum: ['Active', 'On Break', 'Inactive'],
      default: 'Active',
      index: true,
    },
    assignedEventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    assignedGateName: { type: String, trim: true, default: '' },
    scansToday: { type: Number, default: 0 },
    lastSeenAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = async function comparePassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.statics.hashPassword = async function hashPassword(plain) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plain, salt);
};

userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
