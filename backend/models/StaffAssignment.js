import mongoose from 'mongoose';

const staffAssignmentSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    gateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gate',
      default: null,
    },
    gateName: { type: String, default: 'Main Gate' },
  },
  { timestamps: true }
);

staffAssignmentSchema.index({ staffId: 1, eventId: 1, gateName: 1 }, { unique: true });

export const StaffAssignment = mongoose.model('StaffAssignment', staffAssignmentSchema);
