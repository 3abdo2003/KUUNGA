import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    ticketTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TicketType',
      required: true,
    },
    name: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderRef: { type: String, required: true, unique: true, index: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    customerPhone: { type: String, required: true, trim: true },
    customerPhoneNormalized: { type: String, required: true, index: true },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    eventTitle: { type: String, required: true },
    items: { type: [orderItemSchema], required: true },
    ticketSummary: { type: String, required: true },
    totalQuantity: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
    promoCode: { type: String, default: null },
    promoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Promotion', default: null },
    discount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'EGP' },
    paymentMethod: {
      type: String,
      enum: ['card', 'apple', 'bank'],
      default: 'card',
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Failed', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Failed', 'Cancelled', 'Partially Refunded', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    refundStatus: {
      type: String,
      enum: ['None', 'Requested', 'Partially Refunded', 'Refunded'],
      default: 'None',
    },
    refundedAmount: { type: Number, default: 0, min: 0 },
    emailStatus: {
      type: String,
      enum: ['Queued', 'Delivered', 'Bounced', 'Failed'],
      default: 'Queued',
    },
    paymentReference: { type: String, default: '' },
    reservationExpiresAt: { type: Date, default: null, index: true },
    inventoryReleased: { type: Boolean, default: false },
    paidAt: { type: Date, default: null },
    idempotencyKey: { type: String, sparse: true, unique: true },
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);
