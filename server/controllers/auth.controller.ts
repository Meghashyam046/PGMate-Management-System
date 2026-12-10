import type { Request, Response } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { signToken } from '../utils/jwt.js';
import {
  ensureEnum,
  ensureString,
  ensureStrongPassword,
  ensureValidNonTempEmail,
} from '../utils/validators.js';
import { store } from '../config/store.js';
import type { RoomRecord, UserRecord } from '../types.js';

const formatUser = (user: Omit<UserRecord, 'password'> | UserRecord, roomObj: RoomRecord | null = null) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  room: roomObj,
  roomId: user.room,
  checkInDate: user.checkInDate,
  allocationStatus: user.allocationStatus,
  preferredRoom: user.preferredRoom || null,
  preferredRoomType: user.preferredRoomType || null,
  applicationNote: user.applicationNote || '',
  vacateRequestedAt: user.vacateRequestedAt || null,
  vacatePlannedDate: user.vacatePlannedDate || null,
  vacateReason: user.vacateReason || '',
  createdAt: user.createdAt,
});

export const registerUser = asyncHandler(async (req: Request, res: Response) => {
  const name = ensureString(req.body?.name, 'Name', { min: 2, max: 80 });
  const email = ensureValidNonTempEmail(req.body?.email);
  const password = ensureStrongPassword(req.body?.password);
  const phone = ensureString(req.body?.phone, 'Phone', {
    pattern: /^[0-9+\-\s]{7,15}$/,
    patternMsg: 'Please provide a valid phone number (7–15 digits)',
  });
  const role = req.body?.role
    ? ensureEnum(req.body.role, ['owner', 'tenant'] as const, 'Role')
    : 'tenant';

  const created = await store.createUser({ name, email, password, phone, role });
  const token = signToken({ id: created._id, role: created.role });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: {
      user: formatUser(created, null),
      token,
    },
  });
});

export const loginUser = asyncHandler(async (req: Request, res: Response) => {
  const email = ensureValidNonTempEmail(req.body?.email);
  const password = ensureString(req.body?.password, 'Password', { min: 1, max: 128 });

  const user = await store.findUserByEmail(email);
  if (!user || !(await store.verifyUserPassword(user, password))) {
    throw new AppError('Invalid email or password', 401);
  }

  const roomObj = user.room ? await store.findRoomById(user.room) : null;
  const token = signToken({ id: user._id, role: user.role });

  res.status(200).json({
    success: true,
    message: 'Signed in successfully',
    data: {
      user: formatUser(user, roomObj),
      token,
    },
  });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const user = await store.findUserById(req.user._id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const roomObj = user.room ? await store.findRoomById(user.room) : null;

  res.status(200).json({
    success: true,
    data: formatUser(user, roomObj),
  });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const updates: { name?: string; phone?: string } = {};
  if (req.body?.name !== undefined) {
    updates.name = ensureString(req.body.name, 'Name', { min: 2, max: 80 });
  }
  if (req.body?.phone !== undefined) {
    updates.phone = ensureString(req.body.phone, 'Phone', {
      pattern: /^[0-9+\-\s]{7,15}$/,
      patternMsg: 'Please provide a valid phone number (7–15 digits)',
    });
  }

  if (updates.name === undefined && updates.phone === undefined) {
    throw new AppError('Provide at least name or phone to update', 400);
  }

  const updated = await store.updateUserProfile(req.user._id, updates);
  const roomObj = updated.room ? await store.findRoomById(updated.room) : null;

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: formatUser(updated, roomObj),
  });
});
