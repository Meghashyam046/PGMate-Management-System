import express from 'express';
import {
  getComplaints,
  createComplaint,
  updateComplaintStatus,
  deleteComplaint,
} from '../controllers/complaint.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getComplaints);
router.post('/', authorize('tenant'), createComplaint);
router.patch('/:id/status', authorize('owner'), updateComplaintStatus);
router.delete('/:id', deleteComplaint);

export default router;
