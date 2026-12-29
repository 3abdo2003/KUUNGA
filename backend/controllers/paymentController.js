import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { env } from '../config/env.js';
import { buildSignedSandboxWebhook, verifyProviderWebhook } from '../services/paymentService.js';
import { processVerifiedPaymentResult } from '../services/orderFulfillmentService.js';
import { serializeOrder } from './orderController.js';
import { serializeTicket } from './ticketController.js';
import { Event } from '../models/Event.js';

/**
 * Cryptographically verified payment webhook endpoint.
 * Rejects unsigned or tampered callbacks.
 */
export const handlePaymentWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-webhook-signature'];
  const rawBody = req.rawBody || JSON.stringify(req.body);

  if (!verifyProviderWebhook(rawBody, signature)) {
    throw new AppError('Invalid webhook signature.', 401);
  }

  const { eventId, transactionReference, orderRef, status, failureReason } = req.body || {};
  if (!status || (!transactionReference && !orderRef)) {
    throw new AppError('Malformed webhook payload.', 400);
  }

  const result = await processVerifiedPaymentResult({
    transactionReference,
    orderRef,
    status,
    webhookEventId: eventId,
    failureReason,
    gatewayResponse: req.body,
  });

  if (!result.found) {
    throw new AppError('Order not found for webhook.', 404);
  }

  res.json({
    success: true,
    alreadyProcessed: result.alreadyProcessed,
    order: serializeOrder(result.order),
  });
});

/**
 * Development / Sandbox payment confirmation adapter.
 * Generates an HMAC-signed webhook payload on the server and processes it through the exact same
 * verified webhook handler. Disabled when PAYMENT_PROVIDER !== 'sandbox'.
 */
export const simulateSandboxPayment = asyncHandler(async (req, res) => {
  if (env.paymentProvider !== 'sandbox') {
    throw new AppError('Sandbox payment adapter is disabled in live mode.', 403);
  }
  const { orderRef, transactionReference, outcome = 'succeeded', failureReason = '' } = req.body;
  if (!orderRef && !transactionReference) {
    throw new AppError('orderRef or transactionReference is required.', 400);
  }
  if (!['succeeded', 'failed', 'cancelled'].includes(outcome)) {
    throw new AppError('Invalid outcome. Expected succeeded, failed, or cancelled.', 400);
  }

  const signed = buildSignedSandboxWebhook({
    transactionReference,
    orderRef,
    status: outcome,
    failureReason,
  });

  if (!verifyProviderWebhook(signed.rawBody, signed.signature)) {
    throw new AppError('Signature verification failed.', 500);
  }

  const result = await processVerifiedPaymentResult({
    transactionReference: signed.payload.transactionReference,
    orderRef: signed.payload.orderRef,
    status: signed.payload.status,
    webhookEventId: signed.payload.eventId,
    failureReason: signed.payload.failureReason,
    gatewayResponse: { ...signed.payload, sandbox: true },
  });

  if (!result.found) {
    throw new AppError('Order not found.', 404);
  }

  const event = await Event.findById(result.order.eventId);

  res.json({
    success: true,
    alreadyProcessed: result.alreadyProcessed,
    order: serializeOrder(result.order),
    tickets: (result.tickets || []).map((t) => serializeTicket(t, event)),
    message:
      outcome === 'succeeded'
        ? 'Payment verified via signed webhook and tickets issued.'
        : outcome === 'cancelled'
          ? 'Payment cancelled and inventory released.'
          : 'Payment marked failed and inventory released.',
  });
});
