import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  GraduationCap,
  Info,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import {
  RecipientPreview,
  SendExchangeRequestModal,
} from '../../components/exchanges/SendExchangeRequestModal';
import { MatchDetailModal } from '../../components/matches/MatchDetailModal';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { extractApiErrorMessage } from '../../services/api';
import { fetchMatchDetails, fetchRecommendedMatches } from '../../services/match.service';
import { MatchDetail, MatchesListResponseData, MatchFilterType } from '../../types';
import { formatAcademicYear, formatProficiencyLevel } from '../../utils/constants';

export const MatchesPage: React.FC = () => {
  const [filterType, setFilterType] = useState<MatchFilterType>('ALL');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MatchesListResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Match detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<MatchDetail | null>(null);

  // Send exchange request modal
  const [requestTarget, setRequestTarget] = useState<{
    recipient: RecipientPreview;
    offeredId?: string;
    requestedId?: string;
  } | null>(null);

  const loadMatches = useCallback(async (type: MatchFilterType, currentPage: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchRecommendedMatches({ type, page: currentPage, limit: 9 });
      setData(result);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load recommended matches.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMatches(filterType, page);
  }, [filterType, page, loadMatches]);

  const handleFilterChange = (nextType: MatchFilterType) => {
    setFilterType(nextType);
    setPage(1);
  };

  const handleOpenDetails = async (userId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setSelectedMatch(null);
    try {
      const detail = await fetchMatchDetails(userId);
      setSelectedMatch(detail);
    } catch (err) {
      setDetailError(extractApiErrorMessage(err, 'Unable to load match breakdown.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const getAvailabilityBadge = (
    status: 'COMPATIBLE' | 'NO_OVERLAP' | 'UNKNOWN',
    score: number
  ) => {
    if (status === 'COMPATIBLE') {
      return <Badge variant="emerald">Schedule Compatible ({score}/20)</Badge>;
    }
    if (status === 'NO_OVERLAP') {
      return <Badge variant="amber">No Overlap (0/20)</Badge>;
    }
    return <Badge variant="slate">Availability Unknown</Badge>;
  };

  const getProficiencyBadge = (
    status: 'STRONG' | 'MODERATE' | 'LIMITED' | 'UNKNOWN',
    score: number
  ) => {
    if (status === 'STRONG') {
      return <Badge variant="indigo">Strong Fit ({score}/20)</Badge>;
    }
    if (status === 'MODERATE') {
      return <Badge variant="blue">Moderate Fit ({score}/20)</Badge>;
    }
    if (status === 'LIMITED') {
      return <Badge variant="amber">Limited Fit ({score}/20)</Badge>;
    }
    return <Badge variant="slate">Proficiency Unknown</Badge>;
  };

  const filterTabs: Array<{ value: MatchFilterType; label: string; count?: number }> = [
    { value: 'ALL', label: 'All Matches', count: data?.summary.totalMatches },
    { value: 'RECIPROCAL', label: 'Reciprocal', count: data?.summary.reciprocalCount },
    { value: 'ONE_WAY', label: 'One-Way', count: data?.summary.oneWayCount },
  ];

  const hasNoSkillsYet =
    data &&
    data.currentUserSkillCounts.teachCount === 0 &&
    data.currentUserSkillCounts.learnCount === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="violet">Rule-Based Matching Engine</Badge>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            Recommended Matches
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Transparent peer recommendations ranked by reciprocal skill compatibility, proficiency,
            and schedule overlap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/my-skills">
            <Button variant="outline" size="sm" leftIcon={<BookOpen className="h-4 w-4" />}>
              Update My Skills
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {filterTabs.map((tab) => {
          const active = filterType === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => handleFilterChange(tab.value)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all ${
                active
                  ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-xs'
                  : 'border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadMatches(filterType, page)}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-72 rounded-2xl" />
          ))}
        </div>
      ) : !data || data.matches.length === 0 ? (
        hasNoSkillsYet ? (
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="Add your skills to discover matches"
            description="List at least one skill you can teach or want to learn so SkillSwap can match you with compatible peers."
            action={
              <Link to="/my-skills">
                <Button size="sm" leftIcon={<BookOpen className="h-4 w-4" />}>
                  Go to My Skills
                </Button>
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title={
              filterType === 'ALL'
                ? 'No compatible matches found yet'
                : `No ${filterType === 'RECIPROCAL' ? 'reciprocal' : 'one-way'} matches found`
            }
            description={
              filterType !== 'ALL'
                ? 'Try viewing All Matches or adding more skills to widen your exchange options.'
                : 'Add additional teaching or learning skills on My Skills to unlock more peer matches.'
            }
            action={
              filterType !== 'ALL' ? (
                <Button variant="outline" size="sm" onClick={() => handleFilterChange('ALL')}>
                  Show All Matches
                </Button>
              ) : (
                <Link to="/my-skills">
                  <Button size="sm">Manage My Skills</Button>
                </Link>
              )
            }
          />
        )
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            {data.matches.map((match) => (
              <Card key={match.candidate.userId} className="flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  {/* Top Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <Avatar
                        name={match.candidate.fullName}
                        src={match.candidate.avatarUrl}
                        size="lg"
                      />
                      <div>
                        <h2 className="text-lg font-bold text-navy-900">
                          {match.candidate.fullName}
                        </h2>
                        <p className="text-xs text-slate-600">
                          {match.candidate.college} · {match.candidate.course} ·{' '}
                          {formatAcademicYear(match.candidate.yearOfStudy)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <Badge variant="indigo" className="px-3 py-1 text-sm font-extrabold">
                        {match.matchScore}% Match
                      </Badge>
                      {match.matchType === 'RECIPROCAL' ? (
                        <Badge variant="emerald">
                          <ArrowLeftRight className="h-3 w-3" />
                          Reciprocal
                        </Badge>
                      ) : (
                        <Badge variant="blue">One-Way</Badge>
                      )}
                    </div>
                  </div>

                  {/* Explanation */}
                  <div className="rounded-xl border border-brand-200/70 bg-brand-50/60 p-3.5 text-sm font-medium text-navy-800">
                    {match.explanation}
                  </div>

                  {/* Matched Skills */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-navy-800">
                        <GraduationCap className="h-3.5 w-3.5 text-brand-600" />
                        Can Teach You
                      </p>
                      {match.canTeachMe.length === 0 ? (
                        <p className="mt-1.5 text-xs italic text-slate-400">None</p>
                      ) : (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {match.canTeachMe.map((pair) => (
                            <Badge key={pair.skillId} variant="indigo">
                              {pair.skillName}
                              {pair.teacherProficiency
                                ? ` · ${formatProficiencyLevel(pair.teacherProficiency)}`
                                : ''}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-navy-800">
                        <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                        You Can Teach Them
                      </p>
                      {match.iCanTeachThem.length === 0 ? (
                        <p className="mt-1.5 text-xs italic text-slate-400">None</p>
                      ) : (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {match.iCanTeachThem.map((pair) => (
                            <Badge key={pair.skillId} variant="blue">
                              {pair.skillName}
                              {pair.teacherProficiency
                                ? ` · ${formatProficiencyLevel(pair.teacherProficiency)}`
                                : ''}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Compatibility Signals */}
                  <div className="flex flex-wrap items-center gap-2">
                    {getProficiencyBadge(
                      match.scoreBreakdown.proficiencyCompatibility.status,
                      match.scoreBreakdown.proficiencyCompatibility.score
                    )}
                    {getAvailabilityBadge(
                      match.scoreBreakdown.availabilityCompatibility.status,
                      match.scoreBreakdown.availabilityCompatibility.score
                    )}
                  </div>

                  <p className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                      Availability:{' '}
                      {match.candidate.availability || 'Not specified (Unknown)'}
                    </span>
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleOpenDetails(match.candidate.userId)}
                    leftIcon={<Info className="h-4 w-4" />}
                  >
                    Match Details
                  </Button>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/students/${match.candidate.userId}`}>
                      <Button variant="outline" size="sm" leftIcon={<User className="h-4 w-4" />}>
                        View Profile
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      onClick={() =>
                        setRequestTarget({
                          recipient: {
                            userId: match.candidate.userId,
                            fullName: match.candidate.fullName,
                            avatarUrl: match.candidate.avatarUrl,
                            college: match.candidate.college,
                            course: match.candidate.course,
                            yearOfStudy: match.candidate.yearOfStudy,
                          },
                          offeredId: match.iCanTeachThem[0]?.skillId,
                          requestedId: match.canTeachMe[0]?.skillId,
                        })
                      }
                      leftIcon={<Send className="h-4 w-4" />}
                    >
                      Request Exchange
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <p className="text-sm text-slate-600">
                Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total}{' '}
                matches)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  leftIcon={<ChevronLeft className="h-4 w-4" />}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <MatchDetailModal
        isOpen={detailOpen}
        isLoading={detailLoading}
        error={detailError}
        match={selectedMatch}
        onClose={() => setDetailOpen(false)}
        onRequestExchange={(matchDetail) =>
          setRequestTarget({
            recipient: {
              userId: matchDetail.candidate.userId,
              fullName: matchDetail.candidate.fullName,
              avatarUrl: matchDetail.candidate.avatarUrl,
              college: matchDetail.candidate.college,
              course: matchDetail.candidate.course,
              yearOfStudy: matchDetail.candidate.yearOfStudy,
            },
            offeredId: matchDetail.iCanTeachThem[0]?.skillId,
            requestedId: matchDetail.canTeachMe[0]?.skillId,
          })
        }
      />

      <SendExchangeRequestModal
        isOpen={Boolean(requestTarget)}
        recipient={requestTarget?.recipient ?? null}
        defaultOfferedSkillId={requestTarget?.offeredId}
        defaultRequestedSkillId={requestTarget?.requestedId}
        onClose={() => setRequestTarget(null)}
      />
    </div>
  );
};
