import React from 'react';
import { BookOpen, Building2, Calendar, Clock, GraduationCap } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { StudentProfileSummary } from '../../types';
import { formatAcademicYear, formatProficiencyLevel } from '../../utils/constants';

interface StudentProfileCardProps {
  profile: StudentProfileSummary;
  actions?: React.ReactNode;
  skillsAction?: React.ReactNode;
  showCompletion?: boolean;
  subtitleBadge?: string;
}

export const StudentProfileCard: React.FC<StudentProfileCardProps> = ({
  profile,
  actions,
  skillsAction,
  showCompletion = true,
  subtitleBadge,
}) => {
  const completion = Math.min(100, Math.max(0, profile.profileCompletion ?? 0));
  const offeredSkills = (profile.skills ?? []).filter((item) => item.type === 'TEACH');
  const wantedSkills = (profile.skills ?? []).filter((item) => item.type === 'LEARN');

  return (
    <Card className="overflow-hidden p-0">
      <div className="h-24 bg-gradient-to-r from-brand-600 via-brand-500 to-brand-violet" />

      <div className="px-6 pb-6 sm:px-8 sm:pb-8">
        <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <Avatar
              name={profile.fullName}
              src={profile.avatarUrl}
              size="xl"
              className="ring-4 ring-white shadow-sm"
            />
            <div className="pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">
                  {profile.fullName}
                </h1>
                {subtitleBadge && <Badge variant="indigo">{subtitleBadge}</Badge>}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-brand-600" />
                  {profile.college}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-brand-600" />
                  {profile.course}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-brand-600" />
                  {formatAcademicYear(profile.yearOfStudy)}
                </span>
              </p>
            </div>
          </div>

          {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </div>

        {showCompletion && (
          <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-navy-800">Profile Completion</span>
              <span className="font-bold text-brand-600">{completion}%</span>
            </div>
            <div
              className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
              role="progressbar"
              aria-valuenow={completion}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completion percentage"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-violet transition-all duration-300"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              About
            </h2>
            {profile.bio ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-navy-700">
                {profile.bio}
              </p>
            ) : (
              <p className="mt-2 text-sm italic text-slate-400">
                No bio added yet. Share your background, interests, and what motivates your learning.
              </p>
            )}
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
            <div>
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Clock className="h-3.5 w-3.5 text-brand-600" />
                Availability
              </h2>
              {profile.availability ? (
                <p className="mt-1.5 text-sm font-medium text-navy-800">{profile.availability}</p>
              ) : (
                <p className="mt-1.5 text-sm italic text-slate-400">Not specified yet</p>
              )}
            </div>

            {profile.createdAt && (
              <div className="border-t border-slate-200/70 pt-3">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-brand-600" />
                  Joined
                </h2>
                <p className="mt-1 text-sm font-medium text-navy-800">
                  {new Date(profile.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Skills Summary */}
        {profile.skills !== undefined && (
          <div className="mt-6 border-t border-slate-100 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Skills Summary
              </h2>
              {skillsAction}
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-navy-800">
                  <GraduationCap className="h-4 w-4 text-brand-600" />
                  Skills Offered ({offeredSkills.length})
                </p>
                {offeredSkills.length === 0 ? (
                  <p className="mt-2 text-xs italic text-slate-400">
                    No teaching skills listed yet.
                  </p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {offeredSkills.map((entry) => (
                      <Badge key={entry.id} variant="indigo">
                        {entry.skill.name} · {formatProficiencyLevel(entry.proficiency)}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-navy-800">
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  Skills Wanted ({wantedSkills.length})
                </p>
                {wantedSkills.length === 0 ? (
                  <p className="mt-2 text-xs italic text-slate-400">
                    No learning goals listed yet.
                  </p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {wantedSkills.map((entry) => (
                      <Badge key={entry.id} variant="blue">
                        {entry.skill.name} · {formatProficiencyLevel(entry.proficiency)}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
