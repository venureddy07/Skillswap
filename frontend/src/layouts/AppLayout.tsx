import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Repeat,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import { IS_DEMO_MODE } from '../config/demo';
import { cn } from '../utils/cn';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { useRealtime } from '../hooks/useRealtime';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const primaryNav: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-skills', label: 'My Skills', icon: BookOpen },
  { to: '/explore', label: 'Explore Skills', icon: Compass },
  { to: '/matches', label: 'Recommended Matches', icon: Sparkles },
  { to: '/exchange-requests', label: 'Exchange Requests', icon: Send },
  { to: '/exchanges', label: 'My Exchanges', icon: Repeat },
  { to: '/messages', label: 'Messages', icon: MessageSquare },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/reviews', label: 'Reviews', icon: Star },
];

const accountNav: NavItem[] = [
  { to: '/profile', label: 'My Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);
  const { user, logout, resetDemo } = useAuth();
  const { unreadNotificationsCount } = useRealtime();
  const navigate = useNavigate();

  const handleResetDemo = async () => {
    setResettingDemo(true);
    try {
      await resetDemo();
      navigate('/dashboard', { replace: true });
      window.location.reload();
    } finally {
      setResettingDemo(false);
    }
  };

  const displayName = user?.profile?.fullName ?? user?.email ?? 'Student Account';
  const collegeLabel = user?.profile?.college ?? 'Peer-to-Peer Student Learning Workspace';

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const renderLinks = (items: NavItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-brand-50 text-brand-700'
                : 'text-navy-700 hover:bg-slate-100 hover:text-navy-900'
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className="flex-1">{item.label}</span>
          {item.to === '/notifications' && unreadNotificationsCount > 0 && (
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-600 px-1.5 text-[11px] font-bold text-white">
              {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
            </span>
          )}
        </NavLink>
      );
    });

  return (
    <div className="flex min-h-screen bg-slate-50 text-navy-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-navy-900">
              Skill<span className="text-brand-600">Swap</span>
            </span>
          </Link>
        </div>

        <div className="flex flex-1 flex-col justify-between overflow-y-auto p-4">
          <nav className="space-y-1">{renderLinks(primaryNav)}</nav>
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-2 px-3.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Account
            </p>
            <nav className="space-y-1">{renderLinks(accountNav)}</nav>
            <div className="mt-4 pt-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                onClick={handleLogout}
                isLoading={loggingOut}
                leftIcon={<LogOut className="h-4 w-4" />}
              >
                Log out
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-900/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <Link to="/" className="flex items-center gap-2" onClick={() => setSidebarOpen(false)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <ArrowLeftRight className="h-4 w-4" />
                </div>
                <span className="font-extrabold text-navy-900">
                  Skill<span className="text-brand-600">Swap</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-1 flex-col justify-between overflow-y-auto p-4">
              <nav className="space-y-1">{renderLinks(primaryNav)}</nav>
              <div className="mt-6 border-t border-slate-100 pt-4">
                <nav className="space-y-1">{renderLinks(accountNav)}</nav>
                <div className="mt-4 pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={handleLogout}
                    isLoading={loggingOut}
                    leftIcon={<LogOut className="h-4 w-4" />}
                  >
                    Log out
                  </Button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex rounded-xl p-2 text-navy-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-sm font-medium text-slate-500">{collegeLabel}</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {IS_DEMO_MODE && (
              <div className="flex items-center gap-1.5">
                <span className="hidden rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 md:inline-flex">
                  Demo Mode
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleResetDemo()}
                  isLoading={resettingDemo}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  title="Reset demo sample data to initial state"
                >
                  <span className="hidden sm:inline">Reset Demo</span>
                </Button>
              </div>
            )}
            <Link
              to="/notifications"
              className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadNotificationsCount > 0 && (
                <span
                  data-testid="notification-bell-count"
                  className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white"
                >
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              )}
            </Link>
            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2.5 hover:bg-slate-100"
            >
              <Avatar name={displayName} src={user?.profile?.avatarUrl} size="sm" />
              <span className="hidden text-sm font-semibold text-navy-800 sm:inline">
                {displayName}
              </span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              className="hidden text-slate-600 hover:text-rose-600 sm:inline-flex"
              onClick={handleLogout}
              isLoading={loggingOut}
              aria-label="Log out"
              leftIcon={<LogOut className="h-4 w-4" />}
            >
              Log out
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
