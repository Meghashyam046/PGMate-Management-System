import type { Request, Response } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ensureEnum, ensureString } from '../utils/validators.js';
import { store } from '../config/store.js';

const ROOM_TYPES = ['Single', 'Double', 'Triple', 'Dormitory'] as const;

export const getTenants = asyncHandler(async (req: Request, res: Response) => {
  const [tenants, rooms] = await Promise.all([store.listTenants(), store.listRooms()]);
  const roomMap = new Map(rooms.map((r) => [r._id, r]));

  const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

  const populated = tenants
    .map(({ password: _p, ...safe }) => ({
      ...safe,
      roomDetails: safe.room ? roomMap.get(safe.room) || null : null,
      preferredRoomDetails: safe.preferredRoom ? roomMap.get(safe.preferredRoom) || null : null,
    }))
    .filter((tenant) => {
      if (statusFilter && statusFilter !== 'all' && tenant.allocationStatus !== statusFilter) {
        return false;
      }
      if (
        search &&
        !tenant.name.toLowerCase().includes(search) &&
        !tenant.email.toLowerCase().includes(search) &&
        !tenant.phone.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    });

  res.status(200).json({
    success: true,
    data: populated,
  });
});

export const applyForRoom = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const tenant = await store.findUserById(req.user._id);
  if (!tenant || tenant.role !== 'tenant') {
    throw new AppError('Tenant account not found', 404);
  }
  if (tenant.allocationStatus === 'approved' && tenant.room) {
    throw new AppError('You are already allocated to a room. Please vacate or request transfer.', 400);
  }

  let roomId: string | null = null;
  let preferredRoomType: (typeof ROOM_TYPES)[number] | null = null;

  if (req.body?.roomId) {
    const targetRoom = await store.findRoomById(String(req.body.roomId));
    if (!targetRoom) {
      throw new AppError('Selected room not found', 404);
    }
    if (targetRoom.availableBeds < 1 || targetRoom.status === 'Maintenance') {
      throw new AppError(`Room ${targetRoom.roomNumber} is currently unavailable`, 400);
    }
    roomId = targetRoom._id;
    preferredRoomType = targetRoom.roomType;
  } else if (req.body?.preferredRoomType) {
    preferredRoomType = ensureEnum(req.body.preferredRoomType, ROOM_TYPES, 'Preferred room type');
  } else {
    throw new AppError('Please select a room or preferred sharing type to apply', 400);
  }

  const note =
    typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';

  const updated = await store.submitRoomApplication(tenant._id, {
    roomId,
    preferredRoomType,
    note,
  });

  const { password: _p, ...safe } = updated;
  res.status(200).json({
    success: true,
    message: roomId
      ? 'Room application submitted! Owner will review and confirm shortly.'
      : 'Room preference application submitted!',
    data: safe,
  });
});

export const requestVacate = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const tenant = await store.findUserById(req.user._id);
  if (!tenant || tenant.role !== 'tenant') {
    throw new AppError('Tenant account not found', 404);
  }
  if (tenant.allocationStatus !== 'approved' || !tenant.room) {
    throw new AppError('You do not have an active room allocation to vacate', 400);
  }

  const vacateDateRaw = ensureString(req.body?.vacateDate, 'Planned vacate date');
  const parsedDate = new Date(vacateDateRaw);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError('Please provide a valid vacate date', 400);
  }

  const reason = req.body?.reason
    ? ensureString(req.body.reason, 'Vacate reason', { min: 3, max: 200 })
    : 'Moving out';

  const updated = await store.submitVacateRequest(tenant._id, {
    plannedDate: parsedDate.toISOString(),
    reason,
  });

  const { password: _p, ...safe } = updated;
  res.status(200).json({
    success: true,
    message: 'Vacate request submitted to the PG owner',
    data: safe,
  });
});

export const cancelVacateRequest = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const updated = await store.cancelVacateRequest(req.user._id);
  const { password: _p, ...safe } = updated;

  res.status(200).json({
    success: true,
    message: 'Vacate request cancelled',
    data: safe,
  });
});

export const allocateTenant = asyncHandler(async (req: Request, res: Response) => {
  const tenantId = String(req.params.id);
  const roomId = ensureString(req.body?.roomId, 'Room ID');

  let checkInDateIso = new Date().toISOString();
  if (req.body?.checkInDate) {
    const parsed = new Date(String(req.body.checkInDate));
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError('Please provide a valid check-in date', 400);
    }
    checkInDateIso = parsed.toISOString();
  }

  const tenant = await store.findUserById(tenantId);
  if (!tenant || tenant.role !== 'tenant') {
    throw new AppError('Tenant not found', 404);
  }

  const targetRoom = await store.findRoomById(roomId);
  if (!targetRoom) {
    throw new AppError('Target room not found', 404);
  }

  if (targetRoom.status === 'Maintenance') {
    throw new AppError(`Room ${targetRoom.roomNumber} is currently under maintenance`, 400);
  }

  // If tenant is already in the exact same room and approved
  if (tenant.room === targetRoom._id && tenant.allocationStatus === 'approved') {
    const { password: _p, ...safe } = tenant;
    res.status(200).json({
      success: true,
      message: `${tenant.name} is already allocated to Room ${targetRoom.roomNumber}`,
      data: { ...safe, roomDetails: targetRoom },
    });
    return;
  }

  if (targetRoom.availableBeds < 1) {
    throw new AppError(`Room ${targetRoom.roomNumber} has no available beds`, 400);
  }

  // Decrement old room occupancy if tenant is transferring from another room
  if (tenant.room && tenant.allocationStatus === 'approved' && tenant.room !== targetRoom._id) {
    const previousRoom = await store.findRoomById(tenant.room);
    if (previousRoom && previousRoom.occupiedBeds > 0) {
      await store.updateRoom(previousRoom._id, {
        occupiedBeds: previousRoom.occupiedBeds - 1,
      });
    }
  }

  // Increment target room occupancy and approve tenant
  const updatedRoom = await store.updateRoom(targetRoom._id, {
    occupiedBeds: targetRoom.occupiedBeds + 1,
  });

  const updatedTenant = await store.updateTenantAllocation(tenant._id, {
    room: targetRoom._id,
    checkInDate: checkInDateIso,
    allocationStatus: 'approved',
  });

  const { password: _p, ...safeTenant } = updatedTenant;

  res.status(200).json({
    success: true,
    message: `${updatedTenant.name} allocated to Room ${updatedRoom.roomNumber}`,
    data: {
      ...safeTenant,
      roomDetails: updatedRoom,
    },
  });
});

export const vacateTenant = asyncHandler(async (req: Request, res: Response) => {
  const tenantId = String(req.params.id);
  const tenant = await store.findUserById(tenantId);

  if (!tenant || tenant.role !== 'tenant') {
    throw new AppError('Tenant not found', 404);
  }

  if (tenant.room && tenant.allocationStatus === 'approved') {
    const room = await store.findRoomById(tenant.room);
    if (room && room.occupiedBeds > 0) {
      await store.updateRoom(room._id, {
        occupiedBeds: room.occupiedBeds - 1,
      });
    }
  }

  const updatedTenant = await store.updateTenantAllocation(tenant._id, {
    room: null,
    checkInDate: null,
    allocationStatus: 'vacated',
  });

  const { password: _p, ...safeTenant } = updatedTenant;

  res.status(200).json({
    success: true,
    message: `${updatedTenant.name} has been vacated from the room`,
    data: {
      ...safeTenant,
      roomDetails: null,
    },
  });
});
