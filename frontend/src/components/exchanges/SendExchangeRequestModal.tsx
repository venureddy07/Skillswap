import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Send,
  X,
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Skeleton } from '../ui/Skeleton';
import { Textarea } from '../ui/Textarea';
import { extractApiErrorMessage } from '../../services/api';
import { createExchangeRequest } from '../../services/exchange.service';
import { fetchPublicProfile } from '../../services/profile.service';
import { fetchMySkills } from '../../services/skill.service';
import { UserSkillEntry } from '../../types';
import { formatAcademicYear, formatProficiencyLevel } from '../../utils/constants';

const requestSchema = z
  .object({
    skillOfferedId: z.string().uuid('Please select a skill you can teach'),
    skillRequestedId: z.string().uuid('Please select a skill you want to learn'),
    message: z
      .string()
      .trim()
      .min(5, 'Please write a short introductory message (at least 5 characters)')
      .max(1000, 'Message must be 1000 characters or fewer'),
  })
  .refine((data) => data.skillOfferedId !== data.skillRequestedId, {
    message: 'Offered skill and requested skill must be different',
    path: ['skillRequestedId'],
  });

type RequestFormValues = z.infer<typeof requestSchema>;

export interface RecipientPreview {
  userId: string;
  fullName: string;
  avatarUrl?: string | null;
  college: string;
  course: string;
  yearOfStudy: number;
}

