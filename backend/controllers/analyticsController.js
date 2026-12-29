import { Event } from '../models/Event.js';
import { Order } from '../models/Order.js';
import { Ticket } from '../models/Ticket.js';
import { Refund } from '../models/Refund.js';
import { TicketType } from '../models/TicketType.js';
import { EmailLog } from '../models/EmailLog.js';
import { NewsletterSubscriber } from '../models/NewsletterSubscriber.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { sendEventUpdateEmail } from '../services/emailService.js';
import { normalizeEmail } from '../utils/crypto.js';
import { formatShortDateTime } from '../utils/formatters.js';

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { eventId } = req.query;
  const orderFilter = { paymentStatus: 'Paid' };
  const refundFilter = { status: 'Refunded' };
  if (eventId && eventId !== 'all') {
    orderFilter.eventId = eventId;
    refundFilter.eventId = eventId;
  }

  const [orders, refunds, tiers, eventsCount, checkedInCount, pendingRefundsCount] =
    await Promise.all([
      Order.find(orderFilter),
      Refund.find(refundFilter),
      TicketType.find(eventId && eventId !== 'all' ? { eventId } : {}),
      Event.countDocuments({}),
      Ticket.countDocuments(
        eventId && eventId !== 'all' ? { eventId, status: 'Used' } : { status: 'Used' }
      ),
      Refund.countDocuments({ status: { $in: ['Requested', 'Under Review'] } }),
    ]);

  const grossRevenue = orders.reduce((s, o) => s + o.total, 0);
  const totalRefunded = refunds.reduce((s, r) => s + r.amount, 0);
  const netRevenue = Math.max(0, grossRevenue - totalRefunded);

  const totalCapacity = tiers.reduce((s, t) => s + t.totalQuantity, 0);
  const totalSold = tiers.reduce((s, t) => s + t.soldQuantity, 0);

  const uniqueCustomers = new Set(orders.map((o) => o.customerEmail));

  // Monthly revenue series from real paid orders (last 6 months)
  const monthBuckets = new Map();
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    monthBuckets.set(key, { label, value: 0 });
  }
  for (const o of orders) {
    const d = new Date(o.paidAt || o.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthBuckets.has(key)) {
      monthBuckets.get(key).value += o.total;
    }
  }

  res.json({
    success: true,
    totals: {
      revenue: netRevenue,
      grossRevenue,
      totalRefunded,
      sold: totalSold,
      capacity: totalCapacity,
      remaining: Math.max(0, totalCapacity - totalSold),
      orders: orders.length,
      customers: uniqueCustomers.size,
      events: eventsCount,
      checkedIn: checkedInCount,
      notArrived: Math.max(0, totalSold - checkedInCount),
      pendingRefunds: pendingRefundsCount,
    },
    revenueSeries: Array.from(monthBuckets.values()),
  });
});

export const listAdminCustomers = asyncHandler(async (req, res) => {
  const { search, tier, sort = 'spend' } = req.query;
  const orders = await Order.find({ paymentStatus: 'Paid' }).sort({ createdAt: -1 });

  const byEmail = new Map();
  for (const o of orders) {
    const key = o.customerEmail;
    if (!byEmail.has(key)) {
      byEmail.set(key, {
        id: `cust-${key}`,
        name: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone,
        ordersCount: 0,
        totalSpend: 0,
        lastPurchase: formatShortDateTime(o.createdAt),
        city: 'Egypt',
        status: 'Active',
      });
    }
    const c = byEmail.get(key);
    c.ordersCount += 1;
    c.totalSpend += o.total;
    c.status = c.totalSpend >= 5000 || c.ordersCount >= 3 ? 'VIP' : 'Active';
  }

  let customers = Array.from(byEmail.values());
  if (tier && tier !== 'all') {
    customers = customers.filter((c) => c.status === tier);
  }
  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    customers = customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }

  if (sort === 'orders') {
    customers.sort((a, b) => b.ordersCount - a.ordersCount);
  } else if (sort === 'name') {
    customers.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    customers.sort((a, b) => b.totalSpend - a.totalSpend);
  }

  res.json({ success: true, customers });
});

export const sendEventAnnouncement = asyncHandler(async (req, res) => {
  const { eventId, title, message } = req.body;
  if (!eventId || !title || !message) {
    throw new AppError('Event, title, and message are required.', 400);
  }
  const event = await Event.findById(eventId);
  if (!event) throw new AppError('Event not found.', 404);

  const tickets = await Ticket.find({ eventId, status: { $in: ['Valid', 'Used'] } });
  const recipients = new Map();
  for (const t of tickets) {
    if (!recipients.has(t.holderEmail)) {
      recipients.set(t.holderEmail, t.holderName);
    }
  }

  let sentCount = 0;
  for (const [to, recipientName] of recipients.entries()) {
    await sendEventUpdateEmail({ to, recipientName, event, title, message });
    sentCount += 1;
  }

  res.json({
    success: true,
    sentCount,
    message: `Event update queued/sent to ${sentCount} ticket holder(s).`,
  });
});

export const listEmailLogs = asyncHandler(async (_req, res) => {
  const logs = await EmailLog.find({}).sort({ createdAt: -1 }).limit(50);
  res.json({
    success: true,
    logs: logs.map((l) => ({
      id: l._id.toString(),
      to: l.to,
      subject: l.subject,
      templateType: l.templateType,
      relatedOrderRef: l.relatedOrderRef,
      status: l.status,
      date: formatShortDateTime(l.createdAt),
    })),
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body?.email || '');
  if (!email || !email.includes('@')) {
    throw new AppError('Please enter a valid email address.', 400);
  }
  await NewsletterSubscriber.findOneAndUpdate(
    { email },
    { $set: { email, status: 'Subscribed' } },
    { upsert: true, new: true }
  );
  res.status(201).json({ success: true, message: 'Subscribed to presale notifications.' });
});
