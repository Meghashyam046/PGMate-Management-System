import express from 'express';
import {
  getOwnerDashboard,
  getTenantDashboard,
} from '../controllers/dashboard.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/owner', authorize('owner'), getOwnerDashboard);
router.get('/tenant', authorize('tenant'), getTenantDashboard);

export default router;
