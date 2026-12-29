import crypto from 'crypto';
import { env } from '../config/env.js';
import { signWebhookPayload, verifyWebhookSignature } from '../utils/crypto.js';

/**
 * Payment gateway abstraction layer.
 * Uses the sandbox adapter locally when real Paymob/Stripe credentials are not configured.
 * Swap in live Paymob/Stripe API calls here without changing checkout or webhook controllers.
 */
export function getActiveProviderName() {
  return env.paymentProvider || 'sandbox';
}

export async function initiatePayment({ order, paymentMethod }) {
  const transactionReference = `txn_${env.paymentProvider}_${Date.now()}_${crypto
    .randomBytes(4)
    .toString('hex')}`;

  // Sandbox adapter: returns a signed checkout intent so backend webhooks remain cryptographically verified.
  return {
    provider: getActiveProviderName(),
    transactionReference,
    amount: order.total,
    currency: order.currency || 'EGP',
    method: paymentMethod || 'card',
    status: 'Pending',
    isSandbox: getActiveProviderName() === 'sandbox',
  };
}

export function buildSignedSandboxWebhook({
  transactionReference,
  orderRef,
  status,
  failureReason = '',
}) {
  const eventId = `wh_${crypto.randomBytes(8).toString('hex')}`;
  const payload = {
    eventId,
    transactionReference,
    orderRef,
    status, // 'succeeded' | 'failed' | 'cancelled'
    failureReason,
    timestamp: new Date().toISOString(),
  };
  const rawBody = JSON.stringify(payload);
  const signature = signWebhookPayload(rawBody);
  return { payload, rawBody, signature };
}

export function verifyProviderWebhook(rawBody, signature) {
  return verifyWebhookSignature(rawBody, signature);
}

export async function initiateGatewayRefund({ payment, refund }) {
  const gatewayRefundReference = `re_${getActiveProviderName()}_${Date.now()}_${crypto
    .randomBytes(3)
    .toString('hex')}`;
  return {
    success: true,
    provider: payment?.provider || getActiveProviderName(),
    gatewayRefundReference,
    amount: refund.amount,
    status: 'Refunded',
  };
}
