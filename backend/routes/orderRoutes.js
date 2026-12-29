import { Router } from 'express';
import {
  createCheckout,
  getOrderDetails,
  listAdminOrders,
  resendOrderEmail,
} from '../controllers/orderController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.post('/checkout', optionalAuth, createCheckout);
router.get('/admin/all', requireAuth, requireRole('admin'), listAdminOrders);
router.get('/:orderRef', requireAuth, requireRole('admin'), getOrderDetails);
router.post('/:orderRef/resend-email', requireAuth, requireRole('admin'), resendOrderEmail);

export default router;
