import { z } from 'zod';
import { Ticket } from '../models/Ticket.js';
import { Order } from '../models/Order.js';
import { Event } from '../models/Event.js';
import { Refund } from '../models/Refund.js';
import { OtpVerification } from '../models/OtpVerification.js';
import { env } from '../config/env.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import {
  generateOtpCode,
  hashOtp,
  normalizeEmail,
  normalizePhone,
} from '../utils/crypto.js';
import { sendOtpEmail } from '../services/emailService.js';
import { serializeOrder } from './orderController.js';
import { formatShortDateTime } from '../utils/formatters.js';

export function serializeTicket(ticket, event = null, refund = null) {
  return {
    id: ticket._id.toString(),
    code: ticket.ticketCode,
    orderId: ticket.orderRef,
    eventId: ticket.eventId.toString(),
    eventTitle: event?.title || 'KUUNGA Concert',
    artist: event?.artist || '',
    category: ticket.categoryName,
    dateLabel: event?.date || '',
    timeLabel: event ? `${event.time} ${event.timezone || 'EET'}` : '',
    doorsLabel: event?.doorsTime || '',
    venue: event?.venue || '',
    city: event?.city || '',
    holderName: ticket.holderName,
    holderPhone: ticket.holderPhone,
    holderEmail: ticket.holderEmail,
    theme: event?.theme || 'midnight',
    displayWord: event?.displayWord || 'KUUNGA',
    artistCode: event?.artistCode || 'KNG',
    pricePaid: ticket.pricePaid,
    status: ticket.status,
    gate: ticket.checkedInGateName || undefined,
    checkedInAt: ticket.checkedInAt ? formatShortDateTime(ticket.checkedInAt) : undefined,
    qrPayload: ticket.qrToken,
    entryNote:
      event?.entryRequirements ||
      'Present your single-use digital QR pass or printed ticket code at entrance.',
    refundStatus: refund?.status || null,
    refundRef: refund?.refundRef || null,
  };
}

/**
 * Option B: Retrieve a single ticket by exact unguessable ticket code.
 */
export const lookupByTicketCode = asyncHandler(async (req, res) => {
  const code = String(req.params.code || req.body?.code || '').trim().toUpperCase();
  if (!code) throw new AppError('Ticket code is required.', 400);

  const ticket = await Ticket.findOne({ ticketCode: code });
  if (!ticket) {
    throw new AppError('No ticket found matching that code.', 404);
  }

  const [event, order, refund] = await Promise.all([
    Event.findById(ticket.eventId),
    Order.findById(ticket.orderId),
    Refund.findOne({ ticketId: ticket._id }),
  ]);

  res.json({
    success: true,
    tickets: [serializeTicket(ticket, event, refund)],
    orders: order ? [serializeOrder(order)] : [],
  });
});

/**
 * Option A Step 1: Request OTP to verify ownership of email + phone before exposing tickets.
 */
export const requestTicketOtp = asyncHandler(async (req, res) => {
  const schema = z.object({
    phone: z.string().min(6),
    email: z.string().email(),
  });
  const data = schema.parse(req.body);
  const emailNorm = normalizeEmail(data.email);
  const phoneNorm = normalizePhone(data.phone);

  const hasTickets = await Ticket.exists({
    holderEmail: emailNorm,
    holderPhoneNormalized: phoneNorm,
  });

  if (!hasTickets) {
    throw new AppError('No tickets found matching that phone number and email address.', 404);
  }

  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + env.otpTtlMinutes * 60 * 1000);

  await OtpVerification.create({
    email: emailNorm,
    phoneNormalized: phoneNorm,
    codeHash: hashOtp(code),
    expiresAt,
  });

  await sendOtpEmail({ to: emailNorm, code });

  res.json({
    success: true,
    message: `A 6-digit verification code has been sent to ${emailNorm}.`,
    expiresInMinutes: env.otpTtlMinutes,
    // Expose devOtp only when SMTP is not configured in development
    ...(env.nodeEnv !== 'production' && !env.smtpHost ? { devOtp: code } : {}),
  });
});

/**
 * Option A Step 2: Verify OTP and return customer's tickets & orders.
 */
export const verifyTicketOtp = asyncHandler(async (req, res) => {
  const schema = z.object({
    phone: z.string().min(6),
    email: z.string().email(),
    otp: z.string().length(6),
  });
  const data = schema.parse(req.body);
  const emailNorm = normalizeEmail(data.email);
  const phoneNorm = normalizePhone(data.phone);

  const record = await OtpVerification.findOne({
    email: emailNorm,
    phoneNormalized: phoneNorm,
    verified: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!record) {
    throw new AppError('Verification code expired or not found. Please request a new code.', 400);
  }
  if (record.attempts >= 5) {
    throw new AppError('Too many invalid attempts. Please request a new verification code.', 429);
  }

  record.attempts += 1;
  if (record.codeHash !== hashOtp(data.otp.trim())) {
    await record.save();
    throw new AppError('Invalid verification code.', 401);
  }

  record.verified = true;
  await record.save();

  const [tickets, orders] = await Promise.all([
    Ticket.find({ holderEmail: emailNorm, holderPhoneNormalized: phoneNorm }).sort({ createdAt: -1 }),
    Order.find({ customerEmail: emailNorm, customerPhoneNormalized: phoneNorm }).sort({ createdAt: -1 }),
  ]);

  const eventIds = [...new Set(tickets.map((t) => t.eventId.toString()))];
  const ticketIds = tickets.map((t) => t._id);
  const [events, refunds] = await Promise.all([
    Event.find({ _id: { $in: eventIds } }),
    Refund.find({ ticketId: { $in: ticketIds } }),
  ]);

  const eventMap = new Map(events.map((e) => [e._id.toString(), e]));
  const refundMap = new Map(refunds.map((r) => [r.ticketId.toString(), r]));

  res.json({
    success: true,
    tickets: tickets.map((t) =>
      serializeTicket(t, eventMap.get(t.eventId.toString()), refundMap.get(t._id.toString()))
    ),
    orders: orders.map(serializeOrder),
  });
});
