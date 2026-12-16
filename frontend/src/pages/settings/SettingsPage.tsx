import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Save,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import { extractApiErrorMessage } from '../../services/api';
import {
  changePassword,
  fetchSettings,
  updateSettings,
} from '../../services/settings.service';
import { AvailabilitySlotKey, StudentSettingsData } from '../../types';

const TIMEZONE_OPTIONS = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (Eastern Time)' },
  { value: 'America/Chicago', label: 'America/Chicago (Central Time)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (Pacific Time)' },
  { value: 'Europe/London', label: 'Europe/London (GMT / BST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST)' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AEST)' },
];

const AVAILABILITY_SLOT_OPTIONS: Array<{ value: AvailabilitySlotKey; label: string }> = [
  { value: 'WEEKDAY_MORNING', label: 'Weekday Mornings' },
  { value: 'WEEKDAY_AFTERNOON', label: 'Weekday Afternoons' },
  { value: 'WEEKDAY_EVENING', label: 'Weekday Evenings' },
  { value: 'WEEKEND_MORNING', label: 'Weekend Mornings' },
  { value: 'WEEKEND_AFTERNOON', label: 'Weekend Afternoons' },
  { value: 'WEEKEND_EVENING', label: 'Weekend Evenings' },
];

const passwordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters long')
      .max(100, 'New password must be at most 100 characters long')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmNewPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'New passwords do not match',
    path: ['confirmNewPassword'],
  });

type PasswordFormValues = z.infer<typeof passwordFormSchema>;

