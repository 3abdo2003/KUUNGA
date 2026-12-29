import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Gate } from '../models/Gate.js';
import { StaffAssignment } from '../models/StaffAssignment.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { normalizeEmail, normalizePhone } from '../utils/crypto.js';
import { formatShortDateTime } from '../utils/formatters.js';

function serializeStaff(u, assignedEventTitle = 'All Events') {
  return {
    id: u._id.toString(),
    name: u.name,
    role: u.role === 'admin' ? 'Owner' : 'Door Scanner',
    email: u.email,
    phone: u.phone || '',
    assignedEvent: assignedEventTitle,
    assignedEventId: u.assignedEventId ? u.assignedEventId.toString() : null,
    assignedGate: u.assignedGateName || (u.role === 'admin' ? 'Full Access' : 'Main Gate'),
    scansToday: u.scansToday || 0,
    status: u.status,
    lastSeen: u.lastSeenAt ? formatShortDateTime(u.lastSeenAt) : 'Never',
  };
}

export const listStaff = asyncHandler(async (_req, res) => {
  const users = await User.find({ role: { $in: ['admin', 'guard'] } }).sort({ role: 1, createdAt: 1 });
  const events = await Event.find({}, 'title');
  const eventMap = new Map(events.map((e) => [e._id.toString(), e.title]));

  res.json({
    success: true,
    staff: users.map((u) => {
      const title =
        u.role === 'admin'
          ? 'All Events'
          : (u.assignedEventId && eventMap.get(u.assignedEventId.toString())) || 'All Events';
      return serializeStaff(u, title);
    }),
  });
});

export const createStaffMember = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, assignedEventId, assignedEvent, assignedGate, status } = req.body;
  if (!name || !email) {
    throw new AppError('Name and email are required.', 400);
  }
  const emailNorm = normalizeEmail(email);
  const exists = await User.findOne({ email: emailNorm });
  if (exists) throw new AppError('A user with that email already exists.', 409);

  const dbRole = role === 'Owner' || role === 'admin' ? 'admin' : 'guard';
  const tempPassword = password && password.length >= 6 ? password : 'Guard@KUUNGA2027!';
  const passwordHash = await User.hashPassword(tempPassword);

  let eventDoc = null;
  if (assignedEventId && /^[a-f0-9]{24}$/i.test(assignedEventId)) {
    eventDoc = await Event.findById(assignedEventId);
  } else if (assignedEvent && assignedEvent !== 'All Events') {
    eventDoc = await Event.findOne({ title: assignedEvent });
  }

  const user = await User.create({
    name: name.trim(),
    email: emailNorm,
    phone: phone || '',
    phoneNormalized: normalizePhone(phone || ''),
    passwordHash,
    role: dbRole,
    assignedEventId: eventDoc?._id || null,
    assignedGateName: assignedGate || (dbRole === 'admin' ? 'Full Access' : 'Main Gate'),
    status: status || 'Active',
  });

  if (dbRole === 'guard' && eventDoc) {
    await StaffAssignment.create({
      staffId: user._id,
      eventId: eventDoc._id,
      gateName: user.assignedGateName,
    }).catch(() => {});
  }

  res.status(201).json({
    success: true,
    member: serializeStaff(user, eventDoc?.title || 'All Events'),
    tempPasswordSet: !password,
  });
});

export const updateStaffMember = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('Staff member not found.', 404);

  const { name, email, phone, password, role, assignedEventId, assignedEvent, assignedGate, status } = req.body;
  if (name !== undefined) user.name = name.trim();
  if (email !== undefined) user.email = normalizeEmail(email);
  if (phone !== undefined) {
    user.phone = phone;
    user.phoneNormalized = normalizePhone(phone);
  }
  if (role !== undefined) {
    user.role = role === 'Owner' || role === 'admin' ? 'admin' : 'guard';
  }
  if (assignedGate !== undefined) user.assignedGateName = assignedGate;
  if (status !== undefined) user.status = status;
  if (password && password.length >= 6) {
    user.passwordHash = await User.hashPassword(password);
  }

  let eventDoc = null;
  if (assignedEventId && /^[a-f0-9]{24}$/i.test(assignedEventId)) {
    eventDoc = await Event.findById(assignedEventId);
    user.assignedEventId = eventDoc?._id || null;
  } else if (assignedEvent === 'All Events') {
    user.assignedEventId = null;
  } else if (assignedEvent) {
    eventDoc = await Event.findOne({ title: assignedEvent });
    user.assignedEventId = eventDoc?._id || null;
  } else if (user.assignedEventId) {
    eventDoc = await Event.findById(user.assignedEventId);
  }

  await user.save();

  if (user.role === 'guard' && user.assignedEventId) {
    await StaffAssignment.deleteMany({ staffId: user._id });
    await StaffAssignment.create({
      staffId: user._id,
      eventId: user.assignedEventId,
      gateName: user.assignedGateName || 'Main Gate',
    }).catch(() => {});
  }

  res.json({
    success: true,
    member: serializeStaff(user, user.role === 'admin' ? 'All Events' : eventDoc?.title || 'All Events'),
  });
});

export const deleteStaffMember = asyncHandler(async (req, res) => {
  if (req.user._id.toString() === req.params.id) {
    throw new AppError('You cannot delete your own admin account.', 400);
  }
  await StaffAssignment.deleteMany({ staffId: req.params.id });
  await User.deleteOne({ _id: req.params.id });
  res.json({ success: true, message: 'Staff member removed.' });
});

// Gates CRUD
export const listGates = asyncHandler(async (req, res) => {
  const filter = req.query.eventId ? { eventId: req.query.eventId } : {};
  const gates = await Gate.find(filter).populate('eventId', 'title');
  res.json({
    success: true,
    gates: gates.map((g) => ({
      id: g._id.toString(),
      name: g.name,
      eventId: g.eventId?._id?.toString() || '',
      eventTitle: g.eventId?.title || '',
      location: g.location,
      status: g.status,
    })),
  });
});

export const createGate = asyncHandler(async (req, res) => {
  const { name, eventId, location } = req.body;
  if (!name || !eventId) throw new AppError('Gate name and event are required.', 400);
  const gate = await Gate.create({ name: name.trim(), eventId, location: location || '' });
  res.status(201).json({ success: true, gate });
});
