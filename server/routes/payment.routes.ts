import express from 'express';
import {
  createPayment,
  deletePayment,
  getPaymentSettings,
  getPayments,
  markPaid,
  sendFollowUp,
  submitTenantPayment,
  updatePaymentSettings,
} from '../controllers/payment.controller.js';
import { authorize, protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/settings', getPaymentSettings);
router.put('/settings', authorize('owner'), updatePaymentSettings);
router.get('/', getPayments);
router.post('/', authorize('owner'), createPayment);
router.post('/:id/tenant-pay', authorize('tenant'), submitTenantPayment);
router.patch('/:id/followup', authorize('owner'), sendFollowUp);
router.patch('/:id/pay', authorize('owner'), markPaid);
router.delete('/:id', authorize('owner'), deletePayment);

export default router;
