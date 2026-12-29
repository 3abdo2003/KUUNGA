import { Router } from 'express';
import {
  createEvent,
  deleteOrArchiveEvent,
  getEventById,
  listAdminEvents,
  listPublicEvents,
  setFeaturedEvent,
  updateEvent,
  uploadEventPoster,
} from '../controllers/eventController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadPoster } from '../middleware/upload.js';

const router = Router();

// Public
router.get('/', listPublicEvents);
router.get('/admin/all', requireAuth, requireRole('admin'), listAdminEvents);
router.get('/:id', getEventById);

// Admin only
router.post('/', requireAuth, requireRole('admin'), createEvent);
router.put('/:id', requireAuth, requireRole('admin'), updateEvent);
router.patch('/:id/featured', requireAuth, requireRole('admin'), setFeaturedEvent);
router.delete('/:id', requireAuth, requireRole('admin'), deleteOrArchiveEvent);
router.post('/upload', requireAuth, requireRole('admin'), uploadPoster.single('poster'), uploadEventPoster);

export default router;
