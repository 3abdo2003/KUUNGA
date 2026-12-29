import { Router } from 'express';
import { createTicketType, updateTicketType } from '../controllers/ticketTypeController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.post('/', requireAuth, requireRole('admin'), createTicketType);
router.put('/:id', requireAuth, requireRole('admin'), updateTicketType);
router.patch('/:id', requireAuth, requireRole('admin'), updateTicketType);

export default router;
