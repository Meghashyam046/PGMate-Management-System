import type { Request, Response } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ensureString } from '../utils/validators.js';
import { store } from '../config/store.js';
import type { MenuDayRecord } from '../types.js';

const DAYS_ORDER = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const getMenu = asyncHandler(async (_req: Request, res: Response) => {
  const menu = await store.getMenu();
  res.status(200).json({
    success: true,
    data: menu,
  });
});

export const updateMenu = asyncHandler(async (req: Request, res: Response) => {
  const rawDays = req.body?.menu;
  if (!Array.isArray(rawDays) || rawDays.length !== 7) {
    throw new AppError('Weekly menu must include all 7 days (Monday–Sunday)', 400);
  }

  const sanitized: MenuDayRecord[] = DAYS_ORDER.map((expectedDay, idx) => {
    const item = rawDays[idx] as Record<string, unknown>;
    if (!item || typeof item !== 'object') {
      throw new AppError(`Invalid entry for ${expectedDay}`, 400);
    }
    return {
      day: expectedDay,
      breakfast: ensureString(item.breakfast, `${expectedDay} breakfast`, { min: 2, max: 160 }),
      lunch: ensureString(item.lunch, `${expectedDay} lunch`, { min: 2, max: 160 }),
      snacks: ensureString(item.snacks, `${expectedDay} snacks`, { min: 2, max: 160 }),
      dinner: ensureString(item.dinner, `${expectedDay} dinner`, { min: 2, max: 160 }),
    };
  });

  const updated = await store.updateMenu(sanitized);

  res.status(200).json({
    success: true,
    message: 'Weekly mess menu updated successfully',
    data: updated,
  });
});
