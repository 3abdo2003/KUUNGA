import crypto from 'crypto';
import { env } from '../config/env.js';

export function normalizePhone(phone = '') {
  return String(phone).replace(/\D/g, '');
}

export function normalizeEmail(email = '') {
  return String(email).trim().toLowerCase();
}

/**
 * Generates an unguessable human-readable ticket code: KNG-XXXX-XXXX
 */
export function generateTicketCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomChunk = (len) => {
    const bytes = crypto.randomBytes(len);
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += chars[bytes[i] % chars.length];
    }
    return out;
  };
  return `KNG-${randomChunk(4)}-${randomChunk(4)}`;
}

/**
 * Generates a unique order reference: ORD-XXXXXX
 */
export function generateOrderRef() {
  const num = crypto.randomInt(100000, 999999);
  return `ORD-${num}`;
}

/**
 * Generates a unique refund reference: REF-XXXXXX
 */
export function generateRefundRef() {
  const num = crypto.randomInt(100000, 999999);
  return `REF-${num}`;
}

/**
 * Signs a QR payload using HMAC-SHA256 so forged QR codes cannot pass verification.
 */
export function signQrPayload({ ticketCode, eventId, nonce }) {
  const data = `KNG-V1.${ticketCode}.${eventId}.${nonce}`;
  const sig = crypto
    .createHmac('sha256', env.qrSigningSecret)
    .update(data)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  return `${data}.${sig}`;
}

/**
 * Verifies HMAC signature of a scanned QR payload.
 * Returns { isSignedQr: boolean, valid: boolean, ticketCode: string }
 */
export function parseAndVerifyQr(raw = '') {
  const trimmed = String(raw).trim();
  if (!trimmed.startsWith('KNG-V1.')) {
    // Plain manual ticket code
    return { isSignedQr: false, valid: true, ticketCode: trimmed.toUpperCase() };
  }
  const parts = trimmed.split('.');
  if (parts.length !== 5) {
    return { isSignedQr: true, valid: false, ticketCode: '' };
  }
  const [, ticketCode, eventId, nonce, providedSig] = parts;
  const expected = crypto
    .createHmac('sha256', env.qrSigningSecret)
    .update(`KNG-V1.${ticketCode}.${eventId}.${nonce}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  return {
    isSignedQr: true,
    valid,
    ticketCode: ticketCode.toUpperCase(),
    eventId,
  };
}

/**
 * Generates HMAC-SHA256 webhook signature for sandbox/provider verification.
 */
export function signWebhookPayload(payloadString, secret = env.paymentWebhookSecret) {
  return crypto.createHmac('sha256', secret).update(payloadString).digest('hex');
}

export function verifyWebhookSignature(payloadString, signature, secret = env.paymentWebhookSecret) {
  if (!signature) return false;
  const expected = signWebhookPayload(payloadString, secret);
  const a = Buffer.from(String(signature), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 999999));
}

export function hashOtp(code) {
  return crypto.createHash('sha256').update(`${code}:${env.jwtSecret}`).digest('hex');
}
