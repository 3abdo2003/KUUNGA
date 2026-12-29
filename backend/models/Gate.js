import mongoose from 'mongoose';

const gateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    location: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

gateSchema.index({ name: 1, eventId: 1 }, { unique: true });

export const Gate = mongoose.model('Gate', gateSchema);
