import { Router } from 'express';
import {
  listAdminRefunds,
  requestRefund,
  updateRefundStatus,
} from '../controllers/refundController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.post('/request', requestRefund);
router.get('/admin/all', requireAuth, requireRole('admin'), listAdminRefunds);
router.patch('/:id', requireAuth, requireRole('admin'), updateRefundStatus);

export default router;
