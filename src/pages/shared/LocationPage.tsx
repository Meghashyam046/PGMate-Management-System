import React, { useCallback, useEffect, useState } from 'react';
import { BedDouble, CheckCircle2, ExternalLink, MapPin, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { PropertyMap } from '../../components/PropertyMap';
import { Modal } from '../../components/Modal';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../context/AuthContext';
import { locationService, roomService, tenantService } from '../../services/pgmate.service';
import { extractErrorMessage, formatCurrency, formatDate } from '../../utils/formatters';
import type { PropertyLocation, Room, RoomType } from '../../types';

const BANGALORE_AREA_PRESETS = [
  {
    label: 'Koramangala',
    addressLine: '2nd Cross, Sector 4 Main Road, Koramangala',
    city: 'Bengaluru, Karnataka 560034',
    lat: 12.9352,
    lng: 77.6245,
  },
  {
    label: 'HSR Layout',
    addressLine: '27th Main Road, Sector 1, HSR Layout',
    city: 'Bengaluru, Karnataka 560102',
    lat: 12.9121,
    lng: 77.6446,
  },
  {
    label: 'Indiranagar',
    addressLine: '12th Main Road, HAL 2nd Stage, Indiranagar',
    city: 'Bengaluru, Karnataka 560038',
    lat: 12.9716,
    lng: 77.6412,
  },
  {
    label: 'BTM Layout',
    addressLine: '16th Main Road, 2nd Stage, BTM Layout',
    city: 'Bengaluru, Karnataka 560076',
    lat: 12.9166,
    lng: 77.6101,
  },
  {
    label: 'Whitefield',
    addressLine: 'ITPL Main Road, Brookefield, Whitefield',
    city: 'Bengaluru, Karnataka 560066',
    lat: 12.9698,
    lng: 77.7499,
  },
  {
    label: 'Electronic City',
    addressLine: 'Phase 1 Main Road, Electronic City',
    city: 'Bengaluru, Karnataka 560100',
    lat: 12.8452,
    lng: 77.6602,
  },
] as const;

const ROOM_TYPES: RoomType[] = ['Single', 'Double', 'Triple', 'Dormitory'];

export const LocationPage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const isOwner = user?.role === 'owner';

  const [location, setLocation] = useState<PropertyLocation | null>(null);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Owner Edit Location modal
  const [editOpen, setEditOpen] = useState(false);
  const [propertyName, setPropertyName] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [landmarksNote, setLandmarksNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Tenant Apply for Room modal
  const [applyRoomTarget, setApplyRoomTarget] = useState<Room | null>(null);
  const [applyPrefModalOpen, setApplyPrefModalOpen] = useState(false);
  const [preferredType, setPreferredType] = useState<RoomType>('Double');
  const [applyNote, setApplyNote] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [locRes, roomsRes] = await Promise.all([
        locationService.get(),
        roomService.getAvailable(),
      ]);
      setLocation(locRes);
      setAvailableRooms(roomsRes);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load property location and available rooms.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openEditModal = () => {
    if (!location) return;
    setPropertyName(location.propertyName);
    setAddressLine(location.addressLine);
    setCity(location.city);
    setLat(String(location.lat));
    setLng(String(location.lng));
    setLandmarksNote(location.landmarksNote);
    setFormError('');
    setEditOpen(true);
  };

  const applyAreaPreset = (preset: (typeof BANGALORE_AREA_PRESETS)[number]) => {
    setAddressLine(preset.addressLine);
    setCity(preset.city);
    setLat(String(preset.lat));
    setLng(String(preset.lng));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setSuccess('');
    try {
      const updated = await locationService.update({
        propertyName: propertyName.trim(),
        addressLine: addressLine.trim(),
        city: city.trim(),
        lat: Number(lat),
        lng: Number(lng),
        landmarksNote: landmarksNote.trim(),
      });
      setLocation(updated);
      setEditOpen(false);
      setSuccess('PG Bengaluru location updated.');
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Unable to update PG location.'));
    } finally {
      setSaving(false);
    }
  };

  const handleApplyRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setSuccess('');
    try {
      await tenantService.applyRoom({
        roomId: applyRoomTarget?._id,
        preferredRoomType: applyRoomTarget ? applyRoomTarget.roomType : preferredType,
        note: applyNote.trim(),
      });
      await refreshProfile();
      setApplyRoomTarget(null);
      setApplyPrefModalOpen(false);
      setApplyNote('');
      setSuccess(
        applyRoomTarget
          ? `Applied for Room ${applyRoomTarget.roomNumber}! The PG owner will review and allocate your bed.`
          : `Room preference (${preferredType}) submitted to the PG owner.`
      );
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not submit room application.'));
    } finally {
      setSaving(false);
    }
  };

  const externalDirectionsUrl = location
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${location.lat},${location.lng}`
      )}`
    : '#';

  const filteredRooms = availableRooms.filter((r) =>
    roomTypeFilter === 'All' ? true : r.roomType === roomTypeFilter
  );

  const isAlreadyAllocated = !isOwner && user?.allocationStatus === 'approved' && Boolean(user?.room);

  return (
    <DashboardLayout
      title={isOwner ? 'PG Location & Google Map' : 'Locate PG & Apply for Room'}
      breadcrumb={`PGMate / ${isOwner ? 'Owner' : 'Tenant'} / ${isOwner ? 'Google Map' : 'Locate PG'}`}
      primaryAction={
        isOwner && location ? (
          <button
            type="button"
            onClick={openEditModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Pencil className="h-4 w-4" />
            <span>Update Location</span>
          </button>
        ) : undefined
      }
    >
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

      {loading || !location ? (
        <div className="h-[420px] animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <div className="space-y-6">
          <PropertyMap location={location} />

          <div className="grid grid-cols-1 gap-6 rounded-xl border border-slate-200 bg-white p-6 md:grid-cols-12">
            <div className="md:col-span-8">
              <div className="flex items-center gap-2 text-indigo-700">
                <MapPin className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  PG Property Address
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-900">{location.propertyName}</h2>
              <p className="mt-1 text-sm text-slate-700">
                {location.addressLine}, {location.city}
              </p>
              {location.landmarksNote && (
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  {location.landmarksNote}
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between border-t border-slate-100 pt-4 md:col-span-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
              <div>
                <p className="text-xs font-medium text-slate-500">GPS Coordinates</p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                  Updated {formatDate(location.updatedAt)}
                </p>
              </div>

              <a
                href={externalDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Available Rooms Right Here at This PG Location (Apply Section for Tenants) */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-indigo-700">
                  <BedDouble className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wide">
                    {isOwner ? 'Live Room Availability' : 'Apply for Room at This Location'}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-bold text-slate-900">
                  {availableRooms.length > 0
                    ? `${availableRooms.length} Room${availableRooms.length === 1 ? '' : 's'} with Open Beds`
                    : 'Request Room Allocation'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                {(['All', ...ROOM_TYPES] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setRoomTypeFilter(type)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      roomTypeFilter === type
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {isAlreadyAllocated && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900">
                <span>
                  You are currently allocated to{' '}
                  <strong className="font-mono">Room {user?.room?.roomNumber}</strong>. Need to
                  leave or switch rooms?
                </span>
                <Link
                  to="/tenant/room"
                  className="text-xs font-bold text-emerald-800 underline hover:text-emerald-950"
                >
                  Manage My Room / Vacate
                </Link>
              </div>
            )}

            {filteredRooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  No open rooms matching this filter right now
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {isOwner
                    ? 'Add rooms with open beds in Room Management so tenants can apply directly from this page.'
                    : 'You can still submit your room sharing preference directly to the PG owner.'}
                </p>
                {!isOwner && !isAlreadyAllocated && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setApplyRoomTarget(null);
                      setApplyPrefModalOpen(true);
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Submit Room Application
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredRooms.map((room) => {
                  const hasAppliedHere = !isOwner && user?.preferredRoom === room._id;
                  return (
                    <div
                      key={room._id}
                      className={`flex flex-col justify-between rounded-xl border p-4 transition-shadow hover:shadow-sm ${
                        hasAppliedHere
                          ? 'border-indigo-300 bg-indigo-50/40'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-mono text-base font-bold text-slate-900">
                              Room {room.roomNumber}
                            </h4>
                            <p className="text-xs text-slate-500">
                              Floor {room.floor} · {room.roomType} Sharing
                            </p>
                          </div>
                          <StatusText value={room.status} className="text-xs" />
                        </div>

                        <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
                          <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                            {formatCurrency(room.rent)}
                            <span className="text-xs font-normal text-slate-500">/mo</span>
                          </span>
                          <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                            {room.availableBeds} bed{room.availableBeds === 1 ? '' : 's'} left
                          </span>
                        </div>
                      </div>

                      {!isOwner && (
                        <div className="mt-4">
                          {hasAppliedHere ? (
                            <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Applied · Pending Owner Approval</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isAlreadyAllocated}
                              onClick={() => {
                                setFormError('');
                                setApplyRoomTarget(room);
                              }}
                              className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                            >
                              {isAlreadyAllocated ? 'Already Allocated' : 'Apply for This Room'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Owner Update Location Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Update PG Property Location"
        subtitle="Select a Bengaluru hub preset or enter your exact address and GPS coordinates."
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {formError}
          </div>
        )}

        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold text-slate-600">Quick Bengaluru Hub Pins</p>
          <div className="flex flex-wrap gap-1.5">
            {BANGALORE_AREA_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyAreaPreset(preset)}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Property Name</label>
            <input
              type="text"
              required
              value={propertyName}
              onChange={(e) => setPropertyName(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Address Line</label>
              <input
                type="text"
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">City &amp; Pincode</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Access &amp; Landmark Notes
            </label>
            <textarea
              rows={2}
              value={landmarksNote}
              onChange={(e) => setLandmarksNote(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Location'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Tenant Apply for Room Modal */}
      <Modal
        open={Boolean(applyRoomTarget) || applyPrefModalOpen}
        onClose={() => {
          setApplyRoomTarget(null);
          setApplyPrefModalOpen(false);
        }}
        title={
          applyRoomTarget
            ? `Apply for Room ${applyRoomTarget.roomNumber}`
            : 'Apply for PG Bed / Sharing Preference'
        }
        subtitle={
          applyRoomTarget
            ? `${applyRoomTarget.roomType} Sharing · ${formatCurrency(applyRoomTarget.rent)}/month · ${applyRoomTarget.availableBeds} bed(s) available`
            : 'Send your preferred room sharing type and move-in details to the PG owner.'
        }
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {formError}
          </div>
        )}
        <form onSubmit={handleApplyRoomSubmit} className="space-y-4">
          {!applyRoomTarget && (
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Preferred Room Sharing Type
              </label>
              <select
                value={preferredType}
                onChange={(e) => setPreferredType(e.target.value as RoomType)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                {ROOM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t} Sharing
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Move-in Date or Note for Owner (Optional)
            </label>
            <textarea
              rows={3}
              value={applyNote}
              onChange={(e) => setApplyNote(e.target.value)}
              placeholder="e.g., Joining from 1st next month, working near HSR / Outer Ring Road."
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => {
                setApplyRoomTarget(null);
                setApplyPrefModalOpen(false);
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Submitting...' : 'Confirm & Apply'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
