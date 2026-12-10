import express from 'express';
import {
  getTenants,
  allocateTenant,
  vacateTenant,
  applyForRoom,
  requestVacate,
  cancelVacateRequest,
} from '../controllers/tenant.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.post('/apply', authorize('tenant'), applyForRoom);
router.post('/vacate-request', authorize('tenant'), requestVacate);
router.delete('/vacate-request', authorize('tenant'), cancelVacateRequest);

router.use(authorize('owner'));

router.get('/', getTenants);
router.put('/:id/allocate', allocateTenant);
router.put('/:id/vacate', vacateTenant);

export default router;
