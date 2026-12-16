import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Compass,
  Inbox,
  MessageSquare,
  Pencil,
  RefreshCw,
  Repeat,
  Send,
  Settings,
  Sparkles,
  Star,
  User,
} from 'lucide-react';
import { ReviewModal, ReviewTargetExchange } from '../components/reviews/ReviewModal';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { extractApiErrorMessage } from '../services/api';
import { fetchDashboardSummary } from '../services/dashboard.service';
import { DashboardSummaryData } from '../types';
import { formatAcademicYear } from '../utils/constants';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const profile = user?.profile;
  const fullName = profile?.fullName ?? user?.email ?? 'Student';
  const firstName = fullName.split(/\s+/)[0] || 'Student';
  const completion = Math.min(100, Math.max(0, profile?.profileCompletion ?? 0));

  const [summary, setSummary] = useState<DashboardSummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewTarget, setReviewTarget] = useState<ReviewTargetExchange | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load dashboard activity.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const counts = summary?.counts;

  const statCards = [
    {
      label: 'Received Requests',
      value: isLoading ? '—' : String(counts?.receivedRequestsPending ?? 0),
      subtext: isLoading ? 'Loading...' : `${counts?.receivedRequestsTotal ?? 0} total incoming`,
      to: '/exchange-requests?tab=received',
      icon: Inbox,
      tone: 'bg-brand-50 text-brand-600',
    },
    {
      label: 'Sent Requests',
      value: isLoading ? '—' : String(counts?.sentRequestsPending ?? 0),
      subtext: isLoading ? 'Loading...' : `${counts?.sentRequestsTotal ?? 0} total outgoing`,
      to: '/exchange-requests?tab=sent',
      icon: Send,
      tone: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Active Exchanges',
      value: isLoading ? '—' : String(counts?.activeExchanges ?? 0),
      subtext: isLoading ? 'Loading...' : `${counts?.completedExchanges ?? 0} completed`,
      to: '/exchanges',
      icon: Repeat,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Average Rating',
      value: isLoading
        ? '—'
        : counts?.averageRating !== null && counts?.averageRating !== undefined
        ? counts.averageRating.toFixed(1)
        : 'New',
      subtext: isLoading ? 'Loading...' : `${counts?.reviewsReceived ?? 0} reviews received`,
      to: '/reviews',
      icon: Star,
      tone: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome & Profile Completion Banner */}
      <Card className="overflow-hidden border-brand-100 bg-gradient-to-br from-brand-50/70 via-white to-violet-50/60">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <Badge variant="indigo">Student Dashboard</Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="max-w-2xl text-sm text-slate-600">
              {profile
                ? `${profile.course} · ${formatAcademicYear(profile.yearOfStudy)} at ${profile.college}`
                : 'Complete your student profile and skills to unlock stronger peer matches.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/matches">
              <Button size="sm" leftIcon={<Sparkles className="h-4 w-4" />}>
                Find Matches
              </Button>
            </Link>
            <Link to="/my-skills">
              <Button size="sm" variant="secondary" leftIcon={<BookOpen className="h-4 w-4" />}>
                My Skills
              </Button>
            </Link>
            <Link to="/explore">
              <Button size="sm" variant="outline" leftIcon={<Compass className="h-4 w-4" />}>
                Explore Skills
              </Button>
            </Link>
            <Link to="/profile">
              <Button size="sm" variant="outline" leftIcon={<User className="h-4 w-4" />}>
                Profile
              </Button>
            </Link>
          </div>
        </div>

        {/* Profile Completion Strip */}
        <div className="mt-5 rounded-xl border border-brand-100/80 bg-white/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-navy-900">
                Profile Completion: <span className="text-brand-600">{completion}%</span>
              </p>
              <p className="text-xs text-slate-500">
                {completion === 100
                  ? 'All core student profile fields are filled out and ready for matching.'
                  : 'Add missing details like your bio, avatar, or study availability to reach 100%.'}
              </p>
            </div>
            <Link
              to="/profile/edit"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </Link>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 to-violet-500 transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>
        </div>
      </Card>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadDashboard()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Live Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} to={stat.to} className="group block">
              <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-brand-200 group-hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                      {stat.label}
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-navy-900">{stat.value}</p>
                    <p className="mt-1 text-xs text-slate-500">{stat.subtext}</p>
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Pending Review Opportunities */}
      {!isLoading && summary && summary.pendingReviews.length > 0 && (
        <Card className="border-amber-200/80 bg-amber-50/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy-900">Pending Review Opportunities</h2>
                <p className="text-xs text-slate-600">
                  Share peer feedback for completed exchanges you haven&apos;t reviewed yet.
                </p>
              </div>
            </div>
            <Link
              to="/reviews"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View All Reviews
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {summary.pendingReviews.map((item) => (
              <div
                key={item.exchangeId}
                className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200/80 bg-white p-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={item.partner.fullName} src={item.partner.avatarUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-navy-900">
                      {item.partner.fullName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {item.youTaught} &harr; {item.youLearned}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() =>
                    setReviewTarget({
                      exchangeId: item.exchangeId,
                      partnerName: item.partner.fullName,
                      skillsLabel: `${item.youTaught} ↔ ${item.youLearned}`,
                    })
                  }
                  leftIcon={<Star className="h-3.5 w-3.5" />}
                >
                  Leave Review
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Main Content Grid: Recent Exchanges, Recent Notifications, Snapshot & Quick Links */}
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Exchange Activity */}
        <Card className="min-w-0 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">Recent Exchange Activity</h2>
              <p className="text-xs text-slate-500">
                Your latest active, completed, and updated skill exchanges.
              </p>
            </div>
            <Link
              to="/exchanges"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              My Exchanges
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {isLoading ? (
              <>
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </>
            ) : !summary || summary.recentExchanges.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
                <p className="text-sm font-semibold text-navy-900">No exchanges yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Browse intelligent matches and send a peer exchange request to get started.
                </p>
                <Link to="/matches" className="mt-3 inline-block">
                  <Button size="sm" leftIcon={<Sparkles className="h-4 w-4" />}>
                    View Matches
                  </Button>
                </Link>
              </div>
            ) : (
              summary.recentExchanges.map((ex) => {
                const statusVariant =
                  ex.status === 'COMPLETED'
                    ? 'emerald'
                    : ex.status === 'ACTIVE'
                    ? 'indigo'
                    : 'slate';
                return (
                  <Link
                    key={ex.id}
                    to={`/exchanges/${ex.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 transition hover:border-brand-200 hover:bg-white"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={ex.partner.fullName} src={ex.partner.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-navy-900">
                          {ex.partner.fullName}
                        </p>
                        <p className="truncate text-xs text-slate-600">
                          Teach: <span className="font-medium">{ex.youTeach}</span> · Learn:{' '}
                          <span className="font-medium">{ex.youLearn}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <Badge variant={statusVariant}>{ex.status}</Badge>
                      <span className="hidden text-xs text-slate-400 sm:inline">
                        {new Date(ex.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </Card>

        {/* Quick Links & Snapshot */}
        <div className="min-w-0 space-y-6">
          <Card className="min-w-0">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-navy-900">Quick Actions</h2>
              <Badge variant="slate">{counts?.completedExchanges ?? 0} completed</Badge>
            </div>

            <div className="mt-4 grid gap-2.5">
              <Link
                to="/messages"
                className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-sm font-semibold text-navy-900 transition hover:border-brand-200 hover:bg-brand-50/40"
              >
                <span className="flex items-center gap-2.5">
                  <MessageSquare className="h-4 w-4 text-brand-600" />
                  Messages
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
              <Link
                to="/reviews"
                className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-sm font-semibold text-navy-900 transition hover:border-brand-200 hover:bg-brand-50/40"
              >
                <span className="flex items-center gap-2.5">
                  <Star className="h-4 w-4 text-amber-500" />
                  Reviews &amp; Ratings
                </span>
                <span className="text-xs text-slate-500">
                  {counts?.reviewsReceived ?? 0} received
                </span>
              </Link>
              <Link
                to="/notifications"
                className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-sm font-semibold text-navy-900 transition hover:border-brand-200 hover:bg-brand-50/40"
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 text-brand-600" />
                  Notifications
                </span>
                {(counts?.unreadNotifications ?? 0) > 0 && (
                  <Badge variant="indigo">{counts?.unreadNotifications} unread</Badge>
                )}
              </Link>
              <Link
                to="/settings"
                className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-sm font-semibold text-navy-900 transition hover:border-brand-200 hover:bg-brand-50/40"
              >
                <span className="flex items-center gap-2.5">
                  <Settings className="h-4 w-4 text-slate-600" />
                  Account Settings
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            </div>
          </Card>

          <Card className="min-w-0">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-navy-900">Recent Notifications</h2>
              <Link
                to="/notifications"
                className="text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                All
              </Link>
            </div>

            <div className="mt-3 space-y-2.5">
              {isLoading ? (
                <>
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                </>
              ) : !summary || summary.recentNotifications.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  You&apos;re all caught up — no recent notifications.
                </p>
              ) : (
                summary.recentNotifications.map((item) => (
                  <Link
                    key={item.id}
                    to={item.linkUrl || '/notifications'}
                    className={`block rounded-xl border p-3 transition ${
                      item.isRead
                        ? 'border-slate-100 bg-slate-50/40 hover:bg-white'
                        : 'border-brand-200 bg-brand-50/50 hover:bg-brand-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-navy-900">{item.title}</p>
                      {!item.isRead && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{item.body}</p>
                  </Link>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Student Profile Snapshot */}
      <Card className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={fullName} src={profile?.avatarUrl} size="md" />
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-navy-900">{fullName}</h2>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/profile">
              <Button size="sm" variant="secondary" leftIcon={<User className="h-3.5 w-3.5" />}>
                View Profile
              </Button>
            </Link>
            <Link to="/profile/edit">
              <Button size="sm" variant="outline" leftIcon={<Pencil className="h-3.5 w-3.5" />}>
                Edit Profile
              </Button>
            </Link>
          </div>
        </div>

        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-500">College / University</dt>
            <dd className="mt-0.5 font-medium text-navy-900">{profile?.college ?? 'Not set'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Course / Major</dt>
            <dd className="mt-0.5 font-medium text-navy-900">{profile?.course ?? 'Not set'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Academic Year</dt>
            <dd className="mt-0.5 font-medium text-navy-900">
              {profile ? formatAcademicYear(profile.yearOfStudy) : 'Not set'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Completed Exchanges</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-navy-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {counts?.completedExchanges ?? 0}
            </dd>
          </div>
        </dl>
      </Card>

      <ReviewModal
        isOpen={Boolean(reviewTarget)}
        target={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onSuccess={() => {
          void loadDashboard();
        }}
      />
    </div>
  );
};
