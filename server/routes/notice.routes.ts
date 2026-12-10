import express from 'express';
import {
  getNotices,
  createNotice,
  updateNotice,
  deleteNotice,
} from '../controllers/notice.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getNotices);
router.post('/', authorize('owner'), createNotice);
router.put('/:id', authorize('owner'), updateNotice);
router.delete('/:id', authorize('owner'), deleteNotice);

export default router;
