import { z } from 'zod';
import { Refund } from '../models/Refund.js';
import { Ticket } from '../models/Ticket.js';
import { TicketType } from '../models/TicketType.js';
import { Order } from '../models/Order.js';
import { Event } from '../models/Event.js';
import { Payment } from '../models/Payment.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { generateRefundRef, normalizeEmail, normalizePhone } from '../utils/crypto.js';
import { initiateGatewayRefund } from '../services/paymentService.js';
import { sendRefundConfirmationEmail } from '../services/emailService.js';
import { formatShortDateTime } from '../utils/formatters.js';

function serializeRefund(r) {
  return {
    id: r._id.toString(),
    refundRef: r.refundRef,
    orderId: r.orderRef,
    ticketId: r.ticketId.toString(),
    ticketCode: r.ticketCode,
    eventId: r.eventId.toString(),
    eventTitle: r.eventTitle,
    customerName: r.customerName,
    customerEmail: r.customerEmail,
    customerPhone: r.customerPhone,
    reason: r.reason,
    amount: r.amount,
    status: r.status,
    adminNotes: r.adminNotes || '',
    gatewayRefundReference: r.gatewayRefundReference || '',
    date: formatShortDateTime(r.createdAt),
    processedAt: r.processedAt ? formatShortDateTime(r.processedAt) : null,
  };
}

export const requestRefund = asyncHandler(async (req, res) => {
  const schema = z.object({
    ticketCode: z.string().min(4),
    reason: z.string().min(4, 'Please provide a refund reason.').max(500),
    email: z.string().email().optional(),
    phone: z.string().optional(),
  });
  const data = schema.parse(req.body);

  const ticket = await Ticket.findOne({ ticketCode: data.ticketCode.trim().toUpperCase() });
  if (!ticket) throw new AppError('Ticket not found.', 404);

  if (data.email && normalizeEmail(data.email) !== ticket.holderEmail) {
    throw new AppError('Email does not match the ticket holder.', 403);
  }
  if (data.phone && normalizePhone(data.phone) !== ticket.holderPhoneNormalized) {
    throw new AppError('Phone number does not match the ticket holder.', 403);
  }

  if (ticket.status === 'Used') {
    throw new AppError('Used tickets cannot be refunded.', 400);
  }
  if (ticket.status === 'Refunded' || ticket.status === 'Cancelled') {
    throw new AppError('This ticket has already been refunded or cancelled.', 400);
  }

  const existingRefund = await Refund.findOne({ ticketId: ticket._id });
  if (existingRefund) {
    throw new AppError(
      `A refund request (${existingRefund.refundRef}) already exists with status "${existingRefund.status}".`,
      409
    );
  }

  const [event, order] = await Promise.all([
    Event.findById(ticket.eventId),
    Order.findById(ticket.orderId),
  ]);
  if (!event || !order) throw new AppError('Associated event or order not found.', 404);
  if (!event.allowRefunds) {
    throw new AppError('Refunds are not enabled for this event.', 400);
  }

  // Enforce refund deadline policy
  const eventStart = new Date(`${event.isoDate}T${event.time || '20:00'}:00`);
  if (!Number.isNaN(eventStart.getTime())) {
    const hoursUntil = (eventStart.getTime() - Date.now()) / (1000 * 60 * 60);
    if (hoursUntil < (event.refundDeadlineHours ?? 0)) {
      throw new AppError(
        `The refund window for this event closed ${event.refundDeadlineHours} hours before showtime.`,
        400
      );
    }
  }

  const refund = await Refund.create({
    refundRef: generateRefundRef(),
    orderId: order._id,
    orderRef: order.orderRef,
    ticketId: ticket._id,
    ticketCode: ticket.ticketCode,
    eventId: event._id,
    eventTitle: event.title,
    customerId: ticket.customerId,
    customerName: ticket.holderName,
    customerEmail: ticket.holderEmail,
    customerPhone: ticket.holderPhone,
    reason: data.reason.trim(),
    amount: ticket.pricePaid,
    status: 'Requested',
  });

  if (order.refundStatus === 'None') {
    order.refundStatus = 'Requested';
    await order.save();
  }

  res.status(201).json({ success: true, refund: serializeRefund(refund) });
});

export const listAdminRefunds = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  const refunds = await Refund.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, refunds: refunds.map(serializeRefund) });
});

export const updateRefundStatus = asyncHandler(async (req, res) => {
  const schema = z.object({
    status: z.enum(['Under Review', 'Approved', 'Rejected', 'Processing', 'Refunded']),
    adminNotes: z.string().max(500).optional(),
  });
  const data = schema.parse(req.body);

  const refund = await Refund.findById(req.params.id);
  if (!refund) throw new AppError('Refund request not found.', 404);

  if (refund.status === 'Refunded') {
    throw new AppError('This refund has already been completed and cannot be processed again.', 409);
  }

  if (data.adminNotes !== undefined) {
    refund.adminNotes = data.adminNotes;
  }

  if (data.status === 'Refunded') {
    // Race-condition safety: atomically invalidate ticket only if not yet Used or Refunded
    const ticket = await Ticket.findOneAndUpdate(
      { _id: refund.ticketId, status: { $in: ['Valid'] } },
      {
        $set: {
          status: 'Refunded',
          refundedAt: new Date(),
          refundId: refund._id,
        },
      },
      { new: true }
    );

    if (!ticket) {
      throw new AppError(
        'Ticket has already been scanned/used or refunded. Refund cannot be completed.',
        409
      );
    }

    const [order, event, payment] = await Promise.all([
      Order.findById(refund.orderId),
      Event.findById(refund.eventId),
      Payment.findOne({ orderId: refund.orderId }),
    ]);

    const gatewayRes = await initiateGatewayRefund({ payment, refund });
    refund.status = 'Refunded';
    refund.gatewayRefundReference = gatewayRes.gatewayRefundReference;
    refund.processedBy = req.user._id;
    refund.processedAt = new Date();
    await refund.save();

    if (order) {
      order.refundedAmount = (order.refundedAmount || 0) + refund.amount;
      const allTickets = await Ticket.countDocuments({ orderId: order._id });
      const refundedTickets = await Ticket.countDocuments({ orderId: order._id, status: 'Refunded' });
      order.refundStatus = refundedTickets >= allTickets ? 'Refunded' : 'Partially Refunded';
      order.orderStatus = refundedTickets >= allTickets ? 'Refunded' : 'Partially Refunded';
      await order.save();
    }

    // Release inventory ONLY if event policy allows it
    if (event?.releaseInventoryOnRefund) {
      await TicketType.updateOne(
        { _id: ticket.ticketTypeId, soldQuantity: { $gt: 0 } },
        { $inc: { soldQuantity: -1 } }
      );
    }

    if (order && event) {
      await sendRefundConfirmationEmail({ refund, order, event });
    }

    return res.json({
      success: true,
      refund: serializeRefund(refund),
      message: 'Refund processed and ticket permanently revoked.',
    });
  }

  refund.status = data.status;
  refund.processedBy = req.user._id;
  await refund.save();
  return res.json({ success: true, refund: serializeRefund(refund) });
});
