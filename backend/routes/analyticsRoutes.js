import { Router } from 'express';
import {
  getDashboardAnalytics,
  listAdminCustomers,
  listEmailLogs,
  sendEventAnnouncement,
  subscribeNewsletter,
} from '../controllers/analyticsController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.post('/newsletter', subscribeNewsletter);

router.get('/analytics/overview', requireAuth, requireRole('admin'), getDashboardAnalytics);
router.get('/admin/customers', requireAuth, requireRole('admin'), listAdminCustomers);
router.post('/notifications/event-update', requireAuth, requireRole('admin'), sendEventAnnouncement);
router.get('/notifications/logs', requireAuth, requireRole('admin'), listEmailLogs);

export default router;
