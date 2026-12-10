import express from 'express';
import { getLocation, updateLocation } from '../controllers/location.controller.js';
import { authorize, protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getLocation);
router.put('/', authorize('owner'), updateLocation);

export default router;
