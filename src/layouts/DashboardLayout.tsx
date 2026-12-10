import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BedDouble,
  Users,
  MessageSquareWarning,
  Megaphone,
  UserCircle,
  LogOut,
  Menu,
  X,
  Image,
  UtensilsCrossed,
  IndianRupee,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { noticeService } from '../services/pgmate.service';
import type { NoticeItem } from '../types';

interface DashboardLayoutProps {
  title: string;
  breadcrumb: string;
  primaryAction?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  breadcrumb,
  primaryAction,
  children,
}) => {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notices, setNotices] = useState<NoticeItem[]>([]);

  const isOwner = user?.role === 'owner';
  const noticesPath = isOwner ? '/owner/notices' : '/tenant/notices';

  const loadNotices = useCallback(async () => {
    try {
      const list = await noticeService.getAll();
      setNotices(list);
    } catch {
      // Keep ticker resilient if notices fail transiently
    }
  }, []);

  useEffect(() => {
    loadNotices();
    const handler = () => loadNotices();
    window.addEventListener('pgmate-notices-updated', handler);
    return () => window.removeEventListener('pgmate-notices-updated', handler);
  }, [loadNotices]);

  const navItems = isOwner
    ? [
        { to: '/owner/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/owner/rooms', label: 'Rooms', icon: BedDouble },
        { to: '/owner/tenants', label: 'Tenants', icon: Users },
        { to: '/owner/payments', label: 'Rent & Follow-ups', icon: IndianRupee },
        { to: '/owner/complaints', label: 'Complaints', icon: MessageSquareWarning },
        { to: '/owner/notices', label: 'Notice Board', icon: Megaphone, isNotice: true },
        { to: '/owner/menu', label: 'Mess Menu', icon: UtensilsCrossed },
        { to: '/owner/gallery', label: 'PG Photos', icon: Image },
        { to: '/owner/location', label: 'Google Map', icon: MapPin },
        { to: '/owner/profile', label: 'Profile', icon: UserCircle },
      ]
    : [
        { to: '/tenant/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/tenant/room', label: 'My Room', icon: BedDouble },
        { to: '/tenant/payments', label: 'Rent & Dues', icon: IndianRupee },
        { to: '/tenant/complaints', label: 'Complaints', icon: MessageSquareWarning },
        { to: '/tenant/notices', label: 'Notice Board', icon: Megaphone, isNotice: true },
        { to: '/tenant/menu', label: 'Mess Menu', icon: UtensilsCrossed },
        { to: '/tenant/gallery', label: 'PG Photos', icon: Image },
        { to: '/tenant/location', label: 'Locate PG & Apply', icon: MapPin },
        { to: '/tenant/profile', label: 'Profile', icon: UserCircle },
      ];

  const tickerText =
    notices.length > 0
      ? notices.map((n) => `${n.title}: ${n.description}`).join('   •   ')
      : 'Welcome to PGMate! No active notices posted yet — check back here for urgent PG announcements.';

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onItemClick}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? item.isNotice
                    ? 'bg-red-600 text-white'
                    : 'bg-indigo-600 text-white'
                  : item.isNotice
                  ? 'text-red-300 hover:bg-red-950/60 hover:text-red-200'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:bg-slate-900 lg:text-slate-100">
        <div className="flex h-16 items-center border-b border-slate-800 px-6">
          <span className="bg-gradient-to-r from-indigo-400 to-teal-300 bg-clip-text text-xl font-bold tracking-tight text-transparent whitespace-nowrap">
            PGMate
          </span>
        </div>

        {renderNavLinks()}

        <div className="border-t border-slate-800 p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <p className="truncate text-xs text-slate-400">
              {isOwner ? 'Property Owner' : 'PG Resident'} · {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-slate-900 text-slate-100">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <span className="bg-gradient-to-r from-indigo-400 to-teal-300 bg-clip-text text-xl font-bold tracking-tight text-transparent">
                PGMate
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            <div className="border-t border-slate-800 p-4">
              <p className="mb-2 truncate px-2 text-sm font-medium text-white">{user?.name}</p>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-indigo-600">{breadcrumb}</p>
              <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                {title}
              </h1>
            </div>
          </div>

          {primaryAction && <div className="shrink-0">{primaryAction}</div>}
        </header>

        {/* Red Scrolling Notice Board Ticker */}
        <Link
          to={noticesPath}
          aria-label="Notice Board announcements"
          className="notice-marquee-container flex items-center overflow-hidden bg-red-600 text-white transition-colors hover:bg-red-700"
        >
          <div className="flex shrink-0 items-center gap-2 bg-red-700 px-3.5 py-2 text-xs font-bold tracking-wide uppercase">
            <Megaphone className="h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-nowrap">Notice Board</span>
          </div>
          <div className="min-w-0 flex-1 overflow-hidden py-2">
            <div className="notice-marquee-track text-xs font-medium sm:text-sm">
              <span className="px-6 whitespace-nowrap">{tickerText}</span>
              <span className="px-6 whitespace-nowrap" aria-hidden="true">
                {tickerText}
              </span>
            </div>
          </div>
        </Link>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
};
