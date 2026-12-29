import { Router } from 'express';
import {
  createGate,
  createStaffMember,
  deleteStaffMember,
  listGates,
  listStaff,
  updateStaffMember,
} from '../controllers/staffController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));
router.get('/', listStaff);
router.post('/', createStaffMember);
router.put('/:id', updateStaffMember);
router.delete('/:id', deleteStaffMember);
router.get('/gates', listGates);
router.post('/gates', createGate);

export default router;
