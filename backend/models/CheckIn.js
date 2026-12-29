import mongoose from 'mongoose';

const checkInSchema = new mongoose.Schema(
  {
    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      default: null,
      index: true,
    },
    ticketCode: { type: String, required: true, uppercase: true, index: true },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
      index: true,
    },
    gateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gate',
      default: null,
    },
    gateName: { type: String, default: 'Main Gate' },
    guardId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    guardName: { type: String, default: 'Gate Staff' },
    attendeeName: { type: String, default: 'Unknown' },
    tierName: { type: String, default: 'Unverified' },
    method: {
      type: String,
      enum: ['QR Scan', 'Manual Code'],
      default: 'QR Scan',
    },
    validationResult: {
      type: String,
      enum: ['valid', 'already_used', 'invalid', 'refunded', 'wrong_event', 'offline_queued'],
      required: true,
      index: true,
    },
    detail: { type: String, default: '' },
    clientScanId: { type: String, sparse: true, unique: true },
    scannedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const CheckIn = mongoose.model('CheckIn', checkInSchema);
