import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, Users, BellRing, MessageSquareWarning, UtensilsCrossed, MapPin, Image } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatusText } from '../../components/StatusText';
import { EmptyState } from '../../components/EmptyState';
import { dashboardService, photoService, roomService } from '../../services/pgmate.service';
import { extractErrorMessage, formatCurrency, formatDate } from '../../utils/formatters';
import type { OwnerDashboardData, PhotoItem } from '../../types';

export const OwnerDashboardPage: React.FC = () => {
  const [data, setData] = useState<OwnerDashboardData | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [res, gallery] = await Promise.all([
        dashboardService.getOwner(),
        photoService.getAll(),
      ]);
      setData(res);
      setPhotos(gallery.slice(0, 4));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSeedSample = async () => {
    setSeeding(true);
    setError('');
    try {
      await roomService.seedSample();
      await loadDashboard();
      window.dispatchEvent(new CustomEvent('pgmate-notices-updated'));
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not initialize sample property setup.'));
    } finally {
      setSeeding(false);
    }
  };

  return (
    <DashboardLayout
      title="Property Overview"
      breadcrumb="PGMate / Owner / Dashboard"
      primaryAction={
        <Link
          to="/owner/rooms"
          className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          Manage Rooms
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Colorful 4-Column KPI Strip */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-indigo-200 bg-gradient-to-br from-white to-indigo-50/70 p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-indigo-700">Total Rooms</p>
                <BedDouble className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.stats.totalRooms}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {data.stats.availableBeds} available beds of {data.stats.totalCapacity}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50/70 p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-emerald-700">Bed Occupancy</p>
                <Users className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.stats.occupancyRate}%
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {data.stats.occupiedBeds} occupied · {data.stats.activeTenants} active tenants
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-white to-amber-50/70 p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-amber-700">Allocations &amp; Vacates</p>
                <BellRing className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.stats.pendingAllocations}
                {(data.stats.vacateRequests || 0) > 0 && (
                  <span className="ml-2 text-sm font-semibold text-red-700">
                    ({data.stats.vacateRequests} vacate req)
                  </span>
                )}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                <Link to="/owner/tenants" className="font-medium text-amber-800 hover:underline">
                  Review tenant requests
                </Link>
              </p>
            </div>

            <div className="rounded-xl border border-red-200 bg-gradient-to-br from-white to-red-50/70 p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-red-700">Active Complaints</p>
                <MessageSquareWarning className="h-4 w-4 text-red-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.stats.openComplaints + data.stats.inProgressComplaints}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {data.stats.openComplaints} open · {data.stats.resolvedComplaints} resolved
              </p>
            </div>
          </section>

          {/* Quick Module Links */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Link
              to="/owner/payments"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">Rent &amp; Follow-ups</p>
                <p className="text-xs text-slate-500">Track dues and send reminders</p>
              </div>
              <span className="text-xs font-semibold text-indigo-600">Open</span>
            </Link>

            <Link
              to="/owner/menu"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/30"
            >
              <div className="flex items-center gap-3">
                <UtensilsCrossed className="h-4 w-4 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Weekly Mess Menu</p>
                  <p className="text-xs text-slate-500">Customize Monday–Sunday meals</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-emerald-700">Edit</span>
            </Link>

            <Link
              to="/owner/location"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5 transition-colors hover:border-amber-300 hover:bg-amber-50/30"
            >
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-red-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">PG Google Map</p>
                  <p className="text-xs text-slate-500">Pin address &amp; directions</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-700">View</span>
            </Link>
          </section>

          {/* PG Sample Photos Strip */}
          {photos.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Image className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-base font-semibold text-slate-900">PG Residence Gallery</h2>
                </div>
                <Link
                  to="/owner/gallery"
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Add or manage photos
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {photos.map((photo) => (
                  <Link
                    key={photo._id}
                    to="/owner/gallery"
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

          {/* Empty Property Onboarding */}
          {data.stats.totalRooms === 0 ? (
            <EmptyState
              title="No rooms configured yet"
              description="Add your PG rooms manually or initialize a sample floor plan with 6 rooms and starter notices to explore the workflow."
              action={
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to="/owner/rooms"
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Add First Room
                  </Link>
                  <button
                    type="button"
                    onClick={handleSeedSample}
                    disabled={seeding}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {seeding ? 'Initializing...' : 'Load Sample Rooms & Notices'}
                  </button>
                </div>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Room Inventory Summary */}
              <section className="rounded-xl border border-slate-200 bg-white lg:col-span-7">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Room Capacity</h2>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Monthly billed capacity: {formatCurrency(data.stats.monthlyRevenuePotential)}
                    </p>
                  </div>
                  <Link
                    to="/owner/rooms"
                    className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    View all
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Room</th>
                        <th className="px-5 py-3">Type</th>
                        <th className="px-5 py-3 text-right">Rent</th>
                        <th className="px-5 py-3 text-right">Beds</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.roomsSummary.map((room) => (
                        <tr key={room._id} className="hover:bg-slate-50">
                          <td className="px-5 py-3 font-mono font-medium text-slate-900 tabular-nums">
                            {room.roomNumber}
                          </td>
                          <td className="px-5 py-3 text-slate-600">{room.roomType}</td>
                          <td className="px-5 py-3 text-right font-mono text-slate-700 tabular-nums">
                            {formatCurrency(room.rent)}
                          </td>
                          <td className="px-5 py-3 text-right font-mono text-slate-700 tabular-nums">
                            {room.occupiedBeds}/{room.capacity}
                          </td>
                          <td className="px-5 py-3">
                            <StatusText value={room.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Recent Complaints & Red Notices */}
              <div className="space-y-6 lg:col-span-5">
                <section className="rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <h2 className="text-base font-semibold text-slate-900">Recent Complaints</h2>
                    <Link
                      to="/owner/complaints"
                      className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      View all
                    </Link>
                  </div>
                  {data.recentComplaints.length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-slate-500">
                      No tenant complaints reported yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {data.recentComplaints.map((c) => (
                        <li key={c._id} className="px-5 py-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900">
                                {c.title}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {c.tenantName}
                                {c.roomNumber ? ` · Room ${c.roomNumber}` : ''}
                                {' · '}
                                {c.priority} priority
                              </p>
                            </div>
                            <StatusText value={c.status} className="text-xs shrink-0" />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="overflow-hidden rounded-xl border border-red-200 bg-white">
                  <div className="flex items-center justify-between bg-red-600 px-5 py-3.5 text-white">
                    <h2 className="text-sm font-bold">Latest Notices</h2>
                    <Link
                      to="/owner/notices"
                      className="text-xs font-semibold text-red-100 hover:text-white"
                    >
                      Manage
                    </Link>
                  </div>
                  {data.recentNotices.length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-slate-500">
                      No notices published yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-red-100">
                      {data.recentNotices.map((notice) => (
                        <li key={notice._id} className="px-5 py-3.5">
                          <p className="text-sm font-semibold text-slate-900">{notice.title}</p>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                            {notice.description}
                          </p>
                          <p className="mt-1.5 font-mono text-[11px] text-red-600 tabular-nums">
                            Posted {formatDate(notice.createdAt)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </DashboardLayout>
  );
};
