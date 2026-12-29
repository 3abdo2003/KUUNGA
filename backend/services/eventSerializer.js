import { TicketType } from '../models/TicketType.js';
import { Ticket } from '../models/Ticket.js';

export function serializeTier(t) {
  return {
    id: t._id.toString(),
    name: t.name,
    price: t.price,
    description: t.description || '',
    perks: t.perks || [],
    allocated: t.totalQuantity,
    sold: t.soldQuantity,
    reserved: t.reservedQuantity,
    limitPerOrder: t.limitPerOrder || 6,
    windowLabel: t.windowLabel || 'On sale now',
    status: t.status,
    saleStart: t.saleStart,
    saleEnd: t.saleEnd,
  };
}

export function serializeEvent(evt, tiers = [], checkedInCount = 0) {
  const serializedTiers = tiers.map(serializeTier);
  const capacity = serializedTiers.reduce((s, t) => s + t.allocated, 0);
  const soldCount = serializedTiers.reduce((s, t) => s + t.sold, 0);
  const startingPrice =
    serializedTiers.length > 0 ? Math.min(...serializedTiers.map((t) => t.price)) : 0;

  return {
    id: evt._id.toString(),
    title: evt.title,
    displayWord: evt.displayWord,
    artist: evt.artist,
    artistCode: evt.artistCode,
    lineup: evt.lineup || [],
    category: evt.category,
    date: evt.date,
    isoDate: evt.isoDate,
    dayLabel: evt.dayLabel,
    time: evt.time,
    doorsTime: evt.doorsTime,
    endTime: evt.endTime,
    timezone: evt.timezone || 'EET',
    venue: evt.venue,
    address: evt.address || '',
    city: evt.city,
    mapsUrl: evt.mapsUrl || undefined,
    coverImageUrl: evt.coverImageUrl || undefined,
    capacity,
    soldCount,
    checkedInCount,
    startingPrice,
    theme: evt.theme,
    status: evt.status,
    editionLabel: evt.editionLabel || 'KUUNGA',
    ageRestriction: evt.ageRestriction || '18+ with valid photo ID',
    description: evt.description || '',
    entryRequirements: evt.entryRequirements || '',
    accessibilityNote: evt.accessibilityNote || '',
    refundPolicy: evt.refundPolicy || '',
    refundDeadlineHours: evt.refundDeadlineHours ?? 168,
    allowRefunds: evt.allowRefunds ?? true,
    releaseInventoryOnRefund: evt.releaseInventoryOnRefund ?? false,
    featured: Boolean(evt.featured),
    tiers: serializedTiers,
  };
}

export async function hydrateEvents(events) {
  if (!events.length) return [];
  const ids = events.map((e) => e._id);
  const [tiers, checkInAgg] = await Promise.all([
    TicketType.find({ eventId: { $in: ids } }).sort({ sortOrder: 1, price: 1 }),
    Ticket.aggregate([
      { $match: { eventId: { $in: ids }, status: 'Used' } },
      { $group: { _id: '$eventId', count: { $sum: 1 } } },
    ]),
  ]);

  const tiersByEvent = new Map();
  for (const t of tiers) {
    const key = t.eventId.toString();
    if (!tiersByEvent.has(key)) tiersByEvent.set(key, []);
    tiersByEvent.get(key).push(t);
  }

  const checkInByEvent = new Map();
  for (const row of checkInAgg) {
    checkInByEvent.set(row._id.toString(), row.count);
  }

  return events.map((evt) =>
    serializeEvent(
      evt,
      tiersByEvent.get(evt._id.toString()) || [],
      checkInByEvent.get(evt._id.toString()) || 0
    )
  );
}
