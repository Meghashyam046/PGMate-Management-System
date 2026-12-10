import express from 'express';
import { addPhoto, deletePhoto, getPhotos, updatePhoto } from '../controllers/photo.controller.js';
import { authorize, protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getPhotos);
router.post('/', authorize('owner'), addPhoto);
router.put('/:id', authorize('owner'), updatePhoto);
router.delete('/:id', authorize('owner'), deletePhoto);

export default router;
