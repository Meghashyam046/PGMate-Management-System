import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatusText } from '../../components/StatusText';
import { Modal } from '../../components/Modal';
import { EmptyState } from '../../components/EmptyState';
import { roomService } from '../../services/pgmate.service';
import { extractErrorMessage, formatCurrency, formatDate } from '../../utils/formatters';
import type { Room, RoomType, TenantItem } from '../../types';

const STATUS_TABS = ['All', 'Available', 'Partially Occupied', 'Full', 'Maintenance'] as const;
const ROOM_TYPES: RoomType[] = ['Single', 'Double', 'Triple', 'Dormitory'];

export const RoomsPage: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [search, setSearch] = useState('');

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [roomNumber, setRoomNumber] = useState('');
  const [floor, setFloor] = useState('1');
  const [roomType, setRoomType] = useState<RoomType>('Double');
  const [rent, setRent] = useState('7500');
  const [capacity, setCapacity] = useState('2');
  const [maintenance, setMaintenance] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Occupants modal state
  const [occupantsModal, setOccupantsModal] = useState<{
    room: Room;
    occupants: TenantItem[];
  } | null>(null);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await roomService.getAll({
        status: statusFilter,
        search: search.trim() || undefined,
      });
      setRooms(list);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch rooms.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const openCreateModal = () => {
    setEditingRoom(null);
    setRoomNumber('');
    setFloor('1');
    setRoomType('Double');
    setRent('7500');
    setCapacity('2');
    setMaintenance(false);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (room: Room) => {
    setEditingRoom(room);
    setRoomNumber(room.roomNumber);
    setFloor(String(room.floor));
    setRoomType(room.roomType);
    setRent(String(room.rent));
    setCapacity(String(room.capacity));
    setMaintenance(room.status === 'Maintenance');
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    try {
      if (editingRoom) {
        await roomService.update(editingRoom._id, {
          roomNumber: roomNumber.trim(),
          floor: Number(floor),
          roomType,
          rent: Number(rent),
          capacity: Number(capacity),
          status:
            editingRoom.occupiedBeds === 0
              ? maintenance
                ? 'Maintenance'
                : 'Available'
              : undefined,
        });
      } else {
        await roomService.create({
          roomNumber: roomNumber.trim(),
          floor: Number(floor),
          roomType,
          rent: Number(rent),
          capacity: Number(capacity),
          status: maintenance ? 'Maintenance' : 'Available',
        });
      }
      setFormOpen(false);
      await loadRooms();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Unable to save room details.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoom = async (room: Room) => {
    setError('');
    try {
      await roomService.remove(room._id);
      await loadRooms();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete room.'));
    }
  };

  const handleViewOccupants = async (room: Room) => {
    setError('');
    try {
      const detail = await roomService.getById(room._id);
      setOccupantsModal(detail);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load room occupants.'));
    }
  };

  return (
    <DashboardLayout
      title="Room Management"
      breadcrumb="PGMate / Owner / Rooms"
      primaryAction={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Room</span>
        </button>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search room number or type..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none sm:w-64"
        />
      </div>

      {/* Rooms Data Table */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : rooms.length === 0 ? (
        <EmptyState
          title="No rooms match your view"
          description="Create a room to define floor, type, monthly rent, and bed capacity."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Add Room
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Room No.</th>
                  <th className="px-5 py-3.5 text-right">Floor</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5 text-right">Rent / Month</th>
                  <th className="px-5 py-3.5 text-right">Capacity</th>
                  <th className="px-5 py-3.5 text-right">Occupied</th>
                  <th className="px-5 py-3.5 text-right">Available</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rooms.map((room) => (
                  <tr key={room._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-mono font-semibold text-slate-900 tabular-nums">
                      {room.roomNumber}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {room.floor}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{room.roomType}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-slate-900 tabular-nums">
                      {formatCurrency(room.rent)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {room.capacity}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {room.occupiedBeds}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-medium text-slate-900 tabular-nums">
                      {room.availableBeds}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusText value={room.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewOccupants(room)}
                          title="View occupants"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Users className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(room)}
                          title="Edit room"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRoom(room)}
                          disabled={room.occupiedBeds > 0}
                          title={
                            room.occupiedBeds > 0
                              ? 'Vacate tenants before deleting'
                              : 'Delete room'
                          }
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Room Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
        subtitle="Available beds and status update automatically from capacity and occupancy."
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSaveRoom} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Room Number</label>
              <input
                type="text"
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="101"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Floor</label>
              <input
                type="number"
                required
                min={0}
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">Room Type</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as RoomType)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              >
                {ROOM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Monthly Rent (₹)</label>
              <input
                type="number"
                required
                min={0}
                value={rent}
                onChange={(e) => setRent(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Bed Capacity</label>
              <input
                type="number"
                required
                min={editingRoom ? Math.max(1, editingRoom.occupiedBeds) : 1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          {(!editingRoom || editingRoom.occupiedBeds === 0) && (
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={maintenance}
                onChange={(e) => setMaintenance(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
              />
              <span>Mark room under maintenance (prevents tenant allocation)</span>
            </label>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingRoom ? 'Save Changes' : 'Create Room'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Room Occupants Modal */}
      <Modal
        open={Boolean(occupantsModal)}
        onClose={() => setOccupantsModal(null)}
        title={occupantsModal ? `Room ${occupantsModal.room.roomNumber} Occupants` : ''}
        subtitle={
          occupantsModal
            ? `${occupantsModal.room.roomType} · ${occupantsModal.room.occupiedBeds} of ${occupantsModal.room.capacity} beds occupied`
            : ''
        }
      >
        {occupantsModal && occupantsModal.occupants.length === 0 ? (
          <p className="py-4 text-sm text-slate-500">No tenants are currently allocated to this room.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {occupantsModal?.occupants.map((occ) => (
              <li key={occ._id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{occ.name}</p>
                  <p className="text-xs text-slate-500">
                    {occ.email} · {occ.phone}
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  Since {formatDate(occ.checkInDate)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </DashboardLayout>
  );
};
