import { Router } from 'express';
import {
  getScannerDashboard,
  syncOfflineQueue,
  validateTicket,
} from '../controllers/scannerController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('guard', 'admin'));
router.get('/dashboard', getScannerDashboard);
router.post('/validate', validateTicket);
router.post('/sync', syncOfflineQueue);

export default router;
