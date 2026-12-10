import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, MapPin, Undo2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatusText } from '../../components/StatusText';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import { authService, tenantService } from '../../services/pgmate.service';
import { extractErrorMessage, formatCurrency, formatDate } from '../../utils/formatters';
import type { User } from '../../types';

export const TenantRoomPage: React.FC = () => {
  const { refreshProfile } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Vacate request modal
  const [vacateOpen, setVacateOpen] = useState(false);
  const [vacateDate, setVacateDate] = useState(() => {
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 15);
    return nextMonth.toISOString().slice(0, 10);
  });
  const [vacateReason, setVacateReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const me = await authService.getMe();
      setProfile(me);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch room allocation details.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleVacateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setSuccess('');
    try {
      await tenantService.requestVacate({
        vacateDate,
        reason: vacateReason.trim(),
      });
      await Promise.all([load(), refreshProfile()]);
      setVacateOpen(false);
      setVacateReason('');
      setSuccess('Your vacate notice has been sent to the PG owner.');
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not submit vacate request.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancelVacate = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await tenantService.cancelVacateRequest();
      await Promise.all([load(), refreshProfile()]);
      setSuccess('Your vacate request has been withdrawn.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not cancel vacate request.'));
    } finally {
      setSaving(false);
    }
  };

  const room = profile?.room || null;

  return (
    <DashboardLayout
      title="My Allocated Room"
      breadcrumb="PGMate / Tenant / My Room"
      primaryAction={
        room ? (
          !profile?.vacateRequestedAt ? (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setVacateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Vacate Room</span>
            </button>
          ) : undefined
        ) : (
          <Link
            to="/tenant/location"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <MapPin className="h-4 w-4" />
            <span>Locate PG &amp; Apply</span>
          </Link>
        )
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

      {success && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : !room ? (
        <EmptyState
          title="No room allocated yet"
          description={
            profile?.allocationStatus === 'vacated'
              ? 'Your previous room allocation has been vacated. You can locate the PG and apply for an available room anytime.'
              : profile?.preferredRoom || profile?.preferredRoomType
              ? `Your room application (${profile.preferredRoomType || 'PG Room'}) is pending owner approval.`
              : 'Locate the PG on the map and apply directly for an available bed, or wait for the owner to assign your room.'
          }
          action={
            <Link
              to="/tenant/location"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <MapPin className="h-4 w-4" />
              <span>Locate PG &amp; Apply Room</span>
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {profile?.vacateRequestedAt && (
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-bold text-amber-900">
                  Vacate Request Submitted · Planned Exit: {formatDate(profile.vacatePlannedDate)}
                </p>
                <p className="mt-0.5 text-xs text-amber-800">
                  Reason: {profile.vacateReason || 'Moving out'} · Awaiting owner checkout
                  confirmation.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleCancelVacate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Cancel Vacate Request</span>
              </button>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">Assigned Room</p>
                  <h2 className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                    Room {room.roomNumber}
                  </h2>
                </div>
                <StatusText value={profile?.allocationStatus || 'approved'} />
              </div>
            </div>

            <dl className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-3">
              <div className="p-6">
                <dt className="text-xs font-medium text-slate-500">Floor</dt>
                <dd className="mt-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  Floor {room.floor}
                </dd>
              </div>

              <div className="p-6">
                <dt className="text-xs font-medium text-slate-500">Room Type</dt>
                <dd className="mt-1.5 text-lg font-semibold text-slate-900">{room.roomType}</dd>
              </div>

              <div className="p-6">
                <dt className="text-xs font-medium text-slate-500">Monthly Rent</dt>
                <dd className="mt-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(room.rent)}
                </dd>
              </div>

              <div className="border-t border-slate-100 p-6">
                <dt className="text-xs font-medium text-slate-500">Room Occupancy</dt>
                <dd className="mt-1.5 font-mono text-base font-medium text-slate-900 tabular-nums">
                  {room.occupiedBeds} of {room.capacity} beds occupied
                </dd>
              </div>

              <div className="border-t border-slate-100 p-6">
                <dt className="text-xs font-medium text-slate-500">Available Beds</dt>
                <dd className="mt-1.5 font-mono text-base font-medium text-slate-900 tabular-nums">
                  {room.availableBeds}
                </dd>
              </div>

              <div className="border-t border-slate-100 p-6">
                <dt className="text-xs font-medium text-slate-500">Check-in Date</dt>
                <dd className="mt-1.5 font-mono text-base font-medium text-slate-900 tabular-nums">
                  {formatDate(profile?.checkInDate)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* Vacate Room Modal */}
      <Modal
        open={vacateOpen}
        onClose={() => setVacateOpen(false)}
        title="Request to Vacate PG Room"
        subtitle={
          room ? `Room ${room.roomNumber} · Inform the PG owner of your planned move-out date.` : ''
        }
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {formError}
          </div>
        )}
        <form onSubmit={handleVacateSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Planned Vacate Date
            </label>
            <input
              type="date"
              required
              value={vacateDate}
              onChange={(e) => setVacateDate(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-red-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Reason for Vacating</label>
            <textarea
              required
              minLength={3}
              rows={3}
              value={vacateReason}
              onChange={(e) => setVacateReason(e.target.value)}
              placeholder="e.g., Job relocation to another city / shifting closer to office."
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setVacateOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {saving ? 'Submitting...' : 'Submit Vacate Request'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
