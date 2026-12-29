import { Router } from 'express';
import { handlePaymentWebhook, simulateSandboxPayment } from '../controllers/paymentController.js';

const router = Router();
router.post('/webhook', handlePaymentWebhook);
router.post('/sandbox/confirm', simulateSandboxPayment);

export default router;
