import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatusText } from '../../components/StatusText';
import { Modal } from '../../components/Modal';
import { EmptyState } from '../../components/EmptyState';
import { roomService, tenantService } from '../../services/pgmate.service';
import { extractErrorMessage, formatCurrency, formatDate } from '../../utils/formatters';
import type { Room, TenantItem } from '../../types';

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Allocated' },
  { key: 'vacated', label: 'Vacated' },
] as const;

export const TenantsPage: React.FC = () => {
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Allocation Modal State
  const [selectedTenant, setSelectedTenant] = useState<TenantItem | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [checkInDate, setCheckInDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tenantList, roomList] = await Promise.all([
        tenantService.getAll({
          status: statusFilter,
          search: search.trim() || undefined,
        }),
        roomService.getAll(),
      ]);
      setTenants(tenantList);
      setRooms(roomList);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load tenants.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const availableRooms = rooms.filter(
    (r) => r.availableBeds > 0 && r.status !== 'Maintenance'
  );

  const openAllocateModal = (tenant: TenantItem) => {
    setSelectedTenant(tenant);
    setSelectedRoomId(
      tenant.room || tenant.preferredRoom || availableRooms[0]?._id || ''
    );
    setCheckInDate(
      tenant.checkInDate
        ? new Date(tenant.checkInDate).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10)
    );
    setModalError('');
  };

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant || !selectedRoomId) return;

    setSaving(true);
    setModalError('');
    try {
      await tenantService.allocate(selectedTenant._id, {
        roomId: selectedRoomId,
        checkInDate,
      });
      setSelectedTenant(null);
      await loadData();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Could not allocate room.'));
    } finally {
      setSaving(false);
    }
  };

  const handleVacate = async (tenant: TenantItem) => {
    setError('');
    try {
      await tenantService.vacate(tenant._id);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not vacate tenant.'));
    }
  };

  return (
    <DashboardLayout
      title="Tenant Management"
      breadcrumb="PGMate / Owner / Tenants"
    >
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Filter & Search */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tenant name, email, or phone..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none sm:w-72"
        />
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : tenants.length === 0 ? (
        <EmptyState
          title="No tenant accounts found"
          description="When residents register as Tenants on PGMate, they appear here for room approval and bed allocation."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Tenant</th>
                  <th className="px-5 py-3.5">Contact</th>
                  <th className="px-5 py-3.5">Room / Application</th>
                  <th className="px-5 py-3.5">Check-in / Vacate</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tenants.map((tenant) => (
                  <tr key={tenant._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{tenant.name}</p>
                      <p className="text-xs text-slate-500">{tenant.email}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                      {tenant.phone}
                    </td>
                    <td className="px-5 py-3.5">
                      {tenant.roomDetails ? (
                        <div>
                          <span className="font-mono font-medium text-slate-900 tabular-nums">
                            Room {tenant.roomDetails.roomNumber}
                          </span>
                          <span className="text-xs text-slate-500">
                            {' · '}
                            {tenant.roomDetails.roomType} · {formatCurrency(tenant.roomDetails.rent)}
                          </span>
                        </div>
                      ) : tenant.preferredRoomDetails ? (
                        <div>
                          <span className="text-xs font-semibold text-indigo-700">
                            Applied: Room {tenant.preferredRoomDetails.roomNumber} (
                            {tenant.preferredRoomDetails.roomType})
                          </span>
                          {tenant.applicationNote && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {tenant.applicationNote}
                            </p>
                          )}
                        </div>
                      ) : tenant.preferredRoomType ? (
                        <div>
                          <span className="text-xs font-semibold text-indigo-700">
                            Applied: {tenant.preferredRoomType} Sharing
                          </span>
                          {tenant.applicationNote && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {tenant.applicationNote}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                      <div>{formatDate(tenant.checkInDate)}</div>
                      {tenant.vacateRequestedAt && (
                        <div className="mt-1 font-sans text-[11px] font-semibold text-red-700">
                          Vacate req: {formatDate(tenant.vacatePlannedDate)}
                          {tenant.vacateReason ? ` (${tenant.vacateReason})` : ''}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusText value={tenant.allocationStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openAllocateModal(tenant)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          {tenant.allocationStatus === 'approved'
                            ? 'Reassign Room'
                            : tenant.preferredRoomDetails
                            ? `Approve Room ${tenant.preferredRoomDetails.roomNumber}`
                            : 'Approve & Allocate'}
                        </button>
                        {tenant.allocationStatus === 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleVacate(tenant)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                              tenant.vacateRequestedAt
                                ? 'bg-red-600 text-white hover:bg-red-700'
                                : 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
                            }`}
                          >
                            {tenant.vacateRequestedAt ? 'Approve Vacate' : 'Vacate'}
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

      {/* Allocate Room Modal */}
      <Modal
        open={Boolean(selectedTenant)}
        onClose={() => setSelectedTenant(null)}
        title={selectedTenant ? `Allocate Room for ${selectedTenant.name}` : ''}
        subtitle="Select a room with open bed availability to confirm check-in."
      >
        {modalError && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {modalError}
          </div>
        )}

        {availableRooms.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              No rooms currently have available beds. Add a new room or increase capacity in Room
              Management first.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTenant(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAllocateSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Select Room</label>
              <select
                required
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              >
                <option value="" disabled>
                  Choose an available room
                </option>
                {availableRooms.map((room) => (
                  <option key={room._id} value={room._id}>
                    Room {room.roomNumber} — {room.roomType} ({room.availableBeds} bed
                    {room.availableBeds === 1 ? '' : 's'} left · {formatCurrency(room.rent)}/mo)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Check-in Date</label>
              <input
                type="date"
                required
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setSelectedTenant(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !selectedRoomId}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {saving ? 'Allocating...' : 'Confirm Allocation'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
};
