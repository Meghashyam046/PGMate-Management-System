import type { Request, Response } from 'express';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ensureEnum, ensureNumber, ensureString } from '../utils/validators.js';
import { store } from '../config/store.js';

const PAYMENT_MODES = ['UPI', 'Bank Transfer', 'Cash', 'Card'] as const;

export const getPayments = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const filter = req.user.role === 'tenant' ? { tenantId: req.user._id } : {};
  const [payments, tenants, rooms] = await Promise.all([
    store.listPayments(filter),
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

  const enriched = payments
    .filter((p) => (!statusFilter || statusFilter === 'All' ? true : p.status === statusFilter))
    .map((p) => ({
      ...p,
      tenantDetails: tenantMap.get(p.tenant) || null,
      roomDetails: p.room ? roomMap.get(p.room) || null : null,
    }));

  res.status(200).json({
    success: true,
    data: enriched,
  });
});

export const createPayment = asyncHandler(async (req: Request, res: Response) => {
  const tenantId = ensureString(req.body?.tenantId, 'Tenant');
  const billingMonth = ensureString(req.body?.billingMonth, 'Billing month', { min: 3, max: 30 });
  const amount = ensureNumber(req.body?.amount, 'Amount', { min: 1, max: 500000 });
  const dueDateRaw = ensureString(req.body?.dueDate, 'Due date');
  const parsedDue = new Date(dueDateRaw);
  if (Number.isNaN(parsedDue.getTime())) {
    throw new AppError('Please provide a valid due date', 400);
  }
  const followUpNote =
    typeof req.body?.followUpNote === 'string' ? req.body.followUpNote.trim().slice(0, 200) : '';

  const tenant = await store.findUserById(tenantId);
  if (!tenant || tenant.role !== 'tenant') {
    throw new AppError('Tenant not found', 404);
  }

  const created = await store.createPayment({
    tenant: tenant._id,
    room: tenant.room,
    billingMonth,
    amount,
    dueDate: parsedDue.toISOString(),
    followUpNote,
  });

  res.status(201).json({
    success: true,
    message: `Rent payment record created for ${tenant.name}`,
    data: created,
  });
});

export const sendFollowUp = asyncHandler(async (req: Request, res: Response) => {
  const note = req.body?.note
    ? ensureString(req.body.note, 'Follow-up note', { min: 2, max: 200 })
    : 'Friendly reminder: Monthly PG rent payment is due.';

  const updated = await store.recordFollowUp(String(req.params.id), note);

  res.status(200).json({
    success: true,
    message: 'Payment follow-up logged and sent to tenant dashboard',
    data: updated,
  });
});

export const markPaid = asyncHandler(async (req: Request, res: Response) => {
  const paymentMode = ensureEnum(req.body?.paymentMode, PAYMENT_MODES, 'Payment mode');
  const transactionRef =
    typeof req.body?.transactionRef === 'string'
      ? req.body.transactionRef.trim().slice(0, 60)
      : undefined;
  const updated = await store.markPaymentPaid(String(req.params.id), paymentMode, {
    transactionRef,
  });

  res.status(200).json({
    success: true,
    message: 'Payment marked as Paid',
    data: updated,
  });
});

export const getPaymentSettings = asyncHandler(async (_req: Request, res: Response) => {
  const settings = await store.getPaymentSettings();
  res.status(200).json({
    success: true,
    data: settings,
  });
});

export const updatePaymentSettings = asyncHandler(async (req: Request, res: Response) => {
  const payeeName = ensureString(req.body?.payeeName, 'Payee name', { min: 2, max: 80 });
  const upiId = ensureString(req.body?.upiId, 'UPI ID', {
    min: 5,
    max: 80,
    pattern: /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/,
    patternMsg: 'Please provide a valid UPI ID (e.g., pgmate.blr@okaxis)',
  });
  const upiNumber = ensureString(req.body?.upiNumber, 'UPI phone number', {
    pattern: /^[0-9+\-\s]{7,18}$/,
    patternMsg: 'Please provide a valid UPI phone number',
  });
  const bankNote =
    typeof req.body?.bankNote === 'string' ? req.body.bankNote.trim().slice(0, 160) : '';

  const updated = await store.updatePaymentSettings({
    payeeName,
    upiId,
    upiNumber,
    bankNote,
  });

  res.status(200).json({
    success: true,
    message: 'UPI & QR payment settings updated',
    data: updated,
  });
});

export const submitTenantPayment = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const paymentId = String(req.params.id);
  const existing = await store.findPaymentById(paymentId);
  if (!existing) {
    throw new AppError('Payment record not found', 404);
  }
  if (existing.tenant !== req.user._id) {
    throw new AppError('You are only allowed to pay your own rent dues', 403);
  }
  if (existing.status === 'Paid') {
    throw new AppError('This rent invoice is already paid', 400);
  }

  const paymentMode = req.body?.paymentMode
    ? ensureEnum(req.body.paymentMode, ['UPI', 'Bank Transfer', 'Card'] as const, 'Payment mode')
    : 'UPI';
  const transactionRef = req.body?.transactionRef
    ? ensureString(req.body.transactionRef, 'UPI / Transaction Reference', { min: 4, max: 60 })
    : `UPI${Date.now().toString().slice(-8)}`;

  const updated = await store.markPaymentPaid(paymentId, paymentMode, {
    transactionRef,
    paidByTenant: true,
  });

  res.status(200).json({
    success: true,
    message: `Rent payment completed via ${paymentMode} (Ref: ${transactionRef})`,
    data: updated,
  });
});

export const deletePayment = asyncHandler(async (req: Request, res: Response) => {
  await store.deletePayment(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Payment record deleted',
  });
});
