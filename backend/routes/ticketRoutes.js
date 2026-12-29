import { Router } from 'express';
import {
  lookupByTicketCode,
  requestTicketOtp,
  verifyTicketOtp,
} from '../controllers/ticketController.js';
import { otpLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.get('/code/:code', lookupByTicketCode);
router.post('/lookup/request-otp', otpLimiter, requestTicketOtp);
router.post('/lookup/verify-otp', otpLimiter, verifyTicketOtp);

export default router;
