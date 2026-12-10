import type { Request, Response } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ensureEnum, ensureNumber, ensureString } from '../utils/validators.js';
import { store } from '../config/store.js';

const ROOM_TYPES = ['Single', 'Double', 'Triple', 'Dormitory'] as const;
const ROOM_STATUSES = ['Available', 'Partially Occupied', 'Full', 'Maintenance'] as const;

export const getAvailableRooms = asyncHandler(async (_req: Request, res: Response) => {
  const rooms = await store.listRooms();
  const available = rooms.filter((r) => r.availableBeds > 0 && r.status !== 'Maintenance');
  res.status(200).json({
    success: true,
    data: available,
  });
});

export const getRooms = asyncHandler(async (req: Request, res: Response) => {
  const rooms = await store.listRooms();
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

  const filtered = rooms.filter((room) => {
    if (statusFilter && statusFilter !== 'All' && room.status !== statusFilter) {
      return false;
    }
    if (
      search &&
      !room.roomNumber.toLowerCase().includes(search) &&
      !room.roomType.toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });

  res.status(200).json({
    success: true,
    data: filtered,
  });
});

export const getRoomById = asyncHandler(async (req: Request, res: Response) => {
  const room = await store.findRoomById(String(req.params.id));
  if (!room) {
    throw new AppError('Room not found', 404);
  }

  const allTenants = await store.listTenants();
  const occupants = allTenants
    .filter((t) => t.room === room._id && t.allocationStatus === 'approved')
    .map(({ password: _p, ...safe }) => safe);

  res.status(200).json({
    success: true,
    data: {
      room,
      occupants,
    },
  });
});

export const createRoom = asyncHandler(async (req: Request, res: Response) => {
  const roomNumber = ensureString(req.body?.roomNumber, 'Room number', { min: 1, max: 20 });
  const floor = ensureNumber(req.body?.floor, 'Floor', { min: 0, max: 50, integer: true });
  const roomType = ensureEnum(req.body?.roomType, ROOM_TYPES, 'Room type');
  const rent = ensureNumber(req.body?.rent, 'Monthly rent', { min: 0, max: 500000 });
  const capacity = ensureNumber(req.body?.capacity, 'Capacity', { min: 1, max: 20, integer: true });
  const status =
    req.body?.status !== undefined
      ? ensureEnum(req.body.status, ['Available', 'Maintenance'] as const, 'Status')
      : 'Available';

  const room = await store.createRoom({
    roomNumber,
    floor,
    roomType,
    rent,
    capacity,
    status,
  });

  res.status(201).json({
    success: true,
    message: `Room ${room.roomNumber} created successfully`,
    data: room,
  });
});

export const updateRoom = asyncHandler(async (req: Request, res: Response) => {
  const updates: {
    roomNumber?: string;
    floor?: number;
    roomType?: (typeof ROOM_TYPES)[number];
    rent?: number;
    capacity?: number;
    status?: (typeof ROOM_STATUSES)[number];
  } = {};

  if (req.body?.roomNumber !== undefined) {
    updates.roomNumber = ensureString(req.body.roomNumber, 'Room number', { min: 1, max: 20 });
  }
  if (req.body?.floor !== undefined) {
    updates.floor = ensureNumber(req.body.floor, 'Floor', { min: 0, max: 50, integer: true });
  }
  if (req.body?.roomType !== undefined) {
    updates.roomType = ensureEnum(req.body.roomType, ROOM_TYPES, 'Room type');
  }
  if (req.body?.rent !== undefined) {
    updates.rent = ensureNumber(req.body.rent, 'Monthly rent', { min: 0, max: 500000 });
  }
  if (req.body?.capacity !== undefined) {
    updates.capacity = ensureNumber(req.body.capacity, 'Capacity', { min: 1, max: 20, integer: true });
  }
  if (req.body?.status !== undefined) {
    updates.status = ensureEnum(req.body.status, ROOM_STATUSES, 'Status');
  }

  const updated = await store.updateRoom(String(req.params.id), updates);

  res.status(200).json({
    success: true,
    message: `Room ${updated.roomNumber} updated successfully`,
    data: updated,
  });
});

export const deleteRoom = asyncHandler(async (req: Request, res: Response) => {
  await store.deleteRoom(String(req.params.id));

  res.status(200).json({
    success: true,
    message: 'Room deleted successfully',
  });
});

export const seedSampleProperty = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const existingRooms = await store.listRooms();
  if (existingRooms.length > 0) {
    throw new AppError('Property already contains rooms', 400);
  }

  const sampleRooms = [
    { roomNumber: '101', floor: 1, roomType: 'Single' as const, rent: 11500, capacity: 1 },
    { roomNumber: '102', floor: 1, roomType: 'Double' as const, rent: 7500, capacity: 2 },
    { roomNumber: '103', floor: 1, roomType: 'Triple' as const, rent: 5800, capacity: 3 },
    { roomNumber: '201', floor: 2, roomType: 'Double' as const, rent: 7800, capacity: 2 },
    { roomNumber: '202', floor: 2, roomType: 'Triple' as const, rent: 6000, capacity: 3 },
    { roomNumber: '301', floor: 3, roomType: 'Dormitory' as const, rent: 4800, capacity: 4 },
  ];

  const createdRooms = [];
  for (const r of sampleRooms) {
    createdRooms.push(await store.createRoom(r));
  }

  const existingNotices = await store.listNotices();
  if (existingNotices.length === 0) {
    await store.createNotice({
      title: 'Monthly Rent Due Reminder',
      description:
        'All residents are kindly requested to complete their monthly PG rent transfers by the 5th of every month and share confirmation at the reception desk.',
      createdBy: req.user._id,
    });
    await store.createNotice({
      title: 'Scheduled Water Tank Cleaning',
      description:
        'Overhead tank maintenance will take place this Sunday from 10:00 AM to 1:00 PM. Please store water in advance.',
      createdBy: req.user._id,
    });
  }

  res.status(201).json({
    success: true,
    message: 'Sample rooms and notices initialized',
    data: createdRooms,
  });
});
