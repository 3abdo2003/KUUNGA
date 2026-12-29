export type PosterTheme = 'vermilion' | 'midnight' | 'obsidian' | 'mist' | 'linen' | 'aurora';

export type EventCategory = 'All' | 'Electronic' | 'Live Band' | 'Club Night' | 'Showcase' | 'Festival';

export type EventStatus = 'Published' | 'Sold Out' | 'Draft' | 'Sales Paused' | 'Completed';

export type TierStatus = 'Active' | 'Low Stock' | 'Sold Out' | 'Paused';

export interface TicketTier {
  id: string;
  name: string;
  price: number;
  description: string;
  perks: string[];
  allocated: number;
  sold: number;
  reserved: number;
  limitPerOrder: number;
  windowLabel: string;
  status: TierStatus;
}

export interface ConcertEvent {
  id: string;
  title: string;
  displayWord: string;
  artist: string;
  artistCode: string;
  lineup: string[];
  category: Exclude<EventCategory, 'All'>;
  date: string;
  isoDate?: string;
  dayLabel: string;
  time: string;
  doorsTime: string;
  endTime: string;
  timezone: string;
  venue: string;
  address: string;
  city: string;
  mapsUrl?: string;
  coverImageUrl?: string;
  capacity: number;
  soldCount: number;
  checkedInCount: number;
  startingPrice: number;
  theme: PosterTheme;
  status: EventStatus;
  editionLabel: string;
  ageRestriction: string;
  description: string;
  entryRequirements: string;
  accessibilityNote: string;
  refundPolicy: string;
  featured?: boolean;
  tiers: TicketTier[];
}

export interface CartSelection {
  eventId: string;
  items: {
    tierId: string;
    name: string;
    price: number;
    quantity: number;
  }[];
}

export interface MockOrder {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  eventId: string;
  eventTitle: string;
  ticketSummary: string;
  quantity: number;
  subtotal: number;
  discount?: number;
  total: number;
  paymentStatus: 'Paid' | 'Pending' | 'Failed';
  refundStatus: 'None' | 'Refunded';
  emailStatus: 'Delivered' | 'Bounced' | 'Queued';
  paymentRef: string;
  date: string;
}

export interface MockCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpend: number;
  lastPurchase: string;
  city?: string;
  status: 'Active' | 'VIP';
}

export interface MockDigitalTicket {
  id: string;
  code: string;
  orderId: string;
  eventTitle: string;
  artist: string;
  category: string;
  dateLabel: string;
  timeLabel: string;
  doorsLabel: string;
  venue: string;
  city: string;
  holderName: string;
  holderPhone: string;
  holderEmail: string;
  theme: PosterTheme;
  displayWord: string;
  artistCode: string;
  status: 'Valid' | 'Used' | 'Cancelled';
  gate?: string;
  checkedInAt?: string;
  qrPayload: string;
  entryNote: string;
}

export type StaffRole = 'Owner' | 'Door Scanner';

export interface MockStaffMember {
  id: string;
  name: string;
  role: StaffRole;
  email: string;
  phone?: string;
  assignedEvent: string;
  assignedGate: string;
  scansToday: number;
  status: 'Active' | 'On Break' | 'Inactive';
  lastSeen: string;
}

export interface MockPromoCode {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  discountLabel: string;
  uses: number;
  limit: number;
  eventScope: string;
  expires: string;
  expiresDate: string;
  status: 'Active' | 'Expired' | 'Scheduled';
}

export interface MockScanRecord {
  id: string;
  eventId: string;
  ticketCode: string;
  attendee: string;
  tier: string;
  gate: string;
  staff: string;
  timestamp: string;
  method: 'QR Scan' | 'Manual Code';
  state: 'valid' | 'invalid' | 'already_used' | 'cancelled' | 'offline';
  detail: string;
}

export type AppExperience = 'customer' | 'scanner' | 'admin';

export type CustomerScreen =
  | 'home'
  | 'discover'
  | 'event-detail'
  | 'checkout'
  | 'tickets'
  | 'emails';

export type AdminSection =
  | 'overview'
  | 'events'
  | 'tickets'
  | 'orders'
  | 'customers'
  | 'checkins'
  | 'staff'
  | 'promotions';
