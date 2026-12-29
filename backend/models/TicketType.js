import mongoose from 'mongoose';

const ticketTypeSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, default: '' },
    perks: [{ type: String, trim: true }],
    totalQuantity: { type: Number, required: true, min: 1 },
    soldQuantity: { type: Number, default: 0, min: 0 },
    reservedQuantity: { type: Number, default: 0, min: 0 },
    limitPerOrder: { type: Number, default: 6, min: 1 },
    saleStart: { type: Date, default: null },
    saleEnd: { type: Date, default: null },
    windowLabel: { type: String, default: 'On sale now' },
    status: {
      type: String,
      enum: ['Active', 'Low Stock', 'Sold Out', 'Paused'],
      default: 'Active',
      index: true,
    },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ticketTypeSchema.virtual('availableQuantity').get(function () {
  return Math.max(0, this.totalQuantity - this.soldQuantity - this.reservedQuantity);
});

ticketTypeSchema.set('toJSON', { virtuals: true });
ticketTypeSchema.set('toObject', { virtuals: true });

export const TicketType = mongoose.model('TicketType', ticketTypeSchema);
