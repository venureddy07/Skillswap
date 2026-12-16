import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, LogOut, Menu, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';

export const PublicLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    navigate('/');
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-navy-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-navy-900">
              Skill<span className="text-brand-600">Swap</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="text-sm font-medium text-navy-700 hover:text-brand-600"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('categories')}
              className="text-sm font-medium text-navy-700 hover:text-brand-600"
            >
              Categories
            </button>
            <NavLink
              to="/explore"
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-brand-600' : 'text-navy-700 hover:text-brand-600'
                }`
              }
            >
              Explore Skills
            </NavLink>
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-brand-600' : 'text-navy-700 hover:text-brand-600'
                }`
              }
            >
              Student App
            </NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard">
                  <Button variant="secondary" size="sm">
                    {user?.profile?.fullName ? `${user.profile.fullName.split(' ')[0]}'s Dashboard` : 'Dashboard'}
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  leftIcon={<LogOut className="h-4 w-4" />}
                >
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Join SkillSwap
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl p-2 text-navy-700 hover:bg-slate-100 md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-navy-700 hover:bg-slate-50"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('categories')}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-navy-700 hover:bg-slate-50"
              >
                Categories
              </button>
              <Link
                to="/explore"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-navy-700 hover:bg-slate-50"
              >
                Explore Skills
              </Link>
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-navy-700 hover:bg-slate-50"
              >
                Student App
              </Link>
              <div className="mt-2 flex gap-2 border-t border-slate-100 pt-3">
                {isAuthenticated ? (
                  <>
                    <Link to="/dashboard" className="flex-1" onClick={() => setMobileOpen(false)}>
                      <Button variant="secondary" className="w-full" size="sm">
                        Dashboard
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      className="flex-1"
                      size="sm"
                      onClick={handleLogout}
                      leftIcon={<LogOut className="h-4 w-4" />}
                    >
                      Log out
                    </Button>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full" size="sm">
                        Log in
                      </Button>
                    </Link>
                    <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" className="w-full" size="sm">
                        Join SkillSwap
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-600 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-bold text-navy-900">SkillSwap</span>
            <span>·</span>
            <span>Learn Something. Teach Something. Grow Together.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/explore" className="hover:text-brand-600">
              Explore
            </Link>
            <Link to="/matches" className="hover:text-brand-600">
              Matching
            </Link>
            <Link to="/register" className="hover:text-brand-600">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
