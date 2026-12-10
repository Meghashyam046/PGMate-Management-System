import express from 'express';
import { getMenu, updateMenu } from '../controllers/menu.controller.js';
import { authorize, protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getMenu);
router.put('/', authorize('owner'), updateMenu);

export default router;
