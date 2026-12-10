import type { Request, Response } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { store } from '../config/store.js';

export const getOwnerDashboard = asyncHandler(async (_req: Request, res: Response) => {
  const [rooms, tenants, complaints, notices] = await Promise.all([
    store.listRooms(),
    store.listTenants(),
    store.listComplaints(),
    store.listNotices(),
  ]);

  const totalRooms = rooms.length;
  const totalCapacity = rooms.reduce((sum, r) => sum + r.capacity, 0);
  const occupiedBeds = rooms.reduce((sum, r) => sum + r.occupiedBeds, 0);
  const availableBeds = rooms.reduce((sum, r) => sum + r.availableBeds, 0);
  const occupancyRate = totalCapacity > 0 ? Math.round((occupiedBeds / totalCapacity) * 100) : 0;

  const monthlyRevenuePotential = rooms.reduce((sum, r) => sum + r.rent * r.occupiedBeds, 0);

  const pendingAllocations = tenants.filter((t) => t.allocationStatus === 'pending').length;
  const activeTenants = tenants.filter((t) => t.allocationStatus === 'approved').length;
  const vacateRequests = tenants.filter((t) => Boolean(t.vacateRequestedAt)).length;

  const openComplaints = complaints.filter((c) => c.status === 'Open').length;
  const inProgressComplaints = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedComplaints = complaints.filter((c) => c.status === 'Resolved').length;

  const tenantMap = new Map(tenants.map((t) => [t._id, t]));
  const roomMap = new Map(rooms.map((r) => [r._id, r]));

  const recentComplaints = complaints.slice(0, 5).map((c) => ({
    ...c,
    tenantName: tenantMap.get(c.tenant)?.name || 'Tenant',
    roomNumber: c.room ? roomMap.get(c.room)?.roomNumber || null : null,
  }));

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalRooms,
        totalCapacity,
        occupiedBeds,
        availableBeds,
        occupancyRate,
        monthlyRevenuePotential,
        activeTenants,
        pendingAllocations,
        vacateRequests,
        openComplaints,
        inProgressComplaints,
        resolvedComplaints,
        totalNotices: notices.length,
      },
      roomsSummary: rooms.slice(0, 6),
      recentComplaints,
      recentNotices: notices.slice(0, 4),
    },
  });
});

export const getTenantDashboard = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const tenant = await store.findUserById(req.user._id);
  if (!tenant) {
    throw new AppError('Tenant account not found', 404);
  }

  const [room, preferredRoomDetails, myComplaints, notices] = await Promise.all([
    tenant.room ? store.findRoomById(tenant.room) : Promise.resolve(null),
    tenant.preferredRoom ? store.findRoomById(tenant.preferredRoom) : Promise.resolve(null),
    store.listComplaints({ tenantId: tenant._id }),
    store.listNotices(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      allocationStatus: tenant.allocationStatus,
      checkInDate: tenant.checkInDate,
      room,
      preferredRoomDetails,
      preferredRoomType: tenant.preferredRoomType || null,
      applicationNote: tenant.applicationNote || '',
      vacateRequestedAt: tenant.vacateRequestedAt || null,
      vacatePlannedDate: tenant.vacatePlannedDate || null,
      vacateReason: tenant.vacateReason || '',
      complaintStats: {
        total: myComplaints.length,
        open: myComplaints.filter((c) => c.status === 'Open').length,
        inProgress: myComplaints.filter((c) => c.status === 'In Progress').length,
        resolved: myComplaints.filter((c) => c.status === 'Resolved').length,
      },
      recentComplaints: myComplaints.slice(0, 4),
      recentNotices: notices.slice(0, 5),
    },
  });
});
