import React, { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { EmptyState } from '../../components/EmptyState';
import { noticeService } from '../../services/pgmate.service';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import type { NoticeItem } from '../../types';

export const TenantNoticesPage: React.FC = () => {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const list = await noticeService.getAll();
        setNotices(list);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load notice board.'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <DashboardLayout
      title="Notice Board"
      breadcrumb="PGMate / Tenant / Notices"
    >
      <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-600 px-5 py-4 text-white">
        <div className="flex items-center gap-3">
          <Megaphone className="h-5 w-5 shrink-0" />
          <div>
            <h2 className="text-base font-bold">PG Announcements &amp; Notices</h2>
            <p className="text-xs text-red-100">
              Important updates from management regarding maintenance, rent, and house rules.
            </p>
          </div>
        </div>
        <span className="font-mono text-sm font-semibold tabular-nums">
          {notices.length} notices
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
          title="No notices yet"
          description="Announcements and maintenance updates posted by the PG owner will appear here."
        />
      ) : (
        <div className="space-y-4">
          {notices.map((notice) => (
            <article key={notice._id} className="rounded-xl border border-red-200 bg-white p-5">
              <p className="font-mono text-xs font-medium text-red-600 tabular-nums">
                Posted {formatDate(notice.createdAt)}
              </p>
              <h3 className="mt-1.5 text-base font-bold text-slate-900">{notice.title}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {notice.description}
              </p>
            </article>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
