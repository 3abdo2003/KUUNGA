import { TicketType } from '../models/TicketType.js';
import { Order } from '../models/Order.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Atomically reserves ticket inventory for all items in a checkout request.
 * If any tier lacks enough remaining capacity, rolls back already-reserved items.
 */
export async function reserveInventory(items) {
  const reserved = [];
  try {
    for (const item of items) {
      const updated = await TicketType.findOneAndUpdate(
        {
          _id: item.ticketTypeId,
          status: { $in: ['Active', 'Low Stock'] },
          $expr: {
            $gte: [
              { $subtract: [{ $subtract: ['$totalQuantity', '$soldQuantity'] }, '$reservedQuantity'] },
              item.quantity,
            ],
          },
        },
        { $inc: { reservedQuantity: item.quantity } },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          `Not enough tickets available for "${item.name}". Please reduce the quantity and try again.`,
          409
        );
      }
      reserved.push({ ticketTypeId: updated._id, quantity: item.quantity });
    }
    return reserved;
  } catch (err) {
    // Roll back any reservations succeeded before the failure
    for (const r of reserved) {
      await TicketType.updateOne(
        { _id: r.ticketTypeId, reservedQuantity: { $gte: r.quantity } },
        { $inc: { reservedQuantity: -r.quantity } }
      );
    }
    throw err;
  }
}

/**
 * Moves reserved inventory to sold inventory upon verified payment success.
 */
export async function commitReservedInventory(order) {
  for (const item of order.items) {
    const updated = await TicketType.findOneAndUpdate(
      { _id: item.ticketTypeId },
      {
        $inc: {
          soldQuantity: item.quantity,
          reservedQuantity: -item.quantity,
        },
      },
      { new: true }
    );
    if (updated) {
      if (updated.reservedQuantity < 0) {
        updated.reservedQuantity = 0;
      }
      const remaining = updated.totalQuantity - updated.soldQuantity - updated.reservedQuantity;
      if (remaining <= 0) {
        updated.status = 'Sold Out';
      } else if (remaining <= Math.max(10, Math.ceil(updated.totalQuantity * 0.15))) {
        updated.status = 'Low Stock';
      }
      await updated.save();
    }
  }
}

/**
 * Releases reserved inventory when a payment fails, is cancelled, or reservation expires.
 */
export async function releaseReservedInventory(order) {
  if (!order || order.inventoryReleased) return;
  for (const item of order.items) {
    await TicketType.updateOne(
      { _id: item.ticketTypeId },
      { $inc: { reservedQuantity: -item.quantity } }
    );
    // Clamp to zero defensively
    await TicketType.updateOne(
      { _id: item.ticketTypeId, reservedQuantity: { $lt: 0 } },
      { $set: { reservedQuantity: 0 } }
    );
  }
  order.inventoryReleased = true;
  await order.save();
}

/**
 * Sweeps expired pending orders and frees their held inventory.
 */
export async function releaseExpiredReservations() {
  const now = new Date();
  const expired = await Order.find({
    paymentStatus: 'Pending',
    inventoryReleased: false,
    reservationExpiresAt: { $lt: now },
  }).limit(50);

  for (const order of expired) {
    order.paymentStatus = 'Cancelled';
    order.orderStatus = 'Cancelled';
    await releaseReservedInventory(order);
  }
  return expired.length;
}
