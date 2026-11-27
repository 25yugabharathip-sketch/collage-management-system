import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  PlusCircle,
  Users,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

interface AdminShellProps {
  title: string;
  breadcrumb: string;
  actions?: ReactNode;
  children: ReactNode;
}

export default function AdminShell({ title, breadcrumb, actions, children }: AdminShellProps) {
  const { profile, user } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 rounded-2xl bg-[#0B132B] text-white p-4 border border-slate-800">
          <div className="px-3 py-2.5 border-b border-slate-800">
            <p className="text-xs font-medium text-blue-300">Administrator Console</p>
            <p className="mt-0.5 text-sm font-semibold text-white truncate">
              {profile?.fullName || user?.displayName || user?.email}
            </p>
          </div>

          <nav className="mt-4 space-y-1" aria-label="Admin navigation">
            <NavLink to="/admin" end className={linkClass}>
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span>Overview</span>
            </NavLink>
            <NavLink to="/admin/events" className={linkClass}>
              <CalendarDays className="h-4 w-4 shrink-0" />
              <span>Manage Events</span>
            </NavLink>
            <NavLink to="/admin/events/new" className={linkClass}>
              <PlusCircle className="h-4 w-4 shrink-0" />
              <span>Create Event</span>
            </NavLink>
            <NavLink to="/admin/participants" className={linkClass}>
              <Users className="h-4 w-4 shrink-0" />
              <span>Participants</span>
            </NavLink>
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Link to="/admin" className="hover:text-slate-800">
                  Admin
                </Link>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="text-slate-900">{breadcrumb}</span>
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 tracking-tight">
                {title}
              </h1>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
