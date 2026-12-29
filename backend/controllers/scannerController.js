import { z } from 'zod';
import { Ticket } from '../models/Ticket.js';
import { Event } from '../models/Event.js';
import { CheckIn } from '../models/CheckIn.js';
import { StaffAssignment } from '../models/StaffAssignment.js';
import { User } from '../models/User.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { parseAndVerifyQr } from '../utils/crypto.js';
import { formatTimeOnly, formatShortDateTime } from '../utils/formatters.js';

async function getGuardAllowedEvents(user) {
  if (user.role === 'admin') {
    const events = await Event.find({ status: { $nin: ['Archived'] } }).sort({ isoDate: 1 });
    return events.map((e) => ({
      eventId: e._id.toString(),
      eventTitle: e.title,
      date: e.date,
      doorsTime: e.doorsTime,
      venue: e.venue,
      city: e.city,
      gateName: 'All Gates',
    }));
  }

  const assignments = await StaffAssignment.find({ staffId: user._id }).populate('eventId');
  const results = assignments
    .filter((a) => a.eventId)
    .map((a) => ({
      eventId: a.eventId._id.toString(),
      eventTitle: a.eventId.title,
      date: a.eventId.date,
      doorsTime: a.eventId.doorsTime,
      venue: a.eventId.venue,
      city: a.eventId.city,
      gateName: a.gateName || 'Main Gate',
    }));

  // Fallback to user.assignedEventId if set directly on User record
  if (!results.length && user.assignedEventId) {
    const evt = await Event.findById(user.assignedEventId);
    if (evt) {
      results.push({
        eventId: evt._id.toString(),
        eventTitle: evt.title,
        date: evt.date,
        doorsTime: evt.doorsTime,
        venue: evt.venue,
        city: evt.city,
        gateName: user.assignedGateName || 'Main Gate',
      });
    }
  }
  return results;
}

export const getScannerDashboard = asyncHandler(async (req, res) => {
  const allowed = await getGuardAllowedEvents(req.user);
  const requestedEventId = req.query.eventId;
  const activeAssignment =
    (requestedEventId && allowed.find((a) => a.eventId === requestedEventId)) || allowed[0] || null;

  if (!activeAssignment) {
    return res.json({
      success: true,
      assignments: [],
      activeEvent: null,
      stats: { totalIssued: 0, checkedIn: 0, remaining: 0, percentage: 0 },
      recentScans: [],
    });
  }

  const eventId = activeAssignment.eventId;
  const [totalIssued, checkedIn, recentScans] = await Promise.all([
    Ticket.countDocuments({ eventId, status: { $in: ['Valid', 'Used'] } }),
    Ticket.countDocuments({ eventId, status: 'Used' }),
    CheckIn.find({ eventId }).sort({ scannedAt: -1 }).limit(15),
  ]);

  const remaining = Math.max(0, totalIssued - checkedIn);
  const percentage = totalIssued > 0 ? Math.round((checkedIn / totalIssued) * 100) : 0;

  return res.json({
    success: true,
    assignments: allowed,
    activeEvent: activeAssignment,
    stats: { totalIssued, checkedIn, remaining, percentage },
    recentScans: recentScans.map((s) => ({
      id: s._id.toString(),
      eventId: s.eventId?.toString() || '',
      ticketCode: s.ticketCode,
      attendee: s.attendeeName,
      tier: s.tierName,
      gate: s.gateName,
      staff: s.guardName,
      timestamp: formatTimeOnly(s.scannedAt),
      method: s.method,
      state: s.validationResult === 'refunded' ? 'cancelled' : s.validationResult,
      detail: s.detail,
    })),
  });
});

/**
 * Core concurrency-safe ticket validation logic.
 * Handles all 5 required outcomes:
 * 1. valid
 * 2. already_used
 * 3. invalid
 * 4. refunded
 * 5. wrong_event (unauthorized event / gate)
 */