interface SendExchangeRequestModalProps {
  isOpen: boolean;
  recipient: RecipientPreview | null;
  defaultOfferedSkillId?: string;
  defaultRequestedSkillId?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SendExchangeRequestModal: React.FC<SendExchangeRequestModalProps> = ({
  isOpen,
  recipient,
  defaultOfferedSkillId,
  defaultRequestedSkillId,
  onClose,
  onSuccess,
}) => {
  const [myTeachSkills, setMyTeachSkills] = useState<UserSkillEntry[]>([]);
  const [recipientTeachSkills, setRecipientTeachSkills] = useState<UserSkillEntry[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmStep, setConfirmStep] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      skillOfferedId: '',
      skillRequestedId: '',
      message: '',
    },
  });

  const watchedOfferedId = watch('skillOfferedId');
  const watchedRequestedId = watch('skillRequestedId');
  const watchedMessage = watch('message');

  useEffect(() => {
    if (!isOpen || !recipient) return;

    let active = true;
    setLoadingOptions(true);
    setLoadError(null);
    setSubmitError(null);
    setConfirmStep(false);
    setSentSuccess(false);

    const loadSkills = async () => {
      try {
        const [mySkillsData, recipientProfile] = await Promise.all([
          fetchMySkills(),
          fetchPublicProfile(recipient.userId),
        ]);

        if (!active) return;

        const myOffered = mySkillsData.offered;
        const theirOffered = (recipientProfile.skills ?? []).filter((s) => s.type === 'TEACH');

        setMyTeachSkills(myOffered);
        setRecipientTeachSkills(theirOffered);

        const initialOffered =
          defaultOfferedSkillId && myOffered.some((s) => s.skillId === defaultOfferedSkillId)
            ? defaultOfferedSkillId
            : (myOffered[0]?.skillId ?? '');

        const initialRequested =
          defaultRequestedSkillId &&
          theirOffered.some((s) => s.skillId === defaultRequestedSkillId)
            ? defaultRequestedSkillId
            : (theirOffered.find((s) => s.skillId !== initialOffered)?.skillId ??
              theirOffered[0]?.skillId ??
              '');

        reset({
          skillOfferedId: initialOffered,
          skillRequestedId: initialRequested,
          message: '',
        });
      } catch (err) {
        if (active) {
          setLoadError(extractApiErrorMessage(err, 'Unable to load skills for exchange proposal.'));
        }
      } finally {
        if (active) {
          setLoadingOptions(false);
        }
      }
    };

    void loadSkills();
    return () => {
      active = false;
    };
  }, [isOpen, recipient, defaultOfferedSkillId, defaultRequestedSkillId, reset]);

  if (!isOpen || !recipient) return null;

  const myOfferedOptions = myTeachSkills.map((entry) => ({
    value: entry.skillId,
    label: `${entry.skill.name} (${formatProficiencyLevel(entry.proficiency)})`,
  }));

  const recipientOfferedOptions = recipientTeachSkills.map((entry) => ({
    value: entry.skillId,
    label: `${entry.skill.name} (${formatProficiencyLevel(entry.proficiency)})`,
  }));

  const selectedOfferedSkill = myTeachSkills.find((s) => s.skillId === watchedOfferedId);
  const selectedRequestedSkill = recipientTeachSkills.find(
    (s) => s.skillId === watchedRequestedId
  );

  const handleReviewClick = async () => {
    setSubmitError(null);
    const valid = await trigger();
    if (valid) {
      setConfirmStep(true);
    }
  };

  const onSubmit = async (values: RequestFormValues) => {
    setSubmitError(null);
    try {
      await createExchangeRequest({
        receiverId: recipient.userId,
        skillOfferedId: values.skillOfferedId,
        skillRequestedId: values.skillRequestedId,
        message: values.message,
      });
      setSentSuccess(true);
      onSuccess?.();
    } catch (err) {
      setSubmitError(extractApiErrorMessage(err, 'Unable to send exchange request.'));
      setConfirmStep(false);
    }
  };

  const cannotProposeReason =
    !loadingOptions && !loadError
      ? myTeachSkills.length === 0
        ? 'You need at least one skill under "Skills I Can Teach" before proposing an exchange.'
        : recipientTeachSkills.length === 0
          ? `${recipient.fullName} does not currently list any teaching skills to request.`
          : null
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-request-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Badge variant="indigo">Skill Exchange Proposal</Badge>
            <h2 id="send-request-modal-title" className="mt-2 text-xl font-extrabold text-navy-900">
              Request an Exchange
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-700"
            aria-label="Close exchange request modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Recipient Summary */}
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
          <Avatar name={recipient.fullName} src={recipient.avatarUrl} size="md" />
          <div>
            <p className="text-sm font-bold text-navy-900">{recipient.fullName}</p>
            <p className="text-xs text-slate-600">
              {recipient.college} · {recipient.course} · {formatAcademicYear(recipient.yearOfStudy)}
            </p>
          </div>
        </div>

        {loadingOptions ? (
          <div className="mt-5 space-y-3">
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ) : loadError ? (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {loadError}
          </div>
        ) : sentSuccess ? (
          <div className="mt-6 space-y-5">
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold">Exchange request sent!</p>
                <p className="mt-1">
                  Your proposal to teach{' '}
                  <strong>{selectedOfferedSkill?.skill.name}</strong> and learn{' '}
                  <strong>{selectedRequestedSkill?.skill.name}</strong> has been sent to{' '}
                  {recipient.fullName}.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Link to="/exchange-requests" onClick={onClose}>
                <Button>View Sent Requests</Button>
              </Link>
            </div>
          </div>
        ) : cannotProposeReason ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{cannotProposeReason}</span>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              {myTeachSkills.length === 0 && (
                <Link to="/my-skills" onClick={onClose}>
                  <Button>Add Teaching Skill</Button>
                </Link>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {!confirmStep ? (
              <>
                <Select
                  label="Skill You Will Teach"
                  options={myOfferedOptions}
                  placeholder="Select a skill you teach"
                  error={errors.skillOfferedId?.message}
                  {...register('skillOfferedId')}
                />

                <Select
                  label={`Skill You Want to Learn from ${recipient.fullName.split(' ')[0]}`}
                  options={recipientOfferedOptions}
                  placeholder="Select a skill they teach"
                  error={errors.skillRequestedId?.message}
                  {...register('skillRequestedId')}
                />

                <Textarea
                  label="Introductory Message"
                  rows={3}
                  placeholder="Introduce yourself, mention your goals, and suggest how you would like to collaborate..."
                  error={errors.message?.message}
                  {...register('message')}
                />

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <Button type="button" variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button type="button" onClick={() => void handleReviewClick()}>
                    Review Proposal
                  </Button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-brand-200/80 bg-brand-50/60 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                    Confirm Exchange Proposal
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-navy-900">
                    <Badge variant="indigo">You teach: {selectedOfferedSkill?.skill.name}</Badge>
                    <ArrowLeftRight className="h-4 w-4 text-brand-600" />
                    <Badge variant="blue">You learn: {selectedRequestedSkill?.skill.name}</Badge>
                  </div>
                  <p className="mt-3 text-xs text-slate-600">
                    Message to {recipient.fullName}:
                  </p>
                  <p className="mt-1 whitespace-pre-line rounded-lg bg-white p-2.5 text-xs text-navy-800">
                    {watchedMessage}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmStep(false)}
                    disabled={isSubmitting}
                  >
                    Back to Edit
                  </Button>
                  <Button
                    type="submit"
                    isLoading={isSubmitting}
                    leftIcon={<Send className="h-4 w-4" />}
                  >
                    Confirm &amp; Send Request
                  </Button>
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
