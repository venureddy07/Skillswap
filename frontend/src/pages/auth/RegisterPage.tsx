import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowRight, Eye, EyeOff, GraduationCap } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../hooks/useAuth';
import { extractApiErrorMessage } from '../../services/api';
import { ACADEMIC_YEAR_OPTIONS } from '../../utils/constants';

const registerFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name must be at most 100 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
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
      .int()
      .min(1, 'Please select a valid academic year')
      .max(8, 'Please select a valid academic year'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerFormSchema>;

interface RedirectState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

export const RegisterPage: React.FC = () => {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const state = location.state as RedirectState | null;
  const redirectPath = state?.from?.pathname
    ? `${state.from.pathname}${state.from.search ?? ''}`
    : '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      fullName: '',
      email: '',
      college: '',
      course: '',
      yearOfStudy: 1,
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setApiError(null);
    try {
      await registerAccount({
        fullName: values.fullName,
        email: values.email,
        college: values.college,
        course: values.course,
        yearOfStudy: values.yearOfStudy,
        password: values.password,
      });
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setApiError(
        extractApiErrorMessage(error, 'Unable to create your account. Please try again.')
      );
    }
  };

  return (
    <div className="mx-auto flex max-w-xl flex-col justify-center px-4 py-10 sm:py-14">
      <div className="mb-6 text-center">
        <Badge variant="violet">Join SkillSwap</Badge>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-900">
          Create your student account
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Set up your academic profile and start trading skills with peers.
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        {apiError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Mehta"
              error={errors.fullName?.message}
              {...register('fullName')}
            />

            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="aarav@university.edu"
              error={errors.email?.message}
              {...register('email')}
            />
          </div>

          <Input
            label="College / University"
            type="text"
            placeholder="National Institute of Technology"
            error={errors.college?.message}
            {...register('college')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Course / Major"
              type="text"
              placeholder="B.Tech Computer Science"
              error={errors.course?.message}
              {...register('course')}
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
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Create a strong password"
              hint="8+ chars with uppercase, lowercase & a number"
              error={errors.password?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="rounded-lg p-1 text-slate-400 hover:text-navy-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...register('password')}
            />

            <Input
              label="Confirm password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              error={errors.confirmPassword?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="rounded-lg p-1 text-slate-400 hover:text-navy-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              {...register('confirmPassword')}
            />
          </div>

          <Button
            type="submit"
            className="mt-2 w-full"
            size="lg"
            isLoading={isSubmitting}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Create Student Account
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
          <GraduationCap className="h-4 w-4 text-brand-600" />
          <span>Free peer-to-peer student learning community</span>
        </div>
      </Card>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Log in
        </Link>
      </p>
    </div>
  );
};
