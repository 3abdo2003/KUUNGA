import { z } from 'zod';
import { User } from '../models/User.js';
import { StaffAssignment } from '../models/StaffAssignment.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { signToken } from '../middleware/auth.js';
import { normalizeEmail, normalizePhone } from '../utils/crypto.js';

const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(6).max(30).optional().default(''),
  password: z.string().min(6).max(128),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  portal: z.enum(['customer', 'guard', 'admin']).optional(),
});

export const register = asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const email = normalizeEmail(data.email);
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }
  const passwordHash = await User.hashPassword(data.password);
  const user = await User.create({
    name: data.name.trim(),
    email,
    phone: data.phone.trim(),
    phoneNormalized: normalizePhone(data.phone),
    passwordHash,
    role: 'customer',
  });
  const token = signToken(user);
  res.status(201).json({
    success: true,
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);
  const email = normalizeEmail(data.email);
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }
  if (user.status === 'Inactive') {
    throw new AppError('This account has been deactivated.', 403);
  }
  const ok = await user.comparePassword(data.password);
  if (!ok) {
    throw new AppError('Invalid email or password.', 401);
  }
  if (data.portal === 'admin' && user.role !== 'admin') {
    throw new AppError('Admin access required for this portal.', 403);
  }
  if (data.portal === 'guard' && !['guard', 'admin'].includes(user.role)) {
    throw new AppError('Guard or staff access required for this portal.', 403);
  }

  user.lastSeenAt = new Date();
  await user.save();

  const assignments =
    user.role === 'guard'
      ? await StaffAssignment.find({ staffId: user._id }).populate('eventId', 'title date venue city status')
      : [];

  const token = signToken(user);
  res.json({
    success: true,
    token,
    user: user.toJSON(),
    assignments,
  });
});

export const me = asyncHandler(async (req, res) => {
  const assignments =
    req.user.role === 'guard'
      ? await StaffAssignment.find({ staffId: req.user._id }).populate('eventId', 'title date venue city status')
      : [];
  res.json({
    success: true,
    user: req.user.toJSON(),
    assignments,
  });
});