export const SettingsPage: React.FC = () => {
  const { logout, rotateSessionToken } = useAuth();
  const navigate = useNavigate();

  const [settings, setSettings] = useState<StudentSettingsData | null>(null);
  const [timezone, setTimezone] = useState('UTC');
  const [selectedSlots, setSelectedSlots] = useState<AvailabilitySlotKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [prefsSuccess, setPrefsSuccess] = useState<string | null>(null);

  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const {
    register,
    handleSubmit,
    reset: resetPasswordForm,
    formState: { errors: pwErrors, isSubmitting: savingPassword },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchSettings();
      setSettings(data);
      setTimezone(data.preferences.timezone);
      setSelectedSlots(data.preferences.availabilitySlots);
    } catch (err) {
      setLoadError(extractApiErrorMessage(err, 'Unable to load account settings.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const toggleSlot = (slot: AvailabilitySlotKey) => {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((item) => item !== slot) : [...prev, slot]
    );
    setPrefsSuccess(null);
    setPrefsError(null);
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    setPrefsError(null);
    setPrefsSuccess(null);

    try {
      const updated = await updateSettings({
        timezone,
        availabilitySlots: selectedSlots,
      });
      setSettings(updated);
      setTimezone(updated.preferences.timezone);
      setSelectedSlots(updated.preferences.availabilitySlots);
      setPrefsSuccess('Preferences saved and persisted.');
    } catch (err) {
      setPrefsError(extractApiErrorMessage(err, 'Unable to update preferences.'));
    } finally {
      setSavingPrefs(false);
    }
  };

  const onChangePassword = async (values: PasswordFormValues) => {
    setPwError(null);
    setPwSuccess(null);

    try {
      const result = await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      if (result?.token) {
        rotateSessionToken(result.token);
      }
      setPwSuccess(
        'Password updated and previous sessions revoked. Use your new password next time you log in.'
      );
      resetPasswordForm();
    } catch (err) {
      setPwError(extractApiErrorMessage(err, 'Unable to update password.'));
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (loadError || !settings) {
    return (
      <Card className="mx-auto max-w-2xl p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-lg font-bold text-navy-900">Unable to load settings</h2>
        <p className="mt-1 text-sm text-slate-600">{loadError ?? 'Settings unavailable.'}</p>
        <Button className="mt-5" onClick={() => void loadSettings()}>
          Retry
        </Button>
      </Card>
    );
  }

  const timezoneOptions = TIMEZONE_OPTIONS.some((t) => t.value === timezone)
    ? TIMEZONE_OPTIONS
    : [{ value: timezone, label: timezone }, ...TIMEZONE_OPTIONS];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="indigo">Account &amp; Security</Badge>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review account status, update schedule preferences, and manage your password.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/profile/edit">
            <Button variant="outline" size="sm" leftIcon={<User className="h-4 w-4" />}>
              Edit Profile
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="text-rose-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            isLoading={loggingOut}
            onClick={() => void handleLogout()}
            leftIcon={<LogOut className="h-4 w-4" />}
          >
            Log out
          </Button>
        </div>
      </div>

      {/* Account Information & Status */}
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy-900">Account Information</h2>
              <p className="text-xs text-slate-500">
                Read-only identity and status details for your SkillSwap account.
              </p>
            </div>
          </div>

          <Badge variant={settings.account.isActive ? 'emerald' : 'rose'}>
            {settings.account.isActive ? 'Active Account' : 'Inactive'}
          </Badge>
        </div>

        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
            <dt className="text-xs text-slate-500">Email Address</dt>
            <dd className="mt-1 font-semibold text-navy-900">{settings.account.email}</dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
            <dt className="text-xs text-slate-500">Role &amp; Verification</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2">
              <Badge variant="indigo">{settings.account.role}</Badge>
              <Badge variant={settings.account.emailVerified ? 'emerald' : 'slate'}>
                {settings.account.emailVerified ? 'Email Verified' : 'Standard Student'}
              </Badge>
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
            <dt className="text-xs text-slate-500">Member Since</dt>
            <dd className="mt-1 font-medium text-navy-900">
              {new Date(settings.account.createdAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
            <dt className="text-xs text-slate-500">Last Login</dt>
            <dd className="mt-1 font-medium text-navy-900">
              {settings.account.lastLoginAt
                ? new Date(settings.account.lastLoginAt).toLocaleString()
                : 'Current session'}
            </dd>
          </div>
        </dl>
      </Card>

      {/* Schedule & Timezone Preferences */}
      <Card>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900">Schedule &amp; Matching Preferences</h2>
            <p className="text-xs text-slate-500">
              Your timezone and preferred availability windows are stored in PostgreSQL and used by
              the matching engine.
            </p>
          </div>
        </div>

        {prefsError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{prefsError}</span>
          </div>
        )}

        {prefsSuccess && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{prefsSuccess}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSavePreferences(e)} className="mt-5 space-y-5">
          <Select
            label="Preferred Timezone"
            options={timezoneOptions}
            value={timezone}
            onChange={(e) => {
              setTimezone(e.target.value);
              setPrefsSuccess(null);
            }}
          />

          <div className="space-y-2">
            <span className="block text-sm font-medium text-navy-800">
              Preferred Exchange Time Windows
            </span>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {AVAILABILITY_SLOT_OPTIONS.map((slot) => {
                const checked = selectedSlots.includes(slot.value);
                return (
                  <label
                    key={slot.value}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                      checked
                        ? 'border-brand-600 bg-brand-50/80 font-semibold text-brand-700'
                        : 'border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSlot(slot.value)}
                      className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{slot.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <Link
              to="/notifications"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-600"
            >
              <Bell className="h-3.5 w-3.5" />
              In-app notifications are managed in the Notifications Centre
            </Link>
            <Button type="submit" isLoading={savingPrefs} leftIcon={<Save className="h-4 w-4" />}>
              Save Preferences
            </Button>
          </div>
        </form>
      </Card>

      {/* Change Password */}
      <Card>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900">Change Password</h2>
            <p className="text-xs text-slate-500">
              Verify your current password before setting a new one.
            </p>
          </div>
        </div>

        {pwError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{pwError}</span>
          </div>
        )}

        {pwSuccess && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{pwSuccess}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onChangePassword)} className="mt-5 space-y-4" noValidate>
          <Input
            label="Current password"
            type={showCurrentPw ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter current password"
            error={pwErrors.currentPassword?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setShowCurrentPw((p) => !p)}
                className="rounded-lg p-1 text-slate-400 hover:text-navy-700"
                aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
              >
                {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            {...register('currentPassword')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New password"
              type={showNewPw ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Enter new strong password"
              hint="8+ chars with uppercase, lowercase & a number"
              error={pwErrors.newPassword?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowNewPw((p) => !p)}
                  className="rounded-lg p-1 text-slate-400 hover:text-navy-700"
                  aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                >
                  {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...register('newPassword')}
            />

            <Input
              label="Confirm new password"
              type={showConfirmPw ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter new password"
              error={pwErrors.confirmNewPassword?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((p) => !p)}
                  className="rounded-lg p-1 text-slate-400 hover:text-navy-700"
                  aria-label={showConfirmPw ? 'Hide confirm new password' : 'Show confirm new password'}
                >
                  {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...register('confirmNewPassword')}
            />
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <Button type="submit" isLoading={savingPassword} leftIcon={<Lock className="h-4 w-4" />}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
