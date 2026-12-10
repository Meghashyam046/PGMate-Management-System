import type { Request, Response } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ensureString } from '../utils/validators.js';
import { store } from '../config/store.js';

export const getNotices = asyncHandler(async (_req: Request, res: Response) => {
  const notices = await store.listNotices();
  res.status(200).json({
    success: true,
    data: notices,
  });
});

export const createNotice = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const title = ensureString(req.body?.title, 'Notice title', { min: 3, max: 150 });
  const description = ensureString(req.body?.description, 'Notice description', {
    min: 5,
    max: 2000,
  });

  const notice = await store.createNotice({
    title,
    description,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Notice published successfully',
    data: notice,
  });
});

export const updateNotice = asyncHandler(async (req: Request, res: Response) => {
  const updates: { title?: string; description?: string } = {};

  if (req.body?.title !== undefined) {
    updates.title = ensureString(req.body.title, 'Notice title', { min: 3, max: 150 });
  }
  if (req.body?.description !== undefined) {
    updates.description = ensureString(req.body.description, 'Notice description', {
      min: 5,
      max: 2000,
    });
  }

  if (updates.title === undefined && updates.description === undefined) {
    throw new AppError('Provide title or description to update', 400);
  }

  const updated = await store.updateNotice(String(req.params.id), updates);

  res.status(200).json({
    success: true,
    message: 'Notice updated successfully',
    data: updated,
  });
});

export const deleteNotice = asyncHandler(async (req: Request, res: Response) => {
  await store.deleteNotice(String(req.params.id));

  res.status(200).json({
    success: true,
    message: 'Notice deleted successfully',
  });
});
