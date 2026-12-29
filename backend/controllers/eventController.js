import { Event } from '../models/Event.js';
import { TicketType } from '../models/TicketType.js';
import { Order } from '../models/Order.js';
import { Ticket } from '../models/Ticket.js';
import { Gate } from '../models/Gate.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { hydrateEvents, serializeEvent } from '../services/eventSerializer.js';
import { formatDayLabel, formatEventDate, escapeRegex } from '../utils/formatters.js';

export const listPublicEvents = asyncHandler(async (req, res) => {
  const { search, category, city, availability } = req.query;
  const filter = {
    status: { $in: ['Published', 'Sold Out'] },
  };
  if (category && category !== 'All') {
    filter.category = category;
  }
  if (city && city !== 'All') {
    filter.city = city;
  }
  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ title: rx }, { artist: rx }, { venue: rx }, { city: rx }];
  }

  const events = await Event.find(filter).sort({ featured: -1, isoDate: 1 });
  let hydrated = await hydrateEvents(events);

  if (availability === 'available') {
    hydrated = hydrated.filter((e) => e.status === 'Published' && e.capacity - e.soldCount > 0);
  } else if (availability === 'sold_out') {
    hydrated = hydrated.filter((e) => e.status === 'Sold Out' || e.capacity - e.soldCount === 0);
  }

  const featured = hydrated.find((e) => e.featured) || hydrated[0] || null;

  res.json({
    success: true,
    events: hydrated,
    featuredEventId: featured?.id || null,
  });
});

export const listAdminEvents = asyncHandler(async (_req, res) => {
  const events = await Event.find({}).sort({ featured: -1, createdAt: -1 });
  const hydrated = await hydrateEvents(events);
  const featured = hydrated.find((e) => e.featured) || hydrated[0] || null;
  res.json({
    success: true,
    events: hydrated,
    featuredEventId: featured?.id || null,
  });
});

export const getEventById = asyncHandler(async (req, res) => {
  const evt = await Event.findById(req.params.id);
  if (!evt) throw new AppError('Event not found.', 404);
  const [hydrated] = await hydrateEvents([evt]);
  res.json({ success: true, event: hydrated });
});

