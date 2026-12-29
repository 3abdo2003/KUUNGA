import { Router } from 'express';
import {
  createPromotion,
  deletePromotion,
  listPromotions,
  updatePromotion,
  validatePromotionPublic,
} from '../controllers/promotionController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.post('/validate', validatePromotionPublic);
router.get('/', requireAuth, requireRole('admin'), listPromotions);
router.post('/', requireAuth, requireRole('admin'), createPromotion);
router.put('/:id', requireAuth, requireRole('admin'), updatePromotion);
router.delete('/:id', requireAuth, requireRole('admin'), deletePromotion);

export default router;
