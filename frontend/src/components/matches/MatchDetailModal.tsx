import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  BookOpen,
  Clock,
  GraduationCap,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { MatchDetail } from '../../types';
import { formatAcademicYear, formatProficiencyLevel } from '../../utils/constants';

interface MatchDetailModalProps {
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  match: MatchDetail | null;
  onClose: () => void;
  onRequestExchange?: (match: MatchDetail) => void;
}

export const MatchDetailModal: React.FC<MatchDetailModalProps> = ({
  isOpen,
  isLoading,
  error,
  match,
  onClose,
  onRequestExchange,
}) => {
  if (!isOpen) return null;

  const renderScoreBar = (label: string, score: number, maxScore: number, detail: string) => {
    const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    return (
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-navy-900">{label}</span>
          <span className="font-bold text-brand-600">
            {score} / {maxScore} pts
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-violet"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">{detail}</p>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-detail-modal-title"
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 id="match-detail-modal-title" className="text-xl font-extrabold text-navy-900">
              Match Compatibility Breakdown
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-700"
            aria-label="Close match details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isLoading ? (
          <div className="mt-6 space-y-4">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : match ? (
          <div className="mt-6 space-y-6">
            {/* Candidate Summary */}
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <Avatar
                  name={match.candidate.fullName}
                  src={match.candidate.avatarUrl}
                  size="lg"
                />
                <div>
                  <h3 className="text-base font-bold text-navy-900">{match.candidate.fullName}</h3>
                  <p className="text-xs text-slate-600">
                    {match.candidate.college} · {match.candidate.course} ·{' '}
                    {formatAcademicYear(match.candidate.yearOfStudy)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="indigo">{match.matchScore}% Match</Badge>
                    {match.matchType === 'RECIPROCAL' ? (
                      <Badge variant="emerald">
                        <ArrowLeftRight className="h-3 w-3" />
                        Reciprocal Match
                      </Badge>
                    ) : (
                      <Badge variant="blue">One-Way Match</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/students/${match.candidate.userId}`} onClick={onClose}>
                  <Button size="sm" variant="outline" leftIcon={<User className="h-4 w-4" />}>
                    View Profile
                  </Button>
                </Link>
                {onRequestExchange && (
                  <Button
                    size="sm"
                    onClick={() => {
                      onClose();
                      onRequestExchange(match);
                    }}
                    leftIcon={<Send className="h-4 w-4" />}
                  >
                    Request Exchange
                  </Button>
                )}
              </div>
            </div>

            {/* Match Explanation */}
            <div className="rounded-xl border border-brand-200/70 bg-brand-50/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                Why This Match Was Recommended
              </p>
              <p className="mt-1.5 text-sm font-medium text-navy-900">{match.explanation}</p>
            </div>

            {/* Score Breakdown */}
            {match.scoreBreakdown && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Transparent Score Breakdown (Max 100 Points)
                </h3>
                {renderScoreBar(
                  match.scoreBreakdown.skillCompatibility.label,
                  match.scoreBreakdown.skillCompatibility.score,
                  match.scoreBreakdown.skillCompatibility.maxScore,
                  match.scoreBreakdown.skillCompatibility.isReciprocal
                    ? 'Full 60 points awarded because both students can teach at least one skill the other wants to learn.'
                    : 'One-way compatibility receives a lower base score (25–30 pts) so reciprocal matches rank higher.'
                )}
                {renderScoreBar(
                  `Proficiency Compatibility (${match.scoreBreakdown.proficiencyCompatibility.status})`,
                  match.scoreBreakdown.proficiencyCompatibility.score,
                  match.scoreBreakdown.proficiencyCompatibility.maxScore,
                  match.scoreBreakdown.proficiencyCompatibility.summary
                )}
                {renderScoreBar(
                  `Availability Compatibility (${match.scoreBreakdown.availabilityCompatibility.status})`,
                  match.scoreBreakdown.availabilityCompatibility.score,
                  match.scoreBreakdown.availabilityCompatibility.maxScore,
                  match.scoreBreakdown.availabilityCompatibility.summary
                )}
              </div>
            )}

            {/* Skill Pairs */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-800">
                  <GraduationCap className="h-4 w-4 text-brand-600" />
                  They Can Teach You ({match.canTeachMe.length})
                </h3>
                {match.canTeachMe.length === 0 ? (
                  <p className="mt-2 text-xs italic text-slate-400">No matching skills yet.</p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {match.canTeachMe.map((pair) => (
                      <li key={pair.skillId} className="rounded-lg bg-slate-50 p-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-navy-900">{pair.skillName}</span>
                          <Badge variant="indigo">
                            {pair.teacherProficiency
                              ? formatProficiencyLevel(pair.teacherProficiency)
                              : 'Unknown'}
                          </Badge>
                        </div>
                        {pair.teacherDescription && (
                          <p className="mt-1 text-slate-600">{pair.teacherDescription}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-800">
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  You Can Teach Them ({match.iCanTeachThem.length})
                </h3>
                {match.iCanTeachThem.length === 0 ? (
                  <p className="mt-2 text-xs italic text-slate-400">No matching skills yet.</p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {match.iCanTeachThem.map((pair) => (
                      <li key={pair.skillId} className="rounded-lg bg-slate-50 p-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-navy-900">{pair.skillName}</span>
                          <Badge variant="blue">
                            {pair.teacherProficiency
                              ? formatProficiencyLevel(pair.teacherProficiency)
                              : 'Unknown'}
                          </Badge>
                        </div>
                        {pair.learnerDescription && (
                          <p className="mt-1 text-slate-600">Their goal: {pair.learnerDescription}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Candidate Availability */}
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Clock className="h-4 w-4 text-brand-600" />
              <span>
                Candidate Availability:{' '}
                <strong className="text-navy-900">
                  {match.candidate.availability || 'Not specified (Unknown)'}
                </strong>
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
