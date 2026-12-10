import type { Request, Response } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ensureEnum, ensureSafeImageUrl, ensureString } from '../utils/validators.js';
import { store } from '../config/store.js';

const CATEGORIES = ['Exterior', 'Rooms', 'Dining', 'Amenities'] as const;

export const getPhotos = asyncHandler(async (_req: Request, res: Response) => {
  const photos = await store.listPhotos();
  res.status(200).json({
    success: true,
    data: photos,
  });
});

export const addPhoto = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const title = ensureString(req.body?.title, 'Photo title', { min: 2, max: 80 });
  const category = ensureEnum(req.body?.category, CATEGORIES, 'Category');
  const caption = req.body?.caption
    ? ensureString(req.body.caption, 'Caption', { min: 2, max: 200 })
    : 'PG property photo';
  const imageUrl = ensureSafeImageUrl(req.body?.imageUrl);

  const created = await store.addPhoto({
    title,
    category,
    caption,
    imageUrl,
    uploadedBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Photo added to PG gallery',
    data: created,
  });
});

export const updatePhoto = asyncHandler(async (req: Request, res: Response) => {
  const updates: {
    title?: string;
    category?: (typeof CATEGORIES)[number];
    caption?: string;
    imageUrl?: string;
  } = {};

  if (req.body?.title !== undefined) {
    updates.title = ensureString(req.body.title, 'Photo title', { min: 2, max: 80 });
  }
  if (req.body?.category !== undefined) {
    updates.category = ensureEnum(req.body.category, CATEGORIES, 'Category');
  }
  if (req.body?.caption !== undefined) {
    updates.caption = ensureString(req.body.caption, 'Caption', { min: 2, max: 200 });
  }
  if (req.body?.imageUrl !== undefined) {
    updates.imageUrl = ensureSafeImageUrl(req.body.imageUrl);
  }

  const updated = await store.updatePhoto(String(req.params.id), updates);
  res.status(200).json({
    success: true,
    message: 'PG photo updated successfully',
    data: updated,
  });
});

export const deletePhoto = asyncHandler(async (req: Request, res: Response) => {
  await store.deletePhoto(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Photo removed from gallery',
  });
});
