import dotenv from 'dotenv';
dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/kuunga',
  jwtSecret: process.env.JWT_SECRET || 'kuunga-dev-jwt-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  qrSigningSecret: process.env.QR_SIGNING_SECRET || 'kuunga-dev-qr-secret-change-in-production',
  otpTtlMinutes: Number(process.env.OTP_TTL_MINUTES || 10),
  reservationTtlMinutes: Number(process.env.RESERVATION_TTL_MINUTES || 15),
  paymentProvider: process.env.PAYMENT_PROVIDER || 'sandbox',
  paymentWebhookSecret:
    process.env.PAYMENT_WEBHOOK_SECRET || 'kuunga-sandbox-webhook-secret',
  emailFrom: process.env.EMAIL_FROM || 'KUUNGA Ticketing <tickets@kuunga.live>',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  adminEmail: process.env.ADMIN_EMAIL || 'tarek@kuunga.eg',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@KUUNGA2027!',
  guardEmail: process.env.GUARD_EMAIL || 'ziad@kuunga.eg',
  guardPassword: process.env.GUARD_PASSWORD || 'Guard@KUUNGA2027!',
};
