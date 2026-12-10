import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, UtensilsCrossed, MapPin, IndianRupee } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatusText } from '../../components/StatusText';
import { dashboardService, photoService } from '../../services/pgmate.service';
import { extractErrorMessage, formatCurrency, formatDate } from '../../utils/formatters';
import type { PhotoItem, TenantDashboardData } from '../../types';

export const TenantDashboardPage: React.FC = () => {
  const [data, setData] = useState<TenantDashboardData | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [res, gallery] = await Promise.all([
        dashboardService.getTenant(),
        photoService.getAll(),
      ]);
      setData(res);
      setPhotos(gallery.slice(0, 4));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <DashboardLayout
      title="Resident Overview"
      breadcrumb="PGMate / Tenant / Dashboard"
      primaryAction={
        <Link
          to="/tenant/complaints"
          className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          Raise Complaint
        </Link>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Allocated Room Summary */}
          <section className="rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-teal-50/60 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                  <BedDouble className="h-4 w-4" />
                  <span>Room Allocation Status</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <h2 className="text-xl font-bold text-slate-900">
                    {data.room ? `Room ${data.room.roomNumber}` : 'Allocation Pending'}
                  </h2>
                  <StatusText value={data.allocationStatus || 'pending'} />
                </div>
                <p className="mt-1.5 text-sm text-slate-600">
                  {data.room
                    ? `Floor ${data.room.floor} · ${data.room.roomType} sharing · Checked in ${formatDate(data.checkInDate)}`
                    : data.preferredRoomDetails
                    ? `Applied for Room ${data.preferredRoomDetails.roomNumber} (${data.preferredRoomDetails.roomType}) — pending owner approval.`
                    : data.preferredRoomType
                    ? `Applied for ${data.preferredRoomType} sharing — pending owner approval.`
                    : 'Your account is active. Locate the PG property and apply directly for an available room.'}
                </p>
                {data.vacateRequestedAt && (
                  <p className="mt-1.5 text-xs font-semibold text-amber-800">
                    Vacate Notice Active · Planned Exit: {formatDate(data.vacatePlannedDate)}
                  </p>
                )}
              </div>

              {data.room ? (
                <div className="sm:text-right">
                  <p className="text-xs font-medium text-slate-500">Monthly Rent</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                    {formatCurrency(data.room.rent)}
                  </p>
                  <div className="mt-1 flex items-center gap-3 sm:justify-end">
                    <Link
                      to="/tenant/room"
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Room &amp; Vacate Options
                    </Link>
                    <Link
                      to="/tenant/payments"
                      className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      Pay Rent (QR/UPI)
                    </Link>
                  </div>
                </div>
              ) : (
                <Link
                  to="/tenant/location"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Locate PG &amp; Apply Room</span>
                </Link>
              )}
            </div>
          </section>

          {/* Quick Resident Shortcuts */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Link
              to="/tenant/payments"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5 transition-colors hover:border-indigo-300"
            >
              <div className="flex items-center gap-3">
                <IndianRupee className="h-4 w-4 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Rent &amp; Dues</p>
                  <p className="text-xs text-slate-500">View invoices &amp; reminders</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-indigo-600">View</span>
            </Link>

            <Link
              to="/tenant/menu"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5 transition-colors hover:border-emerald-300"
            >
              <div className="flex items-center gap-3">
                <UtensilsCrossed className="h-4 w-4 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Mess Menu</p>
                  <p className="text-xs text-slate-500">Today&apos;s meals &amp; timings</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-emerald-700">View</span>
            </Link>

            <Link
              to="/tenant/location"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5 transition-colors hover:border-red-300"
            >
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-red-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">PG Google Map</p>
                  <p className="text-xs text-slate-500">Location &amp; directions</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-red-600">Open</span>
            </Link>
          </section>

          {/* Personal Complaint Counters */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-red-200 bg-white p-5">
              <p className="text-xs font-semibold text-red-700">Open Complaints</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.complaintStats.open}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-white p-5">
              <p className="text-xs font-semibold text-amber-700">In Progress</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.complaintStats.inProgress}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white p-5">
              <p className="text-xs font-semibold text-emerald-700">Resolved</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.complaintStats.resolved}
              </p>
            </div>
          </section>

          {/* PG Sample Photos Strip */}
          {photos.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">PG Photo Tour</h2>
                <Link
                  to="/tenant/gallery"
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  View gallery
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {photos.map((photo) => (
                  <Link
                    key={photo._id}
                    to="/tenant/gallery"
                    className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100 aspect-[4/3]"
                  >
                    <img
                      src={photo.imageUrl}
                      alt={photo.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 text-white">
                      <p className="truncate text-xs font-semibold">{photo.title}</p>
                      <p className="text-[11px] text-slate-200">{photo.category}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Recent Complaints + Red Notice Board */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <h2 className="text-base font-semibold text-slate-900">Your Recent Complaints</h2>
                <Link
                  to="/tenant/complaints"
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View all
                </Link>
              </div>
              {data.recentComplaints.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">
                  You have not submitted any complaints.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.recentComplaints.map((c) => (
                    <li key={c._id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{c.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {c.priority} priority ·{' '}
                          <span className="font-mono tabular-nums">{formatDate(c.createdAt)}</span>
                        </p>
                      </div>
                      <StatusText value={c.status} className="text-xs shrink-0" />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="overflow-hidden rounded-xl border border-red-200 bg-white">
              <div className="flex items-center justify-between bg-red-600 px-5 py-3.5 text-white">
                <h2 className="text-sm font-bold">Notice Board</h2>
                <Link
                  to="/tenant/notices"
                  className="text-xs font-semibold text-red-100 hover:text-white"
                >
                  View all
                </Link>
              </div>
              {data.recentNotices.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">
                  No announcements posted yet.
                </p>
              ) : (
                <ul className="divide-y divide-red-100">
                  {data.recentNotices.map((n) => (
                    <li key={n._id} className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">{n.description}</p>
                      <p className="mt-1.5 font-mono text-[11px] text-red-600 tabular-nums">
                        {formatDate(n.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </DashboardLayout>
  );
};