async function performValidation({ rawInput, eventId, gateName, method, user, clientScanId }) {
  const parsed = parseAndVerifyQr(rawInput);

  if (parsed.isSignedQr && !parsed.valid) {
    const log = await CheckIn.create({
      ticketCode: 'FORGED-QR',
      eventId: eventId || null,
      gateName,
      guardId: user._id,
      guardName: user.name,
      attendeeName: 'Unknown',
      tierName: 'Unverified',
      method,
      validationResult: 'invalid',
      detail: 'QR cryptographic signature failed verification.',
      clientScanId: clientScanId || undefined,
    });
    return {
      outcome: 'invalid',
      title: 'INVALID TICKET',
      message: 'This code could not be verified against the ticket ledger. Do not admit the guest.',
      ticket: null,
      logId: log._id.toString(),
    };
  }

  const code = parsed.ticketCode;
  if (!code) {
    throw new AppError('Ticket code is empty.', 400);
  }

  const allowed = await getGuardAllowedEvents(user);
  const targetEventId = eventId || allowed[0]?.eventId;

  // Guard authorization check for requested event
  if (user.role === 'guard' && targetEventId && !allowed.some((a) => a.eventId === targetEventId)) {
    return {
      outcome: 'wrong_event',
      title: 'UNAUTHORIZED GATE',
      message: 'You are not assigned to manage check-ins for this event.',
      ticket: null,
    };
  }

  const existing = await Ticket.findOne({ ticketCode: code }).populate('eventId', 'title date venue city');

  // Case 3: Invalid Ticket (not found in DB)
  if (!existing) {
    await CheckIn.create({
      ticketCode: code,
      eventId: targetEventId || null,
      gateName,
      guardId: user._id,
      guardName: user.name,
      attendeeName: 'Unknown',
      tierName: 'Unverified',
      method,
      validationResult: 'invalid',
      detail: 'Code not found in ticket ledger.',
      clientScanId: clientScanId || undefined,
    });
    return {
      outcome: 'invalid',
      title: 'INVALID TICKET',
      message: 'This code could not be verified against the ticket ledger. Do not admit the guest.',
      ticket: { code },
    };
  }

  const ticketEventId = existing.eventId?._id?.toString() || existing.eventId?.toString();

  // Case 5: Wrong Event / Unauthorized Gate
  if (
    (targetEventId && ticketEventId !== targetEventId) ||
    (user.role === 'guard' && !allowed.some((a) => a.eventId === ticketEventId))
  ) {
    await CheckIn.create({
      ticketId: existing._id,
      ticketCode: existing.ticketCode,
      eventId: targetEventId || existing.eventId,
      gateName,
      guardId: user._id,
      guardName: user.name,
      attendeeName: existing.holderName,
      tierName: existing.categoryName,
      method,
      validationResult: 'wrong_event',
      detail: `Ticket belongs to "${existing.eventId?.title || 'another event'}".`,
      clientScanId: clientScanId || undefined,
    });
    return {
      outcome: 'wrong_event',
      title: 'WRONG EVENT',
      message: `This pass is for "${existing.eventId?.title || 'another event'}", not this gate.`,
      ticket: {
        code: existing.ticketCode,
        category: existing.categoryName,
        eventTitle: existing.eventId?.title || '',
        holderName: existing.holderName,
      },
    };
  }

  // Case 4: Refunded / Cancelled Ticket
  if (existing.status === 'Refunded' || existing.status === 'Cancelled') {
    await CheckIn.create({
      ticketId: existing._id,
      ticketCode: existing.ticketCode,
      eventId: ticketEventId,
      gateName,
      guardId: user._id,
      guardName: user.name,
      attendeeName: existing.holderName,
      tierName: existing.categoryName,
      method,
      validationResult: 'refunded',
      detail: 'Ticket was refunded/revoked and cannot be admitted.',
      clientScanId: clientScanId || undefined,
    });
    return {
      outcome: 'refunded',
      title: 'REFUNDED TICKET',
      message: 'This ticket was refunded and permanently invalidated. Do not admit the guest.',
      ticket: {
        code: existing.ticketCode,
        category: existing.categoryName,
        eventTitle: existing.eventId?.title || '',
        holderName: existing.holderName,
      },
    };
  }

  // Case 1 vs Case 2: Atomic single-use transition (Valid -> Used)
  // Guarantees two simultaneous scans can NEVER both succeed.
  const checkedInNow = new Date();
  const claimed = await Ticket.findOneAndUpdate(
    { _id: existing._id, status: 'Valid' },
    {
      $set: {
        status: 'Used',
        checkedInAt: checkedInNow,
        checkedInBy: user._id,
        checkedInByName: user.name,
        checkedInGateName: gateName,
      },
    },
    { new: true }
  );

  if (!claimed) {
    // Already used (either earlier or by a racing concurrent scan!)
    const fresh = await Ticket.findById(existing._id).populate('eventId', 'title');
    const detail = `Already scanned at ${formatShortDateTime(fresh?.checkedInAt)} by ${
      fresh?.checkedInByName || 'Gate Staff'
    } (${fresh?.checkedInGateName || 'Gate'}).`;
    await CheckIn.create({
      ticketId: existing._id,
      ticketCode: existing.ticketCode,
      eventId: ticketEventId,
      gateName,
      guardId: user._id,
      guardName: user.name,
      attendeeName: existing.holderName,
      tierName: existing.categoryName,
      method,
      validationResult: 'already_used',
      detail,
      clientScanId: clientScanId || undefined,
    });
    return {
      outcome: 'already_used',
      title: 'ALREADY USED',
      message: detail,
      ticket: {
        code: existing.ticketCode,
        category: existing.categoryName,
        eventTitle: fresh?.eventId?.title || existing.eventId?.title || '',
        holderName: existing.holderName,
        checkedInAt: formatShortDateTime(fresh?.checkedInAt),
        gate: fresh?.checkedInGateName || 'Gate',
        staffName: fresh?.checkedInByName || 'Gate Staff',
      },
    };
  }

  // Successful check-in!
  await Promise.all([
    CheckIn.create({
      ticketId: claimed._id,
      ticketCode: claimed.ticketCode,
      eventId: ticketEventId,
      gateName,
      guardId: user._id,
      guardName: user.name,
      attendeeName: claimed.holderName,
      tierName: claimed.categoryName,
      method,
      validationResult: 'valid',
      detail: `${method} verified & marked used.`,
      clientScanId: clientScanId || undefined,
      scannedAt: checkedInNow,
    }),
    User.updateOne({ _id: user._id }, { $inc: { scansToday: 1 }, $set: { lastSeenAt: checkedInNow } }),
  ]);

  return {
    outcome: 'valid',
    title: 'VALID',
    message: 'Entry approved.',
    ticket: {
      code: claimed.ticketCode,
      category: claimed.categoryName,
      eventTitle: existing.eventId?.title || '',
      holderName: claimed.holderName,
      checkedInAt: formatShortDateTime(checkedInNow),
      gate: gateName,
      staffName: user.name,
    },
  };
}

