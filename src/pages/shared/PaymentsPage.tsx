import React, { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Plus,
  QrCode,
  Settings,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatusText } from '../../components/StatusText';
import { Modal } from '../../components/Modal';
import { EmptyState } from '../../components/EmptyState';
import { SampleUpiQr } from '../../components/SampleUpiQr';
import { useAuth } from '../../context/AuthContext';
import { paymentService, tenantService } from '../../services/pgmate.service';
import { extractErrorMessage, formatCurrency, formatDate } from '../../utils/formatters';
import type { PaymentItem, PaymentMode, PaymentSettings, TenantItem } from '../../types';

const STATUS_TABS = ['All', 'Pending', 'Follow-up Sent', 'Overdue', 'Paid'] as const;
const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Bank Transfer', 'Cash', 'Card'];

export const PaymentsPage: React.FC = () => {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';

  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [settings, setSettings] = useState<PaymentSettings | null>(null);
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Create rent due modal (Owner)
  const [createOpen, setCreateOpen] = useState(false);
  const [tenantId, setTenantId] = useState('');
  const [billingMonth, setBillingMonth] = useState(() =>
    new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date())
  );
  const [amount, setAmount] = useState('7500');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [initialNote, setInitialNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Follow-up modal (Owner)
  const [followUpTarget, setFollowUpTarget] = useState<PaymentItem | null>(null);
  const [followUpNote, setFollowUpNote] = useState(
    'Friendly reminder: Please clear your monthly PG rent via Sample UPI QR or UPI number.'
  );

  // Mark Paid modal (Owner)
  const [payTarget, setPayTarget] = useState<PaymentItem | null>(null);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [ownerTxnRef, setOwnerTxnRef] = useState('');

  // Tenant Pay Now via QR / UPI modal
  const [tenantPayTarget, setTenantPayTarget] = useState<PaymentItem | null>(null);
  const [tenantPayTab, setTenantPayTab] = useState<'qr' | 'upi'>('qr');
  const [tenantTxnRef, setTenantTxnRef] = useState('');

  // Owner UPI Settings modal
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [payeeName, setPayeeName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiNumber, setUpiNumber] = useState('');
  const [bankNote, setBankNote] = useState('');

  // Receipt modal
  const [receiptTarget, setReceiptTarget] = useState<PaymentItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [paymentList, paySettings, tenantList] = await Promise.all([
        paymentService.getAll({ status: statusFilter }),
        paymentService.getSettings(),
        isOwner ? tenantService.getAll() : Promise.resolve([]),
      ]);
      setPayments(paymentList);
      setSettings(paySettings);
      setTenants(tenantList);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load rent payment records.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, isOwner]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const copyText = (label: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleSelectTenantForRent = (id: string) => {
    setTenantId(id);
    const match = tenants.find((t) => t._id === id);
    if (match?.roomDetails?.rent) {
      setAmount(String(match.roomDetails.rent));
    }
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setSuccess('');
    try {
      await paymentService.create({
        tenantId,
        billingMonth: billingMonth.trim(),
        amount: Number(amount),
        dueDate,
        followUpNote: initialNote.trim(),
      });
      setCreateOpen(false);
      setInitialNote('');
      setSuccess('Monthly rent due created.');
      await loadData();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Unable to create rent due entry.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpTarget) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await paymentService.sendFollowUp(followUpTarget._id, followUpNote.trim());
      setFollowUpTarget(null);
      setSuccess('Follow-up reminder sent to tenant.');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to log payment follow-up.'));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await paymentService.markPaid(payTarget._id, paymentMode, ownerTxnRef.trim() || undefined);
      setPayTarget(null);
      setOwnerTxnRef('');
      setSuccess('Payment confirmed and marked Paid.');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to mark payment as paid.'));
    } finally {
      setSaving(false);
    }
  };

  const openTenantPayModal = (item: PaymentItem) => {
    setTenantPayTarget(item);
    setTenantPayTab('qr');
    setTenantTxnRef(`UPI${Date.now().toString().slice(-8)}`);
    setFormError('');
  };

  const handleTenantPaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantPayTarget) return;
    setSaving(true);
    setFormError('');
    setSuccess('');
    try {
      const updated = await paymentService.tenantPay(tenantPayTarget._id, {
        paymentMode: 'UPI',
        transactionRef: tenantTxnRef.trim(),
      });
      setTenantPayTarget(null);
      setSuccess(
        `Rent paid successfully via Sample UPI! Reference: ${updated.transactionRef || tenantTxnRef}`
      );
      await loadData();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Unable to submit UPI payment.'));
    } finally {
      setSaving(false);
    }
  };

  const openUpiSettingsModal = () => {
    if (!settings) return;
    setPayeeName(settings.payeeName);
    setUpiId(settings.upiId);
    setUpiNumber(settings.upiNumber);
    setBankNote(settings.bankNote);
    setFormError('');
    setUpiModalOpen(true);
  };

  const handleSaveUpiSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setSuccess('');
    try {
      const updated = await paymentService.updateSettings({
        payeeName: payeeName.trim(),
        upiId: upiId.trim(),
        upiNumber: upiNumber.trim(),
        bankNote: bankNote.trim(),
      });
      setSettings(updated);
      setUpiModalOpen(false);
      setSuccess('PG UPI ID and QR payment details updated.');
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Unable to update UPI settings.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await paymentService.remove(id);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to remove payment entry.'));
    }
  };

  const totalCollected = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);
  const totalOutstanding = payments
    .filter((p) => p.status !== 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);
  const followUpPendingCount = payments.filter((p) => p.status === 'Follow-up Sent').length;

  return (
    <DashboardLayout
      title={isOwner ? 'Rent & Follow-up Payments' : 'My Rent & UPI Payments'}
      breadcrumb={`PGMate / ${isOwner ? 'Owner' : 'Tenant'} / Payments`}
      primaryAction={
        isOwner ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openUpiSettingsModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 whitespace-nowrap"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>UPI &amp; QR Settings</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                const first = tenants[0];
                if (first) {
                  setTenantId(first._id);
                  if (first.roomDetails?.rent) setAmount(String(first.roomDetails.rent));
                }
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Add Rent Due</span>
            </button>
          </div>
        ) : undefined
      }
    >
      {/* UPI / Sample QR Quick Payment Info Card */}
      {settings && (
        <section className="mb-6 flex flex-col justify-between gap-5 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50/90 via-white to-teal-50/70 p-5 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-indigo-700">
              <QrCode className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wide">
                Sample UPI &amp; QR Rent Collection
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900">{settings.payeeName}</h2>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5">
                <span className="text-slate-500">UPI ID:</span>
                <span className="font-mono font-semibold text-slate-900">{settings.upiId}</span>
                <button
                  type="button"
                  onClick={() => copyText('upiId', settings.upiId)}
                  className="text-indigo-600 hover:text-indigo-800"
                  title="Copy UPI ID"
                >
                  {copiedField === 'upiId' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5">
                <Smartphone className="h-3.5 w-3.5 text-teal-600" />
                <span className="text-slate-500">UPI Number:</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {settings.upiNumber}
                </span>
                <button
                  type="button"
                  onClick={() => copyText('upiNumber', settings.upiNumber)}
                  className="text-indigo-600 hover:text-indigo-800"
                  title="Copy UPI Phone Number"
                >
                  {copiedField === 'upiNumber' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
            {settings.bankNote && (
              <p className="text-xs text-slate-600">{settings.bankNote}</p>
            )}
          </div>

          <div className="shrink-0 self-center md:self-auto">
            <SampleUpiQr upiId={settings.upiId} payeeName={settings.payeeName} size={116} />
          </div>
        </section>
      )}

      {/* Colorful Payment Summary Strip */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-emerald-200 bg-white p-5">
          <p className="text-xs font-semibold text-emerald-700">Total Paid</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(totalCollected)}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-5">
          <p className="text-xs font-semibold text-amber-700">Outstanding Dues</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(totalOutstanding)}
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-white p-5">
          <p className="text-xs font-semibold text-indigo-700">Active Follow-ups</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {followUpPendingCount}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {/* Filter Bar */}
      <div className="mb-5 flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 sm:w-fit">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === tab
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : payments.length === 0 ? (
        <EmptyState
          title="No rent payment records yet"
          description={
            isOwner
              ? 'Create monthly rent dues for allocated tenants, send follow-up reminders, and record collections.'
              : 'Your monthly rent invoices and payment follow-up reminders from the PG owner will appear here. Once generated, you can pay directly using the Sample QR code or UPI number.'
          }
          action={
            isOwner && tenants.length > 0 ? (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Add Rent Due
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  {isOwner && <th className="px-5 py-3.5">Tenant</th>}
                  <th className="px-5 py-3.5">Billing Month</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5">Due Date</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Follow-up Details</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    {isOwner && (
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {p.tenantDetails?.name || 'Tenant'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {p.roomDetails ? `Room ${p.roomDetails.roomNumber}` : 'Unassigned'} ·{' '}
                          {p.tenantDetails?.phone}
                        </p>
                      </td>
                    )}
                    <td className="px-5 py-3.5 font-medium text-slate-900">{p.billingMonth}</td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                      {formatDate(p.dueDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusText value={p.status} />
                      {p.paidAt && (
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                          {p.paymentMode} · {formatDate(p.paidAt)}
                          {p.transactionRef ? ` · Ref: ${p.transactionRef}` : ''}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 max-w-xs">
                      {p.followUpNote ? (
                        <div>
                          <p className="text-xs text-slate-700">{p.followUpNote}</p>
                          {p.followUpCount > 0 && (
                            <p className="mt-0.5 font-mono text-[11px] text-indigo-600 tabular-nums">
                              {p.followUpCount} reminder{p.followUpCount === 1 ? '' : 's'} ·{' '}
                              {formatDate(p.lastFollowUpAt)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">No follow-ups logged</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {!isOwner && p.status !== 'Paid' && (
                          <button
                            type="button"
                            onClick={() => openTenantPayModal(p)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            <span>Pay Now (QR / UPI)</span>
                          </button>
                        )}

                        {p.status === 'Paid' && (
                          <button
                            type="button"
                            onClick={() => setReceiptTarget(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            <FileText className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Receipt</span>
                          </button>
                        )}

                        {isOwner && p.status !== 'Paid' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setFollowUpTarget(p);
                                setFollowUpNote(
                                  p.followUpNote ||
                                    `Reminder: ${p.billingMonth} PG rent of ${formatCurrency(p.amount)} is due. Pay via UPI.`
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap"
                            >
                              <BellRing className="h-3.5 w-3.5" />
                              <span>Follow up</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPayTarget(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Mark Paid</span>
                            </button>
                          </>
                        )}

                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => handleDelete(p._id)}
                            title="Delete record"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tenant Pay Now via Sample QR Code / UPI Number Modal */}
      <Modal
        open={Boolean(tenantPayTarget)}
        onClose={() => setTenantPayTarget(null)}
        title="Pay PG Rent via Sample UPI"
        subtitle={
          tenantPayTarget
            ? `${tenantPayTarget.billingMonth} · Amount Due: ${formatCurrency(tenantPayTarget.amount)}`
            : ''
        }
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {formError}
          </div>
        )}

        {tenantPayTarget && settings && (
          <form onSubmit={handleTenantPaySubmit} className="space-y-4">
            <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTenantPayTab('qr')}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  tenantPayTab === 'qr' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                Scan Sample QR Code
              </button>
              <button
                type="button"
                onClick={() => setTenantPayTab('upi')}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  tenantPayTab === 'upi' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                Pay via UPI Number / ID
              </button>
            </div>

            {tenantPayTab === 'qr' ? (
              <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <SampleUpiQr
                  upiId={settings.upiId}
                  payeeName={settings.payeeName}
                  amount={tenantPayTarget.amount}
                  note={`${tenantPayTarget.billingMonth} PG Rent`}
                />
                <p className="mt-3 text-xs text-slate-600">
                  Paying <span className="font-bold text-slate-900">{settings.payeeName}</span> ({settings.upiId})
                </p>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between rounded-lg bg-white px-3.5 py-2.5 border border-slate-200">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Owner UPI Phone Number</p>
                    <p className="font-mono text-sm font-bold text-slate-900">
                      {settings.upiNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText('modalNumber', settings.upiNumber)}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    {copiedField === 'modalNumber' ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-white px-3.5 py-2.5 border border-slate-200">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">PG UPI ID</p>
                    <p className="font-mono text-sm font-bold text-slate-900">{settings.upiId}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText('modalUpi', settings.upiId)}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    {copiedField === 'modalUpi' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Sample UPI Transaction / UTR Reference
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={tenantTxnRef}
                onChange={(e) => setTenantTxnRef(e.target.value)}
                placeholder="UPI42891034"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setTenantPayTarget(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {saving
                    ? 'Confirming...'
                    : `Complete Sample Pay (${formatCurrency(tenantPayTarget.amount)})`}
                </span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Owner UPI & QR Settings Modal */}
      <Modal
        open={upiModalOpen}
        onClose={() => setUpiModalOpen(false)}
        title="Configure PG UPI & Sample QR Details"
        subtitle="These payment details and QR code are shown to all PG residents."
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {formError}
          </div>
        )}
        <form onSubmit={handleSaveUpiSettings} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">PG / Payee Name</label>
            <input
              type="text"
              required
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">UPI ID</label>
              <input
                type="text"
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="pgmate.blr@okaxis"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">UPI Phone Number</label>
              <input
                type="text"
                required
                value={upiNumber}
                onChange={(e) => setUpiNumber(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Payment Note</label>
            <input
              type="text"
              value={bankNote}
              onChange={(e) => setBankNote(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setUpiModalOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save UPI Details'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Rent Receipt Modal */}
      <Modal
        open={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        title="PGMate Rent Payment Receipt"
        subtitle={receiptTarget ? `Invoice ID: ${receiptTarget._id}` : ''}
      >
        {receiptTarget && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Payment Confirmed
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                {formatCurrency(receiptTarget.amount)}
              </p>
            </div>
            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Resident</dt>
                <dd className="font-semibold text-slate-900">
                  {receiptTarget.tenantDetails?.name || user?.name}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Billing Month</dt>
                <dd className="font-medium text-slate-900">{receiptTarget.billingMonth}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Payment Mode</dt>
                <dd className="font-medium text-slate-900">{receiptTarget.paymentMode || 'UPI'}</dd>
              </div>
              {receiptTarget.transactionRef && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500">Transaction Ref</dt>
                  <dd className="font-mono text-xs font-semibold text-slate-900">
                    {receiptTarget.transactionRef}
                  </dd>
                </div>
              )}
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Paid Date</dt>
                <dd className="font-mono text-xs text-slate-900">
                  {formatDate(receiptTarget.paidAt)}
                </dd>
              </div>
            </dl>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Rent Due Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Monthly Rent Due"
        subtitle="Generate a rent invoice and payment follow-up tracker for a tenant."
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {formError}
          </div>
        )}

        {tenants.length === 0 ? (
          <p className="text-sm text-slate-600">
            No registered tenants yet. Once a tenant signs up, you can log their rent dues here.
          </p>
        ) : (
          <form onSubmit={handleCreatePayment} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Select Tenant</label>
              <select
                required
                value={tenantId}
                onChange={(e) => handleSelectTenantForRent(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                <option value="" disabled>
                  Choose tenant
                </option>
                {tenants.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} {t.roomDetails ? `(Room ${t.roomDetails.roomNumber})` : '(Unassigned)'}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">Billing Month</label>
                <input
                  type="text"
                  required
                  value={billingMonth}
                  onChange={(e) => setBillingMonth(e.target.value)}
                  placeholder="December 2026"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Due Date</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Note (Optional)</label>
              <input
                type="text"
                value={initialNote}
                onChange={(e) => setInitialNote(e.target.value)}
                placeholder="Includes electricity & mess charges"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !tenantId}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Create Rent Due'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Send Follow-Up Modal */}
      <Modal
        open={Boolean(followUpTarget)}
        onClose={() => setFollowUpTarget(null)}
        title="Send Payment Follow-up"
        subtitle={
          followUpTarget
            ? `Log a follow-up reminder for ${followUpTarget.tenantDetails?.name || 'Tenant'} (${followUpTarget.billingMonth})`
            : ''
        }
      >
        <form onSubmit={handleSendFollowUp} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Follow-up Message</label>
            <textarea
              required
              rows={3}
              value={followUpNote}
              onChange={(e) => setFollowUpNote(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setFollowUpTarget(null)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Sending...' : 'Log Follow-up'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Mark Paid Modal (Owner) */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title="Confirm Rent Payment"
        subtitle={
          payTarget
            ? `${payTarget.tenantDetails?.name || 'Tenant'} · ${formatCurrency(payTarget.amount)} (${payTarget.billingMonth})`
            : ''
        }
      >
        <form onSubmit={handleMarkPaid} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Payment Method</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Reference / Receipt Note (Optional)
            </label>
            <input
              type="text"
              value={ownerTxnRef}
              onChange={(e) => setOwnerTxnRef(e.target.value)}
              placeholder="UPI ref or cash receipt #"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setPayTarget(null)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Updating...' : 'Confirm Paid'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
