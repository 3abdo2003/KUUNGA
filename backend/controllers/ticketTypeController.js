import { TicketType } from '../models/TicketType.js';
import { Event } from '../models/Event.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { serializeTier } from '../services/eventSerializer.js';

export const createTicketType = asyncHandler(async (req, res) => {
  const { eventId, name, price, allocated, totalQuantity, description, perks, limitPerOrder, status, saleStart, saleEnd, windowLabel } = req.body;
  const evt = await Event.findById(eventId);
  if (!evt) throw new AppError('Event not found.', 404);

  const tier = await TicketType.create({
    eventId: evt._id,
    name: String(name || 'New Category').trim(),
    price: Math.max(0, Number(price ?? 1000)),
    totalQuantity: Math.max(1, Number(allocated ?? totalQuantity ?? 50)),
    description: description || `Standard access pass for ${evt.title}.`,
    perks: Array.isArray(perks) ? perks : ['Single-use QR pass'],
    limitPerOrder: Math.max(1, Number(limitPerOrder || 6)),
    status: status || 'Active',
    saleStart: saleStart || null,
    saleEnd: saleEnd || null,
    windowLabel: windowLabel || 'On sale now',
  });

  res.status(201).json({ success: true, ticketType: serializeTier(tier) });
});

export const updateTicketType = asyncHandler(async (req, res) => {
  const tier = await TicketType.findById(req.params.id);
  if (!tier) throw new AppError('Ticket category not found.', 404);

  const body = req.body;
  if (body.allocated !== undefined || body.totalQuantity !== undefined) {
    const newQty = Number(body.allocated ?? body.totalQuantity);
    const minQty = tier.soldQuantity + tier.reservedQuantity;
    if (newQty < minQty) {
      throw new AppError(
        `Cannot reduce quantity below ${minQty} (sold: ${tier.soldQuantity}, reserved: ${tier.reservedQuantity}).`,
        400
      );
    }
    tier.totalQuantity = newQty;
  }
  if (body.name !== undefined) tier.name = String(body.name).trim();
  if (body.price !== undefined) tier.price = Math.max(0, Number(body.price));
  if (body.description !== undefined) tier.description = body.description;
  if (body.perks !== undefined) tier.perks = body.perks;
  if (body.limitPerOrder !== undefined) tier.limitPerOrder = Math.max(1, Number(body.limitPerOrder));
  if (body.status !== undefined) tier.status = body.status;
  if (body.saleStart !== undefined) tier.saleStart = body.saleStart || null;
  if (body.saleEnd !== undefined) tier.saleEnd = body.saleEnd || null;
  if (body.windowLabel !== undefined) tier.windowLabel = body.windowLabel;

  await tier.save();
  res.json({ success: true, ticketType: serializeTier(tier) });
});
