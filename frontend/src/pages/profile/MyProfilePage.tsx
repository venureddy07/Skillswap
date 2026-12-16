import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  Mail,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import { StudentProfileCard } from '../../components/profile/StudentProfileCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import { extractApiErrorMessage } from '../../services/api';
import { fetchMyProfile } from '../../services/profile.service';
import { MyProfileData } from '../../types';

interface ProfileLocationState {
  updated?: boolean;
}

export const MyProfilePage: React.FC = () => {
  const location = useLocation();
  const locationState = location.state as ProfileLocationState | null;

  const [profile, setProfile] = useState<MyProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchMyProfile();
      setProfile(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load your profile.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-72 w-full rounded-2xl" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <Card className="p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-navy-900">Could not load profile</h2>
        <p className="mt-1 text-sm text-slate-600">{error ?? 'Profile data is unavailable.'}</p>
        <Button className="mt-5" onClick={loadProfile}>
          Retry
        </Button>
      </Card>
    );
  }

  const completionChecklist = [
    { label: 'Full name', weight: 15, done: Boolean(profile.fullName?.trim()) },
    { label: 'College / University', weight: 15, done: Boolean(profile.college?.trim()) },
    { label: 'Course / Major', weight: 15, done: Boolean(profile.course?.trim()) },
    { label: 'Academic year', weight: 15, done: profile.yearOfStudy >= 1 },
    { label: 'Short bio', weight: 15, done: Boolean(profile.bio?.trim()) },
    { label: 'Availability', weight: 15, done: Boolean(profile.availability?.trim()) },
    { label: 'Profile image URL', weight: 10, done: Boolean(profile.avatarUrl?.trim()) },
  ];

  return (
    <div className="space-y-6">
      {locationState?.updated && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Your student profile has been updated.</span>
        </div>
      )}

      <StudentProfileCard
        profile={profile}
        subtitleBadge={profile.user.role}
        skillsAction={
          <Link to="/my-skills">
            <Button variant="ghost" size="sm" leftIcon={<BookOpen className="h-3.5 w-3.5" />}>
              Manage Skills
            </Button>
          </Link>
        }
        actions={
          <>
            <Link to={`/students/${profile.userId}`}>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ExternalLink className="h-4 w-4" />}
              >
                Public View
              </Button>
            </Link>
            <Link to="/profile/edit">
              <Button size="sm" leftIcon={<Pencil className="h-4 w-4" />}>
                Edit Profile
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-base font-bold text-navy-900">Account Details</h2>
          <p className="mt-1 text-xs text-slate-500">
            Private account details visible only to you.
          </p>

          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
              <dt className="flex items-center gap-2 text-slate-600">
                <Mail className="h-4 w-4 text-brand-600" />
                Email
              </dt>
              <dd className="font-semibold text-navy-900">{profile.user.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
              <dt className="flex items-center gap-2 text-slate-600">
                <ShieldCheck className="h-4 w-4 text-brand-600" />
                Account Status
              </dt>
              <dd>
                <Badge variant={profile.user.emailVerified ? 'emerald' : 'slate'}>
                  {profile.user.emailVerified ? 'Verified Student' : 'Active Student'}
                </Badge>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-600">Member Since</dt>
              <dd className="font-medium text-navy-800">
                {new Date(profile.user.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900">Profile Completion Breakdown</h2>
              <p className="mt-1 text-xs text-slate-500">
                Complete your profile so peers know your background and availability.
              </p>
            </div>
            <Badge variant={profile.profileCompletion === 100 ? 'emerald' : 'violet'}>
              {profile.profileCompletion}%
            </Badge>
          </div>

          <ul className="mt-4 space-y-2.5">
            {completionChecklist.map((item) => (
              <li key={item.label} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2.5 text-navy-800">
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-300" />
                  )}
                  <span className={item.done ? 'font-medium' : 'text-slate-500'}>
                    {item.label}
                  </span>
                </span>
                <span
                  className={`text-xs font-semibold ${
                    item.done ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  +{item.weight}%
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};