export const validateTicket = asyncHandler(async (req, res) => {
  const schema = z.object({
    code: z.string().min(1),
    eventId: z.string().optional(),
    gateName: z.string().optional().default('Main Gate'),
    method: z.enum(['QR Scan', 'Manual Code']).optional().default('Manual Code'),
    clientScanId: z.string().optional(),
  });
  const data = schema.parse(req.body);

  const result = await performValidation({
    rawInput: data.code,
    eventId: data.eventId,
    gateName: data.gateName,
    method: data.method,
    user: req.user,
    clientScanId: data.clientScanId,
  });

  res.json({ success: true, ...result });
});

/**
 * Reconciles scans queued while a guard device was offline.
 * Prevents duplicate local submissions via clientScanId and flags conflicts clearly.
 */
export const syncOfflineQueue = asyncHandler(async (req, res) => {
  const schema = z.object({
    scans: z
      .array(
        z.object({
          clientScanId: z.string().min(1),
          code: z.string().min(1),
          eventId: z.string().optional(),
          gateName: z.string().optional().default('Main Gate'),
          method: z.enum(['QR Scan', 'Manual Code']).optional().default('QR Scan'),
        })
      )
      .max(100),
  });
  const { scans } = schema.parse(req.body);

  const results = [];
  for (const item of scans) {
    const alreadySynced = await CheckIn.findOne({ clientScanId: item.clientScanId });
    if (alreadySynced) {
      results.push({
        clientScanId: item.clientScanId,
        code: item.code,
        outcome: alreadySynced.validationResult,
        message: 'Already synced.',
        duplicateSubmission: true,
      });
      continue;
    }

    const r = await performValidation({
      rawInput: item.code,
      eventId: item.eventId,
      gateName: item.gateName,
      method: item.method,
      user: req.user,
      clientScanId: item.clientScanId,
    });
    results.push({
      clientScanId: item.clientScanId,
      code: item.code,
      outcome: r.outcome,
      message: r.message,
      conflict: r.outcome !== 'valid',
    });
  }

  res.json({ success: true, syncedCount: results.length, results });
});
