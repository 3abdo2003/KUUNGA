import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, lowercase: true, trim: true, index: true },
    subject: { type: String, required: true },
    templateType: {
      type: String,
      enum: ['order_confirmation', 'payment_failure', 'refund_confirmation', 'event_update', 'otp'],
      required: true,
      index: true,
    },
    relatedOrderRef: { type: String, default: '' },
    relatedEventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    status: {
      type: String,
      enum: ['Sent', 'Logged (No SMTP)', 'Failed'],
      default: 'Logged (No SMTP)',
    },
    attempts: { type: Number, default: 1 },
    errorMessage: { type: String, default: '' },
    htmlPreview: { type: String, default: '' },
  },
  { timestamps: true }
);

export const EmailLog = mongoose.model('EmailLog', emailLogSchema);
