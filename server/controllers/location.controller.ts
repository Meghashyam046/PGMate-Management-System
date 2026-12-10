import type { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { ensureNumber, ensureString } from '../utils/validators.js';
import { store } from '../config/store.js';

export const getLocation = asyncHandler(async (_req: Request, res: Response) => {
  const location = await store.getLocation();
  res.status(200).json({
    success: true,
    data: location,
  });
});

export const updateLocation = asyncHandler(async (req: Request, res: Response) => {
  const propertyName = ensureString(req.body?.propertyName, 'Property name', { min: 2, max: 100 });
  const addressLine = ensureString(req.body?.addressLine, 'Address line', { min: 3, max: 160 });
  const city = ensureString(req.body?.city, 'City & Pincode', { min: 2, max: 100 });
  const lat = ensureNumber(req.body?.lat, 'Latitude', { min: -90, max: 90 });
  const lng = ensureNumber(req.body?.lng, 'Longitude', { min: -180, max: 180 });
  const landmarksNote =
    typeof req.body?.landmarksNote === 'string'
      ? req.body.landmarksNote.trim().slice(0, 240)
      : '';

  const updated = await store.updateLocation({
    propertyName,
    addressLine,
    city,
    lat,
    lng,
    landmarksNote,
  });

  res.status(200).json({
    success: true,
    message: 'PG location updated successfully',
    data: updated,
  });
});
