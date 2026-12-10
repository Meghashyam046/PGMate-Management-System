import type { Request, Response } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ensureEnum, ensureString } from '../utils/validators.js';
import { store } from '../config/store.js';

const STATUSES = ['Open', 'In Progress', 'Resolved'] as const;
const PRIORITIES = ['Low', 'Medium', 'High'] as const;

export const getComplaints = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const filter = req.user.role === 'tenant' ? { tenantId: req.user._id } : {};
  const [complaints, tenants, rooms] = await Promise.all([
    store.listComplaints(filter),
    store.listTenants(),
    store.listRooms(),
  ]);

  const tenantMap = new Map(
    tenants.map((t) => [t._id, { _id: t._id, name: t.name, email: t.email, phone: t.phone }])
  );
  const roomMap = new Map(
    rooms.map((r) => [r._id, { _id: r._id, roomNumber: r.roomNumber, floor: r.floor }])
  );

  const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
  const priorityFilter = typeof req.query.priority === 'string' ? req.query.priority : '';

  const enriched = complaints
    .filter((c) => {
      if (statusFilter && statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (priorityFilter && priorityFilter !== 'All' && c.priority !== priorityFilter) return false;
      return true;
    })
    .map((c) => ({
      ...c,
      tenantDetails: tenantMap.get(c.tenant) || null,
      roomDetails: c.room ? roomMap.get(c.room) || null : null,
    }));

  res.status(200).json({
    success: true,
    data: enriched,
  });
});

export const createComplaint = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const title = ensureString(req.body?.title, 'Title', { min: 3, max: 120 });
  const description = ensureString(req.body?.description, 'Description', { min: 5, max: 1000 });
  const priority = req.body?.priority
    ? ensureEnum(req.body.priority, PRIORITIES, 'Priority')
    : 'Medium';

  const tenant = await store.findUserById(req.user._id);
  const created = await store.createComplaint({
    title,
    description,
    priority,
    tenant: req.user._id,
    room: tenant?.room || null,
  });

  const roomDetails = created.room ? await store.findRoomById(created.room) : null;

  res.status(201).json({
    success: true,
    message: 'Complaint submitted successfully',
    data: {
      ...created,
      tenantDetails: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
      },
      roomDetails: roomDetails
        ? { _id: roomDetails._id, roomNumber: roomDetails.roomNumber, floor: roomDetails.floor }
        : null,
    },
  });
});

export const updateComplaintStatus = asyncHandler(async (req: Request, res: Response) => {
  const status = ensureEnum(req.body?.status, STATUSES, 'Status');
  const updated = await store.updateComplaintStatus(String(req.params.id), status);

  res.status(200).json({
    success: true,
    message: `Complaint marked as ${status}`,
    data: updated,
  });
});

export const deleteComplaint = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const complaint = await store.findComplaintById(String(req.params.id));
  if (!complaint) {
    throw new AppError('Complaint not found', 404);
  }

  if (req.user.role === 'tenant') {
    if (complaint.tenant !== req.user._id) {
      throw new AppError('You can only delete your own complaints', 403);
    }
    if (complaint.status !== 'Open') {
      throw new AppError('Only open complaints can be withdrawn by a tenant', 400);
    }
  }

  await store.deleteComplaint(complaint._id);

  res.status(200).json({
    success: true,
    message: 'Complaint deleted successfully',
  });
});
