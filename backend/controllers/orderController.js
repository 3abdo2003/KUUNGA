import { z } from 'zod';
import { env } from '../config/env.js';
import { Event } from '../models/Event.js';
import { TicketType } from '../models/TicketType.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Promotion } from '../models/Promotion.js';
import { Ticket } from '../models/Ticket.js';
import { User } from '../models/User.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { generateOrderRef, normalizeEmail, normalizePhone } from '../utils/crypto.js';
import { reserveInventory } from '../services/inventoryService.js';
import { initiatePayment } from '../services/paymentService.js';
import { sendOrderConfirmationEmail } from '../services/emailService.js';
import { escapeRegex, formatShortDateTime } from '../utils/formatters.js';

const checkoutSchema = z.object({
  eventId: z.string().min(1),
  customerName: z.string().min(2, 'Full name is required.').max(120),
  email: z.string().email('Valid email address is required.'),
  phone: z.string().min(6, 'Valid phone number is required.').max(30),
  paymentMethod: z.enum(['card', 'apple', 'bank']).optional().default('card'),
  promoCode: z.string().optional().default(''),
  idempotencyKey: z.string().optional(),
  items: z
    .array(
      z.object({
        ticketTypeId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'Cart cannot be empty.'),
});

export function serializeOrder(o) {
  return {
    id: o.orderRef,
    _id: o._id.toString(),
    customerName: o.customerName,
    email: o.customerEmail,
    phone: o.customerPhone,
    eventId: o.eventId.toString(),
    eventTitle: o.eventTitle,
    ticketSummary: o.ticketSummary,
    quantity: o.totalQuantity,
    subtotal: o.subtotal,
    discount: o.discount || 0,
    total: o.total,
    promoCode: o.promoCode || null,
    paymentStatus: o.paymentStatus,
    orderStatus: o.orderStatus,
    refundStatus: o.refundStatus === 'None' ? 'None' : o.refundStatus,
    refundedAmount: o.refundedAmount || 0,
    emailStatus: o.emailStatus,
    paymentRef: o.paymentReference,
    date: formatShortDateTime(o.createdAt),
    createdAt: o.createdAt,
  };
}

export async function validatePromoForOrder({ code, eventId, subtotal, customerEmail }) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return { promo: null, discount: 0 };

  const promo = await Promotion.findOne({ code: normalized });
  if (!promo) {
    throw new AppError('Invalid promo code.', 400);
  }
  if (promo.status !== 'Active') {
    throw new AppError('This promo code is no longer active.', 400);
  }
  if (promo.expiresAt && new Date(promo.expiresAt) < new Date()) {
    throw new AppError('This promo code has expired.', 400);
  }
  if (promo.uses >= promo.limit) {
    throw new AppError('This promo code has reached its usage limit.', 400);
  }
  if (
    promo.applicableEventIds &&
    promo.applicableEventIds.length > 0 &&
    !promo.applicableEventIds.some((id) => id.toString() === eventId.toString())
  ) {
    throw new AppError('This promo code is not valid for this event.', 400);
  }

  const emailNorm = normalizeEmail(customerEmail);
  if (emailNorm && promo.perCustomerLimit) {
    const customerUses = (promo.redemptions || []).filter(
      (r) => normalizeEmail(r.customerEmail) === emailNorm
    ).length;
    if (customerUses >= promo.perCustomerLimit) {
      throw new AppError('You have already reached the usage limit for this promo code.', 400);
    }
  }

  let discount =
    promo.discountType === 'percent'
      ? Math.round((subtotal * promo.discountValue) / 100)
      : promo.discountValue;

  if (promo.maxDiscountAmount && discount > promo.maxDiscountAmount) {
    discount = promo.maxDiscountAmount;
  }
  discount = Math.min(discount, subtotal);
  return { promo, discount };
}

export const createCheckout = asyncHandler(async (req, res) => {
  const data = checkoutSchema.parse(req.body);

  // Idempotency check
  if (data.idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey: data.idempotencyKey });
    if (existing) {
      return res.json({
        success: true,
        order: serializeOrder(existing),
        payment: {
          provider: env.paymentProvider,
          transactionReference: existing.paymentReference,
          amount: existing.total,
          isSandbox: env.paymentProvider === 'sandbox',
        },
      });
    }
  }

  const event = await Event.findById(data.eventId);
  if (!event || !['Published'].includes(event.status)) {
    throw new AppError('This event is not currently open for ticket sales.', 400);
  }

  // Re-fetch authoritative prices & limits from DB (never trust frontend prices!)
  const verifiedItems = [];
  let subtotal = 0;
  let totalQuantity = 0;

  for (const reqItem of data.items) {
    const tier = await TicketType.findOne({ _id: reqItem.ticketTypeId, eventId: event._id });
    if (!tier) {
      throw new AppError('Selected ticket category does not exist for this event.', 404);
    }
    if (!['Active', 'Low Stock'].includes(tier.status)) {
      throw new AppError(`"${tier.name}" is currently unavailable.`, 400);
    }
    if (reqItem.quantity > tier.limitPerOrder) {
      throw new AppError(
        `Maximum ${tier.limitPerOrder} tickets allowed per order for "${tier.name}".`,
        400
      );
    }
    const lineTotal = tier.price * reqItem.quantity;
    subtotal += lineTotal;
    totalQuantity += reqItem.quantity;
    verifiedItems.push({
      ticketTypeId: tier._id,
      name: tier.name,
      unitPrice: tier.price,
      quantity: reqItem.quantity,
      lineTotal,
    });
  }

  const { promo, discount } = await validatePromoForOrder({
    code: data.promoCode,
    eventId: event._id,
    subtotal,
    customerEmail: data.email,
  });

  const total = Math.max(0, subtotal - discount);
  const ticketSummary = verifiedItems.map((i) => `${i.quantity} × ${i.name}`).join(', ');

  // Atomically reserve inventory before creating the pending order
  await reserveInventory(verifiedItems);

  const emailNorm = normalizeEmail(data.email);
  const phoneNorm = normalizePhone(data.phone);
  const existingCustomer = await User.findOne({ email: emailNorm });

  const orderRef = generateOrderRef();
  const reservationExpiresAt = new Date(Date.now() + env.reservationTtlMinutes * 60 * 1000);

  const order = await Order.create({
    orderRef,
    customerId: existingCustomer?._id || req.user?._id || null,
    customerName: data.customerName.trim(),
    customerEmail: emailNorm,
    customerPhone: data.phone.trim(),
    customerPhoneNormalized: phoneNorm,
    eventId: event._id,
    eventTitle: event.title,
    items: verifiedItems,
    ticketSummary,
    totalQuantity,
    subtotal,
    promoCode: promo?.code || null,
    promoId: promo?._id || null,
    discount,
    total,
    currency: 'EGP',
    paymentMethod: data.paymentMethod,
    paymentStatus: 'Pending',
    orderStatus: 'Pending',
    reservationExpiresAt,
    idempotencyKey: data.idempotencyKey || undefined,
  });

  const paymentIntent = await initiatePayment({ order, paymentMethod: data.paymentMethod });
  order.paymentReference = paymentIntent.transactionReference;
  await order.save();

  await Payment.create({
    orderId: order._id,
    orderRef: order.orderRef,
    provider: paymentIntent.provider,
    transactionReference: paymentIntent.transactionReference,
    amount: order.total,
    currency: order.currency,
    method: paymentIntent.method,
    status: 'Pending',
  });

  res.status(201).json({
    success: true,
    order: serializeOrder(order),
    payment: paymentIntent,
  });
});

