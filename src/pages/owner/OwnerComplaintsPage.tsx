import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatusText } from '../../components/StatusText';
import { EmptyState } from '../../components/EmptyState';
import { complaintService } from '../../services/pgmate.service';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import type { ComplaintItem, ComplaintStatus } from '../../types';

const STATUS_TABS = ['All', 'Open', 'In Progress', 'Resolved'] as const;
const PRIORITY_OPTIONS = ['All', 'High', 'Medium', 'Low'] as const;

export const OwnerComplaintsPage: React.FC = () => {
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await complaintService.getAll({
        status: statusFilter,
        priority: priorityFilter,
      });
      setComplaints(list);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch complaints.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleStatusChange = async (id: string, nextStatus: ComplaintStatus) => {
    setUpdatingId(id);
    setError('');
    try {
      await complaintService.updateStatus(id, nextStatus);
      await loadComplaints();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to update complaint status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await complaintService.remove(id);
      await loadComplaints();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to delete complaint.'));
    }
  };

  return (
    <DashboardLayout
      title="Complaints Queue"
      breadcrumb="PGMate / Owner / Complaints"
    >
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Filter Bar */}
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

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          aria-label="Filter by priority"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-teal-700 focus:outline-none sm:w-44"
        >
          {PRIORITY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'All' ? 'All Priorities' : `${opt} Priority`}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No complaints found"
          description="Tenant maintenance requests and complaints will appear here for triage and resolution."
        />
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <article
              key={c._id}
              className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {c.tenantDetails?.name || 'Resident'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {c.roomDetails ? `Room ${c.roomDetails.roomNumber}` : 'Unassigned Room'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <StatusText value={c.priority} className="text-xs" />
                    <span>Priority</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatDate(c.createdAt)}</span>
                  </div>

                  <h3 className="mt-2 text-base font-semibold text-slate-900">{c.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{c.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <StatusText value={c.status} className="mr-2" />

                  {c.status === 'Open' && (
                    <button
                      type="button"
                      disabled={updatingId === c._id}
                      onClick={() => handleStatusChange(c._id, 'In Progress')}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Start Progress
                    </button>
                  )}

                  {c.status !== 'Resolved' && (
                    <button
                      type="button"
                      disabled={updatingId === c._id}
                      onClick={() => handleStatusChange(c._id, 'Resolved')}
                      className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap"
                    >
                      Mark Resolved
                    </button>
                  )}

                  {c.status === 'Resolved' && (
                    <button
                      type="button"
                      disabled={updatingId === c._id}
                      onClick={() => handleStatusChange(c._id, 'Open')}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Reopen
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(c._id)}
                    title="Delete complaint"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
