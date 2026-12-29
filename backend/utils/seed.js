import crypto from 'crypto';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { TicketType } from '../models/TicketType.js';
import { Order } from '../models/Order.js';
import { Ticket } from '../models/Ticket.js';
import { Payment } from '../models/Payment.js';
import { CheckIn } from '../models/CheckIn.js';
import { Gate } from '../models/Gate.js';
import { Promotion } from '../models/Promotion.js';
import { StaffAssignment } from '../models/StaffAssignment.js';
import { normalizeEmail, normalizePhone, signQrPayload } from '../utils/crypto.js';

async function seed() {
  await connectDatabase();

  const existingEvents = await Event.countDocuments();
  if (existingEvents > 0 && !process.argv.includes('--force')) {
    console.log('[SEED] Database already contains events. Use --force to re-seed.');
    await mongoose.disconnect();
    return;
  }

  if (process.argv.includes('--force')) {
    console.log('[SEED] Clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Event.deleteMany({}),
      TicketType.deleteMany({}),
      Order.deleteMany({}),
      Ticket.deleteMany({}),
      Payment.deleteMany({}),
      CheckIn.deleteMany({}),
      Gate.deleteMany({}),
      Promotion.deleteMany({}),
      StaffAssignment.deleteMany({}),
    ]);
  }

  console.log('[SEED] Creating users (Admin & Guards)...');
  const adminHash = await User.hashPassword(env.adminPassword);
  const guardHash = await User.hashPassword(env.guardPassword);

  const admin = await User.create({
    name: 'Tarek Mensah',
    email: normalizeEmail(env.adminEmail),
    phone: '+20 100 100 2200',
    phoneNormalized: normalizePhone('+20 100 100 2200'),
    passwordHash: adminHash,
    role: 'admin',
    assignedGateName: 'Full Access',
    status: 'Active',
    lastSeenAt: new Date(),
  });

  const guardZiad = await User.create({
    name: 'Ziad El-Masry',
    email: normalizeEmail(env.guardEmail),
    phone: '+20 111 452 9081',
    phoneNormalized: normalizePhone('+20 111 452 9081'),
    passwordHash: guardHash,
    role: 'guard',
    assignedGateName: 'North Gate (VIP)',
    scansToday: 2,
    status: 'Active',
    lastSeenAt: new Date(),
  });

  const guardFarida = await User.create({
    name: 'Farida Nabil',
    email: 'farida@kuunga.eg',
    phone: '+20 122 871 3340',
    phoneNormalized: normalizePhone('+20 122 871 3340'),
    passwordHash: guardHash,
    role: 'guard',
    assignedGateName: 'South Gate (Regular)',
    scansToday: 1,
    status: 'On Break',
    lastSeenAt: new Date(),
  });

  const guardAdel = await User.create({
    name: 'Adel Mansour',
    email: 'adel@kuunga.eg',
    phone: '+20 109 603 7712',
    phoneNormalized: normalizePhone('+20 109 603 7712'),
    passwordHash: guardHash,
    role: 'guard',
    assignedGateName: 'Main Doors',
    scansToday: 1,
    status: 'Active',
    lastSeenAt: new Date(),
  });

  console.log('[SEED] Creating events & ticket categories...');
  const eventsData = [
    {
      title: 'SHAKER Live: Cairo Warehouse',
      displayWord: 'SHAKER',
      artist: 'GVBS',
      artistCode: 'GVBS',
      lineup: ['GVBS (Live A/V)', 'Mina K', 'Karim N.', 'Tarek (Warm-up)'],
      category: 'Electronic',
      date: 'Sat, Jan 23, 2027',
      isoDate: '2027-01-23',
      dayLabel: 'JAN 23',
      time: '21:00',
      doorsTime: '19:30',
      endTime: '02:30',
      timezone: 'EET',
      venue: 'Cairo Jazz Club 610',
      address: 'Al-Warraq Industrial Yard, New Cairo, Egypt',
      city: 'New Cairo',
      mapsUrl: 'https://maps.google.com/?q=New+Cairo+Egypt',
      theme: 'vermilion',
      status: 'Published',
      editionLabel: 'KUUNGA 01',
      ageRestriction: '21+ with valid National ID or Passport',
      description:
        'A high-voltage audiovisual concert anchored by GVBS inside New Cairo’s industrial warehouse hall. Custom quadraphonic sound paired with synchronized vermilion stage beams.',
      entryRequirements:
        'Present your single-use digital QR pass or printed ticket code at North or South Gate. Screenshots are accepted if unobstructed.',
      accessibilityNote:
        'Step-free access via North Gate ramp, dedicated viewing platform, and accessible restrooms.',
      refundPolicy:
        'Full refunds available up to 7 days prior to doors. Free ticket name transfers until 2 hours before showtime.',
      featured: true,
      tiers: [
        {
          name: 'Early Bird',
          price: 550,
          description: 'Discounted general floor access. Entry before 21:00 required.',
          perks: ['General floor access', 'Entry before 21:00'],
          totalQuantity: 150,
          soldQuantity: 150,
          limitPerOrder: 4,
          windowLabel: 'Sold out Dec 18',
          status: 'Sold Out',
        },
        {
          name: 'Regular Standing',
          price: 750,
          description: 'Standard standing entry across the main warehouse floor all night.',
          perks: ['Main floor standing', 'Digital QR pass'],
          totalQuantity: 320,
          soldQuantity: 268,
          limitPerOrder: 6,
          windowLabel: 'On sale until Jan 23',
          status: 'Active',
        },
        {
          name: 'VIP Mezzanine',
          price: 1650,
          description: 'Priority express entry, elevated balcony sightlines, and private bar.',
          perks: ['Fast-track VIP lane', 'Balcony viewing deck', 'Dedicated lounge bar'],
          totalQuantity: 95,
          soldQuantity: 74,
          limitPerOrder: 4,
          windowLabel: '21 remaining',
          status: 'Low Stock',
        },
        {
          name: 'Backstage Lounge',
          price: 2900,
          description: 'Artist lounge hospitality, soundcheck invitation, and signed poster.',
          perks: ['All VIP benefits', 'Pre-show soundcheck access', 'Signed A2 tour print'],
          totalQuantity: 35,
          soldQuantity: 20,
          limitPerOrder: 2,
          windowLabel: 'Limited release',
          status: 'Active',
        },
      ],
    },
    {
      title: 'ADUMU: Sound & Motion',
      displayWord: 'ADUMU',
      artist: 'NTK',
      artistCode: 'NTK',
      lineup: ['NTK (Headline)', 'Sora & Drums', 'Omar V'],
      category: 'Showcase',
      date: 'Sat, Feb 06, 2027',
      isoDate: '2027-02-06',
      dayLabel: 'FEB 06',
      time: '20:30',
      doorsTime: '19:00',
      endTime: '01:00',
      timezone: 'EET',
      venue: 'The Marquee — CFC',
      address: 'Cairo Festival City, Fifth Settlement, Cairo, Egypt',
      city: 'Cairo',
      mapsUrl: 'https://maps.google.com/?q=Cairo+Festival+City+Egypt',
      theme: 'midnight',
      status: 'Published',
      editionLabel: 'KUUNGA 02',
      ageRestriction: '18+ with valid photo ID',
      description:
        'NTK’s percussive rhythms meet monolithic midnight-blue lighting and live kinetic projections inside The Marquee auditorium in New Cairo.',
      entryRequirements:
        'Single-use QR code or manual ticket code verified at Main Doors. Doors close for late seating at 21:15.',
      accessibilityNote: 'Elevator access to mezzanine level and dedicated accessible seating.',
      refundPolicy: 'Exchangeable or refundable up to 10 days before the event.',
      tiers: [
        {
          name: 'Floor Standing',
          price: 900,
          description: 'Open auditorium floor directly beneath the projection array.',
          perks: ['Auditorium floor entry', 'Digital QR pass'],
          totalQuantity: 320,
          soldQuantity: 214,
          limitPerOrder: 6,
          windowLabel: 'On sale now',
          status: 'Active',
        },
        {
          name: 'Gallery Terrace',
          price: 1850,
          description: 'Reserved panoramic terrace with welcome drink and priority check-in.',
          perks: ['Reserved terrace seat', 'Express entry lane', 'One complimentary drink'],
          totalQuantity: 100,
          soldQuantity: 72,
          limitPerOrder: 4,
          windowLabel: '28 remaining',
          status: 'Active',
        },
      ],
    },
    {
      title: 'SIDA Episode 19',
      displayWord: 'SIDA',
      artist: 'SIDA Collective',
      artistCode: 'EP.19',
      date: 'Sat, Feb 20, 2027',
      isoDate: '2027-02-20',
      dayLabel: 'FEB 20',
      time: '22:00',
      doorsTime: '20:30',
      endTime: '04:00',
      timezone: 'EET',
      venue: 'Zed Park Pavilion',
      address: 'El Sheikh Zayed City, Giza, Egypt',
      city: 'Sheikh Zayed',
      mapsUrl: 'https://maps.google.com/?q=Zed+Park+Sheikh+Zayed+Egypt',
      theme: 'obsidian',
      status: 'Published',
      editionLabel: 'EPISODE 19',
      lineup: ['SIDA Collective', 'Bela & The Brass', 'Hany S', 'Nadia R'],
      category: 'Club Night',
      ageRestriction: '21+ with valid photo ID',
      description:
        'The nineteenth chapter of KUUNGA’s flagship late-night series. Live vocalists, analog synths, and driving percussion at Zed Park Pavilion.',
      entryRequirements: 'Mobile QR code or ticket code required. No flash photography inside the main hall.',
      accessibilityNote: 'Level entry throughout Pavilion with dedicated rest lounge.',
      refundPolicy: 'Refundable up to 5 days before the event; name transfers free anytime.',
      tiers: [
        {
          name: 'Standard Entry',
          price: 650,
          description: 'Full access to both stages from doors until closing.',
          perks: ['Both stages', 'All-night entry'],
          totalQuantity: 700,
          soldQuantity: 520,
          limitPerOrder: 6,
          windowLabel: 'On sale now',
          status: 'Active',
        },
        {
          name: 'Group Pass (4 Guests)',
          price: 2200,
          description: 'Four individual QR passes bundled at a 15% savings.',
          perks: ['4 separate single-use QRs', 'Save EGP 400 vs standard'],
          totalQuantity: 150,
          soldQuantity: 122,
          limitPerOrder: 3,
          windowLabel: '28 bundles left',
          status: 'Low Stock',
        },
      ],
    },
    {
      title: 'KORA Sunset by the Lagoon',
      displayWord: 'KORA',
      artist: 'Amara & Band',
      artistCode: 'AMR',
      lineup: ['Amara & 6-Piece Band', 'Yussef', 'Salma D'],
      category: 'Live Band',
      date: 'Sun, Mar 07, 2027',
      isoDate: '2027-03-07',
      dayLabel: 'MAR 07',
      time: '17:00',
      doorsTime: '16:00',
      endTime: '22:00',
      timezone: 'EET',
      venue: 'Abu Tig Marina Stage',
      address: 'Abu Tig Marina, El Gouna, Red Sea, Egypt',
      city: 'El Gouna',
      mapsUrl: 'https://maps.google.com/?q=Abu+Tig+Marina+El+Gouna+Egypt',
      theme: 'mist',
      status: 'Published',
      editionLabel: 'SUNSET SET',
      ageRestriction: 'All ages (under 16 with adult)',
      description:
        'Golden-hour live instrumentation overlooking the Red Sea lagoon. Warm acoustic grooves layered over restrained electronic pulse.',
      entryRequirements: 'Outdoor waterfront event. Present QR pass or ticket code at Marina Gate.',
      accessibilityNote: 'Wheelchair-friendly boardwalk with reserved seated rows.',
      refundPolicy: 'Full refund up to 72 hours prior to doors.',
      tiers: [
        {
          name: 'Boardwalk Standing',
          price: 950,
          description: 'Unreserved access across the open-air marina deck.',
          perks: ['Open deck access', 'Lagoon view'],
          totalQuantity: 240,
          soldQuantity: 128,
          limitPerOrder: 6,
          windowLabel: 'On sale now',
          status: 'Active',
        },
        {
          name: 'Lounge Table Seat',
          price: 1950,
          description: 'Guaranteed seated lounge spot with table drink service.',
          perks: ['Reserved seat', 'Table service'],
          totalQuantity: 60,
          soldQuantity: 36,
          limitPerOrder: 4,
          windowLabel: '24 remaining',
          status: 'Active',
        },
      ],
    },
    {
      title: 'PULSE Alexandria: Seafront Night',
      displayWord: 'PULSE',
      artist: 'NTK x GVBS',
      artistCode: 'ALX',
      lineup: ['NTK x GVBS', 'Rami A', 'Lina M'],
      category: 'Festival',
      date: 'Fri, Apr 16, 2027',
      isoDate: '2027-04-16',
      dayLabel: 'APR 16',
      time: '20:00',
      doorsTime: '18:30',
      endTime: '02:00',
      timezone: 'EET',
      venue: 'Bibliotheca Plaza Stage',
      address: 'Al Corniche, Al Azaritah, Alexandria, Egypt',
      city: 'Alexandria',
      mapsUrl: 'https://maps.google.com/?q=Bibliotheca+Alexandrina+Egypt',
      theme: 'aurora',
      status: 'Sold Out',
      editionLabel: 'LIMITED',
      ageRestriction: '18+ with valid photo ID',
      description:
        'A special Mediterranean night pairing KUUNGA’s two flagship acts back-to-back along Alexandria’s seafront plaza.',
      entryRequirements: 'Valid single-use QR pass exchanged for entry wristband at Corniche Gate.',
      accessibilityNote: 'Full step-free access along plaza concourse.',
      refundPolicy: 'Sold out. Transfers permitted up to 24 hours prior to event.',
      tiers: [
        {
          name: 'Seafront Entry',
          price: 1200,
          description: 'Full access to the open-air Alexandria waterfront stage.',
          perks: ['Waterfront standing', 'Digital QR pass'],
          totalQuantity: 500,
          soldQuantity: 500,
          limitPerOrder: 4,
          windowLabel: 'Sold out',
          status: 'Sold Out',
        },
      ],
    },
  ];

  const createdEvents = [];
  const tierMap = new Map();

  for (const data of eventsData) {
    const { tiers, ...eventFields } = data;
    const evt = await Event.create({ ...eventFields, createdBy: admin._id });
    createdEvents.push(evt);
    for (let i = 0; i < tiers.length; i += 1) {
      const t = await TicketType.create({ ...tiers[i], eventId: evt._id, sortOrder: i });
      tierMap.set(`${evt.displayWord}:${t.name}`, t);
    }
    await Gate.create({ name: 'North Gate (VIP)', eventId: evt._id, location: evt.venue });
    await Gate.create({ name: 'South Gate (Regular)', eventId: evt._id, location: evt.venue });
  }

  const [shaker, adumu, sida, kora] = createdEvents;

  // Assign guards
  guardZiad.assignedEventId = shaker._id;
  await guardZiad.save();
  await StaffAssignment.create({
    staffId: guardZiad._id,
    eventId: shaker._id,
    gateName: 'North Gate (VIP)',
  });

  guardFarida.assignedEventId = shaker._id;
  await guardFarida.save();
  await StaffAssignment.create({
    staffId: guardFarida._id,
    eventId: shaker._id,
    gateName: 'South Gate (Regular)',
  });

  guardAdel.assignedEventId = adumu._id;
  await guardAdel.save();
  await StaffAssignment.create({
    staffId: guardAdel._id,
    eventId: adumu._id,
    gateName: 'Main Doors',
  });

  console.log('[SEED] Creating promotions...');
  await Promotion.insertMany([
    {
      code: 'KUUNGA10',
      discountType: 'percent',
      discountValue: 10,
      limit: 200,
      uses: 84,
      eventScope: 'All Egypt events',
      expiresDate: '2027-02-28',
      expiresAt: new Date('2027-02-28T23:59:59Z'),
      status: 'Active',
    },
    {
      code: 'CAIROVIP',
      discountType: 'fixed',
      discountValue: 250,
      limit: 50,
      uses: 29,
      eventScope: shaker.title,
      applicableEventIds: [shaker._id],
      expiresDate: '2027-01-20',
      expiresAt: new Date('2027-01-20T23:59:59Z'),
      status: 'Active',
    },
    {
      code: 'EARLY2026',
      discountType: 'percent',
      discountValue: 20,
      limit: 150,
      uses: 150,
      eventScope: sida.title,
      applicableEventIds: [sida._id],
      expiresDate: '2026-11-10',
      expiresAt: new Date('2026-11-10T23:59:59Z'),
      status: 'Expired',
    },
  ]);

  console.log('[SEED] Creating sample orders, tickets & check-ins...');
  const shakerVip = tierMap.get('SHAKER:VIP Mezzanine');
  const shakerGa = tierMap.get('SHAKER:Regular Standing');
  const adumuGa = tierMap.get('ADUMU:Floor Standing');
  const koraTable = tierMap.get('KORA:Lounge Table Seat');

  const seedOrders = [
    {
      orderRef: 'ORD-849210',
      name: 'Mariam Hassan',
      email: 'mariam.hassan@email.com',
      phone: '+20 100 412 8891',
      event: shaker,
      tier: shakerVip,
      qty: 2,
      paymentRef: 'txn_seed_849210',
      codes: ['KNG-7F3A-9D2B', 'KNG-8M4C-3P9K'],
      monthsAgo: 0,
    },
    {
      orderRef: 'ORD-849198',
      name: 'Youssef El-Sayed',
      email: 'youssef.s@email.com',
      phone: '+20 122 504 3319',
      event: shaker,
      tier: shakerGa,
      qty: 2,
      paymentRef: 'txn_seed_849198',
      codes: ['KNG-9B2L-4P7M', 'KNG-1W9Z-6H4R'],
      monthsAgo: 0,
    },
    {
      orderRef: 'ORD-848802',
      name: 'Mariam Hassan',
      email: 'mariam.hassan@email.com',
      phone: '+20 100 412 8891',
      event: adumu,
      tier: adumuGa,
      qty: 1,
      paymentRef: 'txn_seed_848802',
      codes: ['KNG-4K8P-2M6Q'],
      monthsAgo: 1,
    },
    {
      orderRef: 'ORD-849088',
      name: 'Salma Farid',
      email: 'salma.f@email.com',
      phone: '+20 100 981 2045',
      event: kora,
      tier: koraTable,
      qty: 2,
      paymentRef: 'txn_seed_849088',
      codes: ['KNG-5T7N-8R2V', 'KNG-3J6D-9X1W'],
      monthsAgo: 2,
    },
  ];

  for (const so of seedOrders) {
    const subtotal = so.tier.price * so.qty;
    const paidAt = new Date();
    paidAt.setMonth(paidAt.getMonth() - so.monthsAgo);

    const order = await Order.create({
      orderRef: so.orderRef,
      customerName: so.name,
      customerEmail: so.email,
      customerPhone: so.phone,
      customerPhoneNormalized: normalizePhone(so.phone),
      eventId: so.event._id,
      eventTitle: so.event.title,
      items: [
        {
          ticketTypeId: so.tier._id,
          name: so.tier.name,
          unitPrice: so.tier.price,
          quantity: so.qty,
          lineTotal: subtotal,
        },
      ],
      ticketSummary: `${so.qty} × ${so.tier.name}`,
      totalQuantity: so.qty,
      subtotal,
      discount: 0,
      total: subtotal,
      paymentStatus: 'Paid',
      orderStatus: 'Confirmed',
      emailStatus: 'Delivered',
      paymentReference: so.paymentRef,
      paidAt,
      createdAt: paidAt,
    });

    await Payment.create({
      orderId: order._id,
      orderRef: order.orderRef,
      provider: 'sandbox',
      transactionReference: so.paymentRef,
      amount: subtotal,
      status: 'Succeeded',
      verifiedAt: paidAt,
    });

    for (const code of so.codes) {
      const nonce = crypto.randomBytes(6).toString('hex').toUpperCase();
      const isUsedSeed = code === 'KNG-1W9Z-6H4R';
      const ticket = await Ticket.create({
        ticketCode: code,
        qrNonce: nonce,
        qrToken: signQrPayload({
          ticketCode: code,
          eventId: so.event._id.toString(),
          nonce,
        }),
        orderId: order._id,
        orderRef: order.orderRef,
        eventId: so.event._id,
        ticketTypeId: so.tier._id,
        categoryName: so.tier.name,
        holderName: so.name,
        holderEmail: so.email,
        holderPhone: so.phone,
        holderPhoneNormalized: normalizePhone(so.phone),
        pricePaid: so.tier.price,
        status: isUsedSeed ? 'Used' : 'Valid',
        checkedInAt: isUsedSeed ? new Date() : null,
        checkedInBy: isUsedSeed ? guardZiad._id : null,
        checkedInByName: isUsedSeed ? guardZiad.name : '',
        checkedInGateName: isUsedSeed ? 'North Gate (VIP)' : '',
      });

      if (isUsedSeed) {
        await CheckIn.create({
          ticketId: ticket._id,
          ticketCode: ticket.ticketCode,
          eventId: so.event._id,
          gateName: 'North Gate (VIP)',
          guardId: guardZiad._id,
          guardName: guardZiad.name,
          attendeeName: ticket.holderName,
          tierName: ticket.categoryName,
          method: 'QR Scan',
          validationResult: 'valid',
          detail: 'Single-use pass verified & marked used.',
        });
      }
    }
  }

  console.log('[SEED] Done!');
  console.log(`[SEED] Admin login: ${env.adminEmail} / ${env.adminPassword}`);
  console.log(`[SEED] Guard login: ${env.guardEmail} / ${env.guardPassword}`);
  console.log('[SEED] Sample Valid Ticket Code: KNG-7F3A-9D2B (SHAKER)');
  console.log('[SEED] Sample Used Ticket Code:  KNG-1W9Z-6H4R (SHAKER)');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[SEED] Failed:', err);
  process.exit(1);
});
