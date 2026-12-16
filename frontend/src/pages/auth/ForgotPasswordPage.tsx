import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Info, KeyRound, Mail } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid student email address'),
});

type ForgotFormValues = z.infer<typeof forgotSchema>;

export const ForgotPasswordPage: React.FC = () => {
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = (values: ForgotFormValues) => {
    setSubmittedEmail(values.email);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <Card className="p-6 sm:p-8">
        <Badge variant="indigo">Account Recovery</Badge>
        <div className="mt-3 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-navy-900">
              Forgot Password
            </h1>
            <p className="text-xs text-slate-500">Guidance for resetting your SkillSwap password</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <Input
            label="Student Email"
            type="email"
            placeholder="you@university.edu"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />

          <Button type="submit" className="w-full" leftIcon={<Mail className="h-4 w-4" />}>
            Check Recovery Options
          </Button>
        </form>

        {submittedEmail && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50/60 p-4 text-xs leading-relaxed text-navy-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            <div>
              <p className="font-semibold text-navy-900">
                Automated email reset is not configured in this deployment.
              </p>
              <p className="mt-1 text-slate-600">
                No email was dispatched to <span className="font-medium">{submittedEmail}</span>.
                If you are already signed in on another device, update your password inside{' '}
                <span className="font-semibold">Settings &rarr; Change Password</span> (which
                immediately revokes older sessions), or contact your campus SkillSwap administrator
                to issue a manual credential reset.
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4">
          <Link to="/login">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Login
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default ForgotPasswordPage;
