import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Megaphone } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Modal } from '../../components/Modal';
import { EmptyState } from '../../components/EmptyState';
import { noticeService } from '../../services/pgmate.service';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import type { NoticeItem } from '../../types';

export const OwnerNoticesPage: React.FC = () => {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NoticeItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadNotices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await noticeService.getAll();
      setNotices(list);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load notices.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  const notifyTickerRefresh = () => {
    window.dispatchEvent(new CustomEvent('pgmate-notices-updated'));
  };

  const openCreateModal = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (notice: NoticeItem) => {
    setEditing(notice);
    setTitle(notice.title);
    setDescription(notice.description);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await noticeService.update(editing._id, {
          title: title.trim(),
          description: description.trim(),
        });
      } else {
        await noticeService.create({
          title: title.trim(),
          description: description.trim(),
        });
      }
      setModalOpen(false);
      await loadNotices();
      notifyTickerRefresh();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Unable to publish notice.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await noticeService.remove(id);
      await loadNotices();
      notifyTickerRefresh();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to delete notice.'));
    }
  };

  return (
    <DashboardLayout
      title="Notice Board"
      breadcrumb="PGMate / Owner / Notices"
      primaryAction={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Post Notice</span>
        </button>
      }
    >
      {/* Red Notice Board Banner */}
      <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-600 px-5 py-4 text-white">
        <div className="flex items-center gap-3">
          <Megaphone className="h-5 w-5 shrink-0" />
          <div>
            <h2 className="text-base font-bold">Live PG Notice Board</h2>
            <p className="text-xs text-red-100">
              All notices posted here scroll automatically across the top red announcement bar for
              every resident.
            </p>
          </div>
        </div>
        <span className="font-mono text-sm font-semibold tabular-nums">
          {notices.length} active
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-xl border border-red-200 bg-white" />
      ) : notices.length === 0 ? (
        <EmptyState
          title="No notices published yet"
          description="Share house rules, maintenance schedules, or rent reminders directly with all PG residents."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Post First Notice
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {notices.map((notice) => (
            <article
              key={notice._id}
              className="rounded-xl border border-red-200 bg-white p-5 transition-colors hover:border-red-300"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs font-medium text-red-600 tabular-nums">
                    Published {formatDate(notice.createdAt)}
                  </p>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">{notice.title}</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {notice.description}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(notice)}
                    title="Edit notice"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(notice._id)}
                    title="Delete notice"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Notice' : 'Publish New Notice'}
        subtitle="Visible immediately in the red scrolling notice ticker and resident notice board."
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Title</label>
            <input
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Water tank maintenance schedule"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-red-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Description</label>
            <textarea
              required
              minLength={5}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write the full announcement details for residents..."
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-red-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
