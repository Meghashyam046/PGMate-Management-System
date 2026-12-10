import express from 'express';
import {
  getAvailableRooms,
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
  seedSampleProperty,
} from '../controllers/room.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);
router.get('/available', getAvailableRooms);

router.use(authorize('owner'));

router.get('/', getRooms);
router.post('/', createRoom);
router.post('/seed-sample', seedSampleProperty);
router.get('/:id', getRoomById);
router.put('/:id', updateRoom);
router.delete('/:id', deleteRoom);

export default router;
