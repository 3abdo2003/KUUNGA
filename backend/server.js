import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { releaseExpiredReservations } from './services/inventoryService.js';

import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import ticketTypeRoutes from './routes/ticketTypeRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import refundRoutes from './routes/refundRoutes.js';
import scannerRoutes from './routes/scannerRoutes.js';
import checkInRoutes from './routes/checkInRoutes.js';
import staffRoutes from './routes/staffRoutes.js';
import promotionRoutes from './routes/promotionRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Security headers (allow cross-origin images for uploaded posters)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS
const allowedOrigins = [
  env.clientUrl,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
];
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, true);
    },
    credentials: true,
  })
);

// Preserve rawBody for HMAC webhook signature verification
app.use(
  express.json({
    limit: '10mb',
    verify(req, _res, buf) {
      req.rawBody = buf.toString('utf8');
    },
  })
);
app.use(express.urlencoded({ extended: true }));

// Static uploads for event posters
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rate limiting on API routes
app.use('/api', apiLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'kuunga-backend',
    paymentProvider: env.paymentProvider,
    timestamp: new Date().toISOString(),
  });
});

// Mount resource API routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/ticket-types', ticketTypeRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/refunds', refundRoutes);
app.use('/api/scanner', scannerRoutes);
app.use('/api/check-ins', checkInRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/gates', (req, res, next) => {
  req.url = `/gates${req.url === '/' ? '' : req.url}`;
  staffRoutes(req, res, next);
});
app.use('/api/promotions', promotionRoutes);
app.use('/api', analyticsRoutes);

// 404 & centralized error handler
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  await connectDatabase();

  // Periodically sweep expired ticket reservations (every 60s)
  setInterval(() => {
    releaseExpiredReservations().catch((err) => {
      console.error('[RESERVATION-SWEEP]', err.message);
    });
  }, 60 * 1000);

  app.listen(env.port, () => {
    console.log(`[SERVER] KUUNGA API listening on http://localhost:${env.port}`);
    console.log(`[SERVER] Payment provider mode: ${env.paymentProvider}`);
  });
}

startServer().catch((err) => {
  console.error('[SERVER] Fatal startup error:', err);
  process.exit(1);
});
