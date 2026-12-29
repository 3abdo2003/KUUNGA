import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    slug: { type: String, unique: true, sparse: true, trim: true },
    title: { type: String, required: true, trim: true },
    displayWord: { type: String, required: true, trim: true, uppercase: true },
    artist: { type: String, required: true, trim: true },
    artistCode: { type: String, trim: true, uppercase: true, default: 'KNG' },
    lineup: [{ type: String, trim: true }],
    category: {
      type: String,
      enum: ['Electronic', 'Live Band', 'Club Night', 'Showcase', 'Festival'],
      default: 'Electronic',
      index: true,
    },
    isoDate: { type: String, required: true, index: true }, // YYYY-MM-DD
    date: { type: String, required: true },
    dayLabel: { type: String, required: true },
    time: { type: String, required: true },
    doorsTime: { type: String, default: '19:00' },
    endTime: { type: String, default: '01:00' },
    timezone: { type: String, default: 'EET' },
    venue: { type: String, required: true, trim: true },
    address: { type: String, trim: true, default: '' },
    city: { type: String, required: true, trim: true, index: true },
    mapsUrl: { type: String, trim: true, default: '' },
    coverImageUrl: { type: String, trim: true, default: '' },
    organizerInfo: { type: String, trim: true, default: 'KUUNGA Egypt' },
    theme: {
      type: String,
      enum: ['vermilion', 'midnight', 'obsidian', 'mist', 'linen', 'aurora'],
      default: 'midnight',
    },
    status: {
      type: String,
      enum: ['Published', 'Sold Out', 'Draft', 'Sales Paused', 'Cancelled', 'Archived', 'Completed'],
      default: 'Draft',
      index: true,
    },
    editionLabel: { type: String, trim: true, default: 'KUUNGA' },
    ageRestriction: { type: String, default: '18+ with valid photo ID' },
    description: { type: String, default: '' },
    entryRequirements: {
      type: String,
      default: 'Present your single-use digital QR pass or printed ticket code at entrance.',
    },
    accessibilityNote: {
      type: String,
      default: 'Step-free access available at main gate.',
    },
    refundPolicy: {
      type: String,
      default: 'Full refunds available up to 7 days prior to doors.',
    },
    refundDeadlineHours: { type: Number, default: 168 }, // 7 days before event
    allowRefunds: { type: Boolean, default: true },
    releaseInventoryOnRefund: { type: Boolean, default: false },
    featured: { type: Boolean, default: false, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

eventSchema.index({ title: 'text', artist: 'text', venue: 'text', city: 'text', description: 'text' });

export const Event = mongoose.model('Event', eventSchema);
