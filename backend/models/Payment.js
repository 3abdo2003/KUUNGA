import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    orderRef: { type: String, required: true, index: true },
    provider: { type: String, required: true, default: 'sandbox' },
    transactionReference: { type: String, required: true, unique: true, index: true },
    webhookEventId: { type: String, sparse: true, unique: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'EGP' },
    method: { type: String, default: 'card' },
    status: {
      type: String,
      enum: ['Pending', 'Succeeded', 'Failed', 'Cancelled', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    failureReason: { type: String, default: '' },
    gatewayResponse: { type: mongoose.Schema.Types.Mixed, default: {} },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Payment = mongoose.model('Payment', paymentSchema);
