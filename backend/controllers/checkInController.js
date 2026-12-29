import { CheckIn } from '../models/CheckIn.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { formatTimeOnly, formatShortDateTime } from '../utils/formatters.js';

export const listCheckIns = asyncHandler(async (req, res) => {
  const { eventId, gate, result, tier, limit = 100 } = req.query;
  const filter = {};
  if (eventId && eventId !== 'all') filter.eventId = eventId;
  if (gate && gate !== 'all') filter.gateName = gate;
  if (tier && tier !== 'all') filter.tierName = tier;
  if (result && result !== 'all') {
    if (result === 'invalid') {
      filter.validationResult = { $in: ['invalid', 'refunded', 'wrong_event'] };
    } else {
      filter.validationResult = result;
    }
  }

  const logs = await CheckIn.find(filter)
    .sort({ scannedAt: -1 })
    .limit(Math.min(500, Number(limit) || 100));

  res.json({
    success: true,
    checkIns: logs.map((s) => ({
      id: s._id.toString(),
      eventId: s.eventId?.toString() || '',
      ticketCode: s.ticketCode,
      attendee: s.attendeeName,
      tier: s.tierName,
      gate: s.gateName,
      staff: s.guardName,
      timestamp: formatTimeOnly(s.scannedAt),
      fullDate: formatShortDateTime(s.scannedAt),
      method: s.method,
      state: s.validationResult === 'refunded' ? 'cancelled' : s.validationResult,
      detail: s.detail,
    })),
  });
});

export const exportCheckInsCsv = asyncHandler(async (req, res) => {
  const { eventId } = req.query;
  const filter = eventId && eventId !== 'all' ? { eventId } : {};
  const logs = await CheckIn.find(filter).sort({ scannedAt: -1 }).limit(2000);

  const header = 'Timestamp,Ticket Code,Attendee,Category,Gate,Staff,Method,Result,Detail\n';
  const rows = logs
    .map((l) =>
      [
        formatShortDateTime(l.scannedAt),
        l.ticketCode,
        l.attendeeName,
        l.tierName,
        l.gateName,
        l.guardName,
        l.method,
        l.validationResult,
        l.detail,
      ]
        .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="kuunga-checkins.csv"');
  res.send(header + rows);
});
