import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true, uppercase: true, index: true },
    qrToken: { type: String, required: true, unique: true, index: true },
    qrNonce: { type: String, required: true },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    orderRef: { type: String, required: true, index: true },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    ticketTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TicketType',
      required: true,
    },
    categoryName: { type: String, required: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    holderName: { type: String, required: true, trim: true },
    holderEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    holderPhone: { type: String, required: true, trim: true },
    holderPhoneNormalized: { type: String, required: true, index: true },
    pricePaid: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Valid', 'Used', 'Refunded', 'Cancelled'],
      default: 'Valid',
      index: true,
    },
    checkedInAt: { type: Date, default: null },
    checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    checkedInByName: { type: String, default: '' },
    checkedInGateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gate', default: null },
    checkedInGateName: { type: String, default: '' },
    refundedAt: { type: Date, default: null },
    refundId: { type: mongoose.Schema.Types.ObjectId, ref: 'Refund', default: null },
  },
  { timestamps: true }
);

export const Ticket = mongoose.model('Ticket', ticketSchema);