export const createEvent = asyncHandler(async (req, res) => {
  const body = req.body;
  if (!body.title || !body.artist || !body.venue || !body.city || !body.isoDate) {
    throw new AppError('Title, artist, venue, city, and event date are required.', 400);
  }

  const setAsFeatured = Boolean(body.featured);
  if (setAsFeatured) {
    await Event.updateMany({ featured: true }, { $set: { featured: false } });
  }

  const evt = await Event.create({
    title: body.title.trim(),
    displayWord: (body.displayWord || body.title.split(' ')[0] || 'LIVE').toUpperCase(),
    artist: body.artist.trim(),
    artistCode: (
      body.artistCode ||
      body.artist.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4) ||
      'KNG'
    ).toUpperCase(),
    lineup: Array.isArray(body.lineup) && body.lineup.length ? body.lineup : [body.artist.trim()],
    category: body.category || 'Electronic',
    isoDate: body.isoDate,
    date: body.date || formatEventDate(body.isoDate),
    dayLabel: body.dayLabel || formatDayLabel(body.isoDate),
    time: body.time || '20:00',
    doorsTime: body.doorsTime || '19:00',
    endTime: body.endTime || '01:00',
    timezone: body.timezone || 'EET',
    venue: body.venue.trim(),
    address: body.address || `${body.city}, Egypt`,
    city: body.city.trim(),
    mapsUrl: body.mapsUrl || '',
    coverImageUrl: body.coverImageUrl || '',
    theme: body.theme || 'midnight',
    status: body.status || 'Draft',
    editionLabel: body.editionLabel || 'KUUNGA',
    ageRestriction: body.ageRestriction || '18+ with valid photo ID',
    description: body.description || '',
    entryRequirements:
      body.entryRequirements ||
      'Present your single-use digital QR pass or printed ticket code at entrance.',
    accessibilityNote: body.accessibilityNote || 'Step-free access available on request.',
    refundPolicy:
      body.refundPolicy || 'Full refunds available up to 7 days prior to doors.',
    refundDeadlineHours: body.refundDeadlineHours ?? 168,
    allowRefunds: body.allowRefunds ?? true,
    releaseInventoryOnRefund: body.releaseInventoryOnRefund ?? false,
    featured: setAsFeatured,
    createdBy: req.user._id,
  });

  // Create ticket types
  const incomingTiers = Array.isArray(body.tiers) && body.tiers.length ? body.tiers : [];
  const createdTiers = [];
  for (let i = 0; i < incomingTiers.length; i += 1) {
    const t = incomingTiers[i];
    createdTiers.push(
      await TicketType.create({
        eventId: evt._id,
        name: String(t.name || 'Regular').trim(),
        price: Math.max(0, Number(t.price || 0)),
        description: t.description || `${t.name} pass for ${evt.title}.`,
        perks: Array.isArray(t.perks) ? t.perks : ['Single-use QR pass'],
        totalQuantity: Math.max(1, Number(t.allocated ?? t.totalQuantity ?? 100)),
        soldQuantity: 0,
        reservedQuantity: 0,
        limitPerOrder: Math.max(1, Number(t.limitPerOrder || 6)),
        status: t.status || 'Active',
        windowLabel: t.windowLabel || 'On sale now',
        sortOrder: i,
      })
    );
  }

  // Create default gate for event
  await Gate.create({
    name: 'Main Gate',
    eventId: evt._id,
    location: evt.venue,
    status: 'Active',
  }).catch(() => {});

  res.status(201).json({
    success: true,
    event: serializeEvent(evt, createdTiers, 0),
  });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const evt = await Event.findById(req.params.id);
  if (!evt) throw new AppError('Event not found.', 404);
  const body = req.body;

  if (body.featured === true) {
    await Event.updateMany({ _id: { $ne: evt._id }, featured: true }, { $set: { featured: false } });
    evt.featured = true;
  } else if (body.featured === false) {
    evt.featured = false;
  }

  const fields = [
    'title',
    'displayWord',
    'artist',
    'artistCode',
    'lineup',
    'category',
    'isoDate',
    'time',
    'doorsTime',
    'endTime',
    'timezone',
    'venue',
    'address',
    'city',
    'mapsUrl',
    'coverImageUrl',
    'theme',
    'status',
    'editionLabel',
    'ageRestriction',
    'description',
    'entryRequirements',
    'accessibilityNote',
    'refundPolicy',
    'refundDeadlineHours',
    'allowRefunds',
    'releaseInventoryOnRefund',
  ];
  for (const key of fields) {
    if (body[key] !== undefined) {
      evt[key] = body[key];
    }
  }
  if (body.isoDate) {
    evt.date = body.date || formatEventDate(body.isoDate);
    evt.dayLabel = body.dayLabel || formatDayLabel(body.isoDate);
  }
  await evt.save();

  // Upsert tiers safely without reducing below sold + reserved
  if (Array.isArray(body.tiers)) {
    for (let i = 0; i < body.tiers.length; i += 1) {
      const t = body.tiers[i];
      if (t.id && /^[a-f0-9]{24}$/i.test(t.id)) {
        const existingTier = await TicketType.findOne({ _id: t.id, eventId: evt._id });
        if (existingTier) {
          const minQty = existingTier.soldQuantity + existingTier.reservedQuantity;
          const requestedQty = Number(t.allocated ?? t.totalQuantity ?? existingTier.totalQuantity);
          if (requestedQty < minQty) {
            throw new AppError(
              `Cannot reduce "${existingTier.name}" capacity below ${minQty} (sold + reserved).`,
              400
            );
          }
          existingTier.name = t.name ?? existingTier.name;
          existingTier.price = t.price !== undefined ? Math.max(0, Number(t.price)) : existingTier.price;
          existingTier.totalQuantity = requestedQty;
          existingTier.description = t.description ?? existingTier.description;
          existingTier.perks = t.perks ?? existingTier.perks;
          existingTier.limitPerOrder = t.limitPerOrder ?? existingTier.limitPerOrder;
          existingTier.status = t.status ?? existingTier.status;
          existingTier.windowLabel = t.windowLabel ?? existingTier.windowLabel;
          existingTier.sortOrder = i;
          await existingTier.save();
          continue;
        }
      }
      await TicketType.create({
        eventId: evt._id,
        name: String(t.name || 'New Category').trim(),
        price: Math.max(0, Number(t.price || 0)),
        description: t.description || '',
        perks: Array.isArray(t.perks) ? t.perks : ['Single-use QR pass'],
        totalQuantity: Math.max(1, Number(t.allocated ?? t.totalQuantity ?? 50)),
        soldQuantity: 0,
        reservedQuantity: 0,
        limitPerOrder: Math.max(1, Number(t.limitPerOrder || 6)),
        status: t.status || 'Active',
        sortOrder: i,
      });
    }
  }

  const [hydrated] = await hydrateEvents([evt]);
  res.json({ success: true, event: hydrated });
});

export const setFeaturedEvent = asyncHandler(async (req, res) => {
  const evt = await Event.findById(req.params.id);
  if (!evt) throw new AppError('Event not found.', 404);
  await Event.updateMany({ featured: true }, { $set: { featured: false } });
  evt.featured = true;
  await evt.save();
  const [hydrated] = await hydrateEvents([evt]);
  res.json({ success: true, featuredEventId: evt._id.toString(), event: hydrated });
});

export const deleteOrArchiveEvent = asyncHandler(async (req, res) => {
  const evt = await Event.findById(req.params.id);
  if (!evt) throw new AppError('Event not found.', 404);
  const hasFinancials =
    (await Order.exists({ eventId: evt._id })) || (await Ticket.exists({ eventId: evt._id }));
  if (hasFinancials) {
    evt.status = 'Archived';
    await evt.save();
    return res.json({
      success: true,
      archived: true,
      message: 'Event has existing orders/tickets so it was safely archived instead of deleted.',
    });
  }
  await TicketType.deleteMany({ eventId: evt._id });
  await Gate.deleteMany({ eventId: evt._id });
  await Event.deleteOne({ _id: evt._id });
  return res.json({ success: true, deleted: true, message: 'Event deleted.' });
});

export const uploadEventPoster = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No image file uploaded.', 400);
  const url = `/uploads/${req.file.filename}`;
  res.status(201).json({ success: true, url });
});
