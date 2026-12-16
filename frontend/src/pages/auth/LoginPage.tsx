import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Sparkles } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { IS_DEMO_MODE } from '../../config/demo';
import { DEMO_ACCOUNT_HINTS } from '../../demo/demoData';
import { useAuth } from '../../hooks/useAuth';
import { extractApiErrorMessage } from '../../services/api';

const loginFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

interface RedirectState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

export const LoginPage: React.FC = () => {
  const { login, loginDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [demoLoadingId, setDemoLoadingId] = useState<string | null>(null);

  const state = location.state as RedirectState | null;
  const redirectPath = state?.from?.pathname
    ? `${state.from.pathname}${state.from.search ?? ''}`
    : '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setApiError(null);
    try {
      await login(values);
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Invalid email or password.'));
    }
  };

  const handleDemoLogin = async (userId: string) => {
    setApiError(null);
    setDemoLoadingId(userId);
    try {
      await loginDemo(userId);
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Unable to load demo student.'));
    } finally {
      setDemoLoadingId(null);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:py-16">
      <div className="mb-6 text-center">
        <Badge variant="indigo">Welcome Back</Badge>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-900">
          Log in to SkillSwap
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Continue exchanging skills with students across campuses.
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
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            error={errors.email?.message}
            {...register('email')}
          />

          <div>
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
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
            <div className="mt-1.5 flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            size="lg"
            isLoading={isSubmitting}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Log in
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
          <Lock className="h-3.5 w-3.5 text-brand-600" />
          <span>
            {IS_DEMO_MODE
              ? 'Running in browser-local Demo Mode (no backend server required)'
              : 'Protected by bcrypt hashing & JWT authentication'}
          </span>
        </div>

        {IS_DEMO_MODE && (
          <div className="mt-5 rounded-xl border border-brand-200/80 bg-brand-50/50 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-brand-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Instant Demo Student Entry</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Jump directly into a pre-populated student workspace for presentation:
            </p>
            <div className="mt-3 grid gap-2">
              {DEMO_ACCOUNT_HINTS.map((hint, idx) => (
                <Button
                  key={hint.id}
                  type="button"
                  variant={idx === 0 ? 'secondary' : 'outline'}
                  size="sm"
                  className="w-full justify-between"
                  isLoading={demoLoadingId === hint.id}
                  onClick={() => void handleDemoLogin(hint.id)}
                >
                  <span className="truncate font-semibold">{hint.name}</span>
                  <span className="ml-2 hidden text-[11px] font-normal text-slate-500 sm:inline">
                    {hint.roleLabel}
                  </span>
                </Button>
              ))}
            </div>
          </div>
        )}
      </Card>

      <p className="mt-6 text-center text-sm text-slate-600">
        New to SkillSwap?{' '}
        <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
          Create a student account
        </Link>
      </p>
    </div>
  );
};
