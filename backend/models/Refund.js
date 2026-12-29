import mongoose from 'mongoose';

const refundSchema = new mongoose.Schema(
  {
    refundRef: { type: String, required: true, unique: true, index: true },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    orderRef: { type: String, required: true },
    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
      unique: true, // Prevents duplicate active refund requests for the same ticket
      index: true,
    },
    ticketCode: { type: String, required: true },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    eventTitle: { type: String, required: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    customerPhone: { type: String, required: true },
    reason: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Requested', 'Under Review', 'Approved', 'Rejected', 'Processing', 'Refunded'],
      default: 'Requested',
      index: true,
    },
    adminNotes: { type: String, default: '' },
    gatewayRefundReference: { type: String, default: '' },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    processedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Refund = mongoose.model('Refund', refundSchema);
