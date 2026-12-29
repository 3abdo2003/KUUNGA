import crypto from 'crypto';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Ticket } from '../models/Ticket.js';
import { Event } from '../models/Event.js';
import { Promotion } from '../models/Promotion.js';
import { generateTicketCode, signQrPayload } from '../utils/crypto.js';
import { commitReservedInventory, releaseReservedInventory } from './inventoryService.js';
import { sendOrderConfirmationEmail, sendPaymentFailureEmail } from './emailService.js';

/**
 * Idempotently fulfills a verified payment webhook result.
 * Duplicate callbacks safely return the already-processed state.
 */
export async function processVerifiedPaymentResult({
  transactionReference,
  orderRef,
  status,
  webhookEventId,
  failureReason = '',
  gatewayResponse = {},
}) {
  const order = await Order.findOne(
    orderRef ? { orderRef } : { paymentReference: transactionReference }
  );
  if (!order) {
    return { found: false, message: 'Order not found.' };
  }

  const payment = await Payment.findOne({ transactionReference: order.paymentReference });

  // Idempotency guard: already finalized
  if (order.paymentStatus === 'Paid' && status === 'succeeded') {
    const existingTickets = await Ticket.find({ orderId: order._id });
    return {
      found: true,
      alreadyProcessed: true,
      order,
      tickets: existingTickets,
    };
  }
  if (
    (order.paymentStatus === 'Failed' || order.paymentStatus === 'Cancelled') &&
    (status === 'failed' || status === 'cancelled')
  ) {
    return { found: true, alreadyProcessed: true, order, tickets: [] };
  }

  const event = await Event.findById(order.eventId);

  if (status === 'succeeded') {
    // Atomic flip from Pending -> Paid prevents concurrent double-issuance
    const lockedOrder = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: { $in: ['Pending', 'Failed'] } },
      {
        $set: {
          paymentStatus: 'Paid',
          orderStatus: 'Confirmed',
          paidAt: new Date(),
        },
      },
      { new: true }
    );

    if (!lockedOrder) {
      const existingTickets = await Ticket.find({ orderId: order._id });
      return { found: true, alreadyProcessed: true, order, tickets: existingTickets };
    }

    if (payment) {
      payment.status = 'Succeeded';
      payment.verifiedAt = new Date();
      if (webhookEventId) payment.webhookEventId = webhookEventId;
      payment.gatewayResponse = gatewayResponse;
      await payment.save();
    }

    await commitReservedInventory(lockedOrder);

    // Record promo redemption atomically
    if (lockedOrder.promoId) {
      await Promotion.updateOne(
        { _id: lockedOrder.promoId },
        {
          $inc: { uses: 1 },
          $push: {
            redemptions: {
              orderId: lockedOrder._id,
              customerEmail: lockedOrder.customerEmail,
              discountAmount: lockedOrder.discount,
              redeemedAt: new Date(),
            },
          },
        }
      );
    }

    // Generate individual single-use tickets with HMAC-signed QR tokens
    const ticketsToCreate = [];
    for (const item of lockedOrder.items) {
      for (let i = 0; i < item.quantity; i += 1) {
        const ticketCode = generateTicketCode();
        const qrNonce = crypto.randomBytes(6).toString('hex').toUpperCase();
        const qrToken = signQrPayload({
          ticketCode,
          eventId: lockedOrder.eventId.toString(),
          nonce: qrNonce,
        });
        ticketsToCreate.push({
          ticketCode,
          qrToken,
          qrNonce,
          orderId: lockedOrder._id,
          orderRef: lockedOrder.orderRef,
          eventId: lockedOrder.eventId,
          ticketTypeId: item.ticketTypeId,
          categoryName: item.name,
          customerId: lockedOrder.customerId,
          holderName: lockedOrder.customerName,
          holderEmail: lockedOrder.customerEmail,
          holderPhone: lockedOrder.customerPhone,
          holderPhoneNormalized: lockedOrder.customerPhoneNormalized,
          pricePaid: item.unitPrice,
          status: 'Valid',
        });
      }
    }

    const createdTickets = await Ticket.insertMany(ticketsToCreate);

    // Non-blocking email delivery (logged for retry if SMTP temporarily fails)
    if (event) {
      const emailRes = await sendOrderConfirmationEmail({
        order: lockedOrder,
        event,
        tickets: createdTickets,
      });
      lockedOrder.emailStatus = emailRes?.delivered ? 'Delivered' : 'Failed';
      await lockedOrder.save();
    }

    return {
      found: true,
      alreadyProcessed: false,
      order: lockedOrder,
      tickets: createdTickets,
    };
  }

  // Failed or cancelled payment -> release reserved inventory
  order.paymentStatus = status === 'cancelled' ? 'Cancelled' : 'Failed';
  order.orderStatus = status === 'cancelled' ? 'Cancelled' : 'Failed';
  await releaseReservedInventory(order);

  if (payment) {
    payment.status = status === 'cancelled' ? 'Cancelled' : 'Failed';
    payment.failureReason = failureReason || 'Authorization declined';
    if (webhookEventId) payment.webhookEventId = webhookEventId;
    payment.gatewayResponse = gatewayResponse;
    await payment.save();
  }

  if (event && status === 'failed') {
    await sendPaymentFailureEmail({
      order,
      event,
      reason: failureReason,
    });
  }

  return { found: true, alreadyProcessed: false, order, tickets: [] };
}
