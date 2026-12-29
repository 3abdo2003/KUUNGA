import mongoose from 'mongoose';

const promotionSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    discountType: {
      type: String,
      enum: ['percent', 'fixed'],
      required: true,
      default: 'percent',
    },
    discountValue: { type: Number, required: true, min: 1 },
    maxDiscountAmount: { type: Number, default: null },
    uses: { type: Number, default: 0, min: 0 },
    limit: { type: Number, required: true, min: 1 },
    perCustomerLimit: { type: Number, default: 2, min: 1 },
    eventScope: { type: String, default: 'All Egypt events' },
    applicableEventIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
    applicableCategories: [{ type: String }],
    startDate: { type: Date, default: null },
    expiresDate: { type: String, required: true }, // YYYY-MM-DD
    expiresAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ['Active', 'Scheduled', 'Expired', 'Inactive'],
      default: 'Active',
      index: true,
    },
    redemptions: [
      {
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
        customerEmail: String,
        discountAmount: Number,
        redeemedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const Promotion = mongoose.model('Promotion', promotionSchema);
