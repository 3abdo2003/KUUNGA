import { Promotion } from '../models/Promotion.js';
import { Event } from '../models/Event.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { validatePromoForOrder } from './orderController.js';

function serializePromo(p) {
  const d = new Date(`${p.expiresDate}T00:00:00`);
  const expires = Number.isNaN(d.getTime())
    ? p.expiresDate
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return {
    id: p._id.toString(),
    code: p.code,
    discountType: p.discountType,
    discountValue: p.discountValue,
    discountLabel:
      p.discountType === 'percent' ? `${p.discountValue}% off` : `EGP ${p.discountValue} off`,
    maxDiscountAmount: p.maxDiscountAmount || null,
    uses: p.uses,
    limit: p.limit,
    perCustomerLimit: p.perCustomerLimit || 2,
    eventScope: p.eventScope || 'All Egypt events',
    expires,
    expiresDate: p.expiresDate,
    status: p.status,
  };
}

export const listPromotions = asyncHandler(async (_req, res) => {
  const promos = await Promotion.find({}).sort({ createdAt: -1 });
  res.json({ success: true, promotions: promos.map(serializePromo) });
});

export const validatePromotionPublic = asyncHandler(async (req, res) => {
  const { code, eventId, subtotal, email } = req.body;
  const { promo, discount } = await validatePromoForOrder({
    code,
    eventId,
    subtotal: Number(subtotal || 0),
    customerEmail: email || '',
  });
  res.json({
    success: true,
    promotion: promo ? serializePromo(promo) : null,
    discount,
  });
});

export const createPromotion = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.code || !b.discountValue || !b.expiresDate) {
    throw new AppError('Code, discount value, and expiry date are required.', 400);
  }
  const applicableEventIds = [];
  if (b.eventScope && b.eventScope !== 'All Egypt events') {
    const evt = await Event.findOne({ title: b.eventScope });
    if (evt) applicableEventIds.push(evt._id);
  }
  const promo = await Promotion.create({
    code: String(b.code).trim().toUpperCase(),
    discountType: b.discountType || 'percent',
    discountValue: Math.max(1, Number(b.discountValue)),
    maxDiscountAmount: b.maxDiscountAmount ? Number(b.maxDiscountAmount) : null,
    limit: Math.max(1, Number(b.limit || 100)),
    perCustomerLimit: Math.max(1, Number(b.perCustomerLimit || 2)),
    eventScope: b.eventScope || 'All Egypt events',
    applicableEventIds,
    expiresDate: b.expiresDate,
    expiresAt: new Date(`${b.expiresDate}T23:59:59Z`),
    status: b.status || 'Active',
  });
  res.status(201).json({ success: true, promotion: serializePromo(promo) });
});

export const updatePromotion = asyncHandler(async (req, res) => {
  const promo = await Promotion.findById(req.params.id);
  if (!promo) throw new AppError('Promotion not found.', 404);
  const b = req.body;

  if (b.code !== undefined) promo.code = String(b.code).trim().toUpperCase();
  if (b.discountType !== undefined) promo.discountType = b.discountType;
  if (b.discountValue !== undefined) promo.discountValue = Math.max(1, Number(b.discountValue));
  if (b.maxDiscountAmount !== undefined) promo.maxDiscountAmount = b.maxDiscountAmount || null;
  if (b.limit !== undefined) promo.limit = Math.max(1, Number(b.limit));
  if (b.perCustomerLimit !== undefined) promo.perCustomerLimit = Math.max(1, Number(b.perCustomerLimit));
  if (b.status !== undefined) promo.status = b.status;
  if (b.expiresDate !== undefined) {
    promo.expiresDate = b.expiresDate;
    promo.expiresAt = new Date(`${b.expiresDate}T23:59:59Z`);
  }
  if (b.eventScope !== undefined) {
    promo.eventScope = b.eventScope;
    if (b.eventScope === 'All Egypt events') {
      promo.applicableEventIds = [];
    } else {
      const evt = await Event.findOne({ title: b.eventScope });
      promo.applicableEventIds = evt ? [evt._id] : [];
    }
  }
  await promo.save();
  res.json({ success: true, promotion: serializePromo(promo) });
});

export const deletePromotion = asyncHandler(async (req, res) => {
  await Promotion.deleteOne({ _id: req.params.id });
  res.json({ success: true, message: 'Promotion deleted.' });
});
