import { Router } from 'express';
import { exportCheckInsCsv, listCheckIns } from '../controllers/checkInController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));
router.get('/', listCheckIns);
router.get('/export', exportCheckInsCsv);

export default router;