export const listAdminOrders = asyncHandler(async (req, res) => {
  const { search, eventId, paymentStatus, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (eventId && eventId !== 'all') filter.eventId = eventId;
  if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;
  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { orderRef: rx },
      { customerName: rx },
      { customerEmail: rx },
      { customerPhone: rx },
    ];
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(200, Math.max(1, Number(limit)));
  const [orders, totalItems] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders: orders.map(serializeOrder),
    pagination: {
      page: pageNum,
      limit: limitNum,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limitNum)),
    },
  });
});

export const getOrderDetails = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderRef: req.params.orderRef });
  if (!order) throw new AppError('Order not found.', 404);
  const tickets = await Ticket.find({ orderId: order._id });
  const payment = await Payment.findOne({ orderId: order._id }).sort({ createdAt: -1 });
  res.json({
    success: true,
    order: serializeOrder(order),
    tickets,
    payment,
  });
});

export const resendOrderEmail = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ orderRef: req.params.orderRef });
  if (!order) throw new AppError('Order not found.', 404);
  if (order.paymentStatus !== 'Paid') {
    throw new AppError('Confirmation emails can only be sent for paid orders.', 400);
  }
  const [event, tickets] = await Promise.all([
    Event.findById(order.eventId),
    Ticket.find({ orderId: order._id }),
  ]);
  const result = await sendOrderConfirmationEmail({ order, event, tickets });
  order.emailStatus = result?.delivered ? 'Delivered' : 'Failed';
  await order.save();
  res.json({
    success: true,
    message: 'Ticket confirmation email queued/sent.',
    emailStatus: order.emailStatus,
  });
});
