import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, CheckCircle2, Save } from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Skeleton } from '../../components/ui/Skeleton';
import { Textarea } from '../../components/ui/Textarea';
import { useAuth } from '../../hooks/useAuth';
import { extractApiErrorMessage } from '../../services/api';
import { fetchMyProfile, updateMyProfile } from '../../services/profile.service';
import { ACADEMIC_YEAR_OPTIONS } from '../../utils/constants';

const editProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must be at most 100 characters'),
  college: z
    .string()
    .trim()
    .min(2, 'College or university is required')
    .max(150, 'College name must be at most 150 characters'),
  course: z
    .string()
    .trim()
    .min(2, 'Course or major is required')
    .max(120, 'Course name must be at most 120 characters'),
  yearOfStudy: z.coerce
    .number({ invalid_type_error: 'Please select your academic year' })
    .int('Academic year must be a whole number')
    .min(1, 'Academic year must be between 1 and 8')
    .max(8, 'Academic year must be between 1 and 8'),
  bio: z.string().trim().max(1000, 'Bio must be 1000 characters or fewer'),
  availability: z
    .string()
    .trim()
    .max(250, 'Availability must be 250 characters or fewer'),
  avatarUrl: z
    .string()
    .trim()
    .max(500, 'Profile image URL must be 500 characters or fewer')
    .refine(
      (value) => {
        if (!value) return true;
        try {
          const parsed = new URL(value);
          return parsed.protocol === 'http:' || parsed.protocol === 'https:';
        } catch {
          return false;
        }
      },
      { message: 'Enter a valid http:// or https:// image URL, or leave blank' }
    ),
});

type EditProfileFormValues = z.infer<typeof editProfileSchema>;

export const EditProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [isFetching, setIsFetching] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      fullName: '',
      college: '',
      course: '',
      yearOfStudy: 1,
      bio: '',
      availability: '',
      avatarUrl: '',
    },
  });

  const watchedName = watch('fullName');
  const watchedAvatarUrl = watch('avatarUrl');

  useEffect(() => {
    let active = true;

    const loadCurrentProfile = async () => {
      setIsFetching(true);
      setLoadError(null);
      try {
        const profile = await fetchMyProfile();
        if (active) {
          reset({
            fullName: profile.fullName,
            college: profile.college,
            course: profile.course,
            yearOfStudy: profile.yearOfStudy,
            bio: profile.bio ?? '',
            availability: profile.availability ?? '',
            avatarUrl: profile.avatarUrl ?? '',
          });
        }
      } catch (err) {
        if (active) {
          setLoadError(extractApiErrorMessage(err, 'Unable to load your profile for editing.'));
        }
      } finally {
        if (active) {
          setIsFetching(false);
        }
      }
    };

    void loadCurrentProfile();
    return () => {
      active = false;
    };
  }, [reset]);

  const onSubmit = async (values: EditProfileFormValues) => {
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      await updateMyProfile({
        fullName: values.fullName,
        college: values.college,
        course: values.course,
        yearOfStudy: values.yearOfStudy,
        bio: values.bio.trim() ? values.bio.trim() : null,
        availability: values.availability.trim() ? values.availability.trim() : null,
        avatarUrl: values.avatarUrl.trim() ? values.avatarUrl.trim() : null,
      });

      await refreshUser();
      setSubmitSuccess('Profile saved successfully.');
      navigate('/profile', { replace: true, state: { updated: true } });
    } catch (err) {
      setSubmitError(extractApiErrorMessage(err, 'Unable to save your profile changes.'));
    }
  };

  if (isFetching) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-52" />
        <Skeleton className="h-[520px] w-full rounded-2xl" />
      </div>
    );
  }

  if (loadError) {
    return (
      <Card className="mx-auto max-w-2xl p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-lg font-bold text-navy-900">Unable to load profile</h2>
        <p className="mt-1 text-sm text-slate-600">{loadError}</p>
        <Link to="/profile" className="mt-5 inline-block">
          <Button variant="outline">Back to Profile</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="indigo">Student Profile</Badge>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900">
            Edit Profile
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep your academic information, bio, and availability up to date.
          </p>
        </div>

        <Link to="/profile">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Profile
          </Button>
        </Link>
      </div>

      <Card className="p-6 sm:p-8">
        {submitError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {submitSuccess && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{submitSuccess}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          {/* Avatar URL + Live Preview */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <Avatar
              name={watchedName || 'Student'}
              src={watchedAvatarUrl || null}
              size="lg"
              className="ring-2 ring-brand-100"
            />
            <div className="flex-1">
              <Input
                label="Profile image URL (optional)"
                type="url"
                placeholder="https://example.com/avatar.jpg"
                hint="Provide an https:// image URL or leave blank to use your initials avatar."
                error={errors.avatarUrl?.message}
                {...register('avatarUrl')}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              type="text"
              placeholder="Aarav Mehta"
              error={errors.fullName?.message}
              {...register('fullName')}
            />

            <Select
              label="Academic year"
              options={ACADEMIC_YEAR_OPTIONS}
              error={errors.yearOfStudy?.message}
              {...register('yearOfStudy', { valueAsNumber: true })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="College / University"
              type="text"
              placeholder="National Institute of Technology"
              error={errors.college?.message}
              {...register('college')}
            />

            <Input
              label="Course / Major"
              type="text"
              placeholder="B.Tech Computer Science"
              error={errors.course?.message}
              {...register('course')}
            />
          </div>

          <Input
            label="Availability"
            type="text"
            placeholder="e.g., Weekday evenings & Saturday mornings"
            hint="Let peers know when you are typically free for skill exchange sessions."
            error={errors.availability?.message}
            {...register('availability')}
          />

          <Textarea
            label="Short bio"
            rows={4}
            placeholder="Tell fellow students about your academic background, what you enjoy building or learning, and how you like to collaborate."
            error={errors.bio?.message}
            {...register('bio')}
          />

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/profile')}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
