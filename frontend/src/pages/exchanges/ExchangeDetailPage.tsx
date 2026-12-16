import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  MessageSquare,
  Repeat,
  Star,
  User,
  XCircle,
} from 'lucide-react';
import { ReviewModal, ReviewTargetExchange } from '../../components/reviews/ReviewModal';
import { StarRating } from '../../components/reviews/StarRating';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import { extractApiErrorMessage } from '../../services/api';
import { fetchExchangeById, updateExchangeStatus } from '../../services/exchange.service';
import { createOrGetConversation } from '../../services/message.service';
import { fetchExchangeReviews } from '../../services/review.service';
import { ExchangeDto, ExchangeReviewsData } from '../../types';
import { formatAcademicYear } from '../../utils/constants';

export const ExchangeDetailPage: React.FC = () => {
  const { exchangeId } = useParams<{ exchangeId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [exchange, setExchange] = useState<ExchangeDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);
  const [reviewData, setReviewData] = useState<ExchangeReviewsData | null>(null);
  const [reviewTarget, setReviewTarget] = useState<ReviewTargetExchange | null>(null);

  const loadExchangeReviews = useCallback(async (id: string) => {
    try {
      const reviews = await fetchExchangeReviews(id);
      setReviewData(reviews);
    } catch {
      // Non-fatal fallback; reviews panel still renders safely
    }
  }, []);

  const loadExchange = useCallback(async () => {
    if (!exchangeId) {
      setError('Exchange ID is missing.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [data, reviews] = await Promise.all([
        fetchExchangeById(exchangeId),
        fetchExchangeReviews(exchangeId).catch(() => null),
      ]);
      setExchange(data);
      if (reviews) {
        setReviewData(reviews);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load exchange details.'));
    } finally {
      setIsLoading(false);
    }
  }, [exchangeId]);

  useEffect(() => {
    void loadExchange();
  }, [loadExchange]);

  const handleStatusChange = async (nextStatus: 'COMPLETED' | 'CANCELLED') => {
    if (!exchange) return;
    setUpdating(true);
    setError(null);
    setStatusMessage(null);
    try {
      const updated = await updateExchangeStatus(exchange.id, nextStatus);
      setExchange(updated);
      await loadExchangeReviews(exchange.id);
      setStatusMessage(
        nextStatus === 'COMPLETED'
          ? 'Exchange marked as completed!'
          : 'Exchange marked as cancelled.'
      );
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to update exchange status.'));
    } finally {
      setUpdating(false);
    }
  };

  const handleOpenChat = async () => {
    if (!exchange) return;
    const partnerId =
      user?.id === exchange.studentAId ? exchange.studentBId : exchange.studentAId;
    setOpeningChat(true);
    setError(null);
    try {
      const res = await createOrGetConversation({
        participantId: partnerId,
        exchangeId: exchange.id,
      });
      navigate(`/messages?conversationId=${res.conversation.id}`);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to open conversation.'));
    } finally {
      setOpeningChat(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (!exchange) {
    return (
      <EmptyState
        icon={<Repeat className="h-6 w-6" />}
        title="Exchange unavailable"
        description={error ?? 'This exchange could not be found or you do not have access.'}
        action={
          <Button variant="outline" onClick={() => navigate('/exchanges')} leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to My Exchanges
          </Button>
        }
      />
    );
  }

  const isStudentA = user?.id === exchange.studentAId;

  const renderStudentCard = (
    student: ExchangeDto['studentA'],
    teachingSkillName: string,
    roleLabel: string
  ) => {
    const profile = student.profile;
    const name = profile?.fullName ?? 'Student';
    const isMe = user?.id === student.id;

    return (
      <Card className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar name={name} src={profile?.avatarUrl} size="md" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-navy-900">{name}</h2>
                <Badge variant={isMe ? 'indigo' : 'slate'}>{isMe ? 'You' : roleLabel}</Badge>
              </div>
              {profile && (
                <p className="text-xs text-slate-600">
                  {profile.college} · {profile.course} · {formatAcademicYear(profile.yearOfStudy)}
                </p>
              )}
            </div>
          </div>

          <Link to={`/students/${student.id}`}>
            <Button variant="ghost" size="sm" leftIcon={<User className="h-4 w-4" />}>
              Profile
            </Button>
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Teaching in this Exchange
          </p>
          <p className="mt-1 text-sm font-bold text-brand-700">{teachingSkillName}</p>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/exchanges">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to My Exchanges
          </Button>
        </Link>

        <Badge
          variant={
            exchange.status === 'ACTIVE'
              ? 'emerald'
              : exchange.status === 'COMPLETED'
                ? 'indigo'
                : 'slate'
          }
          className="px-3 py-1 text-xs"
        >
          Status: {exchange.status}
        </Badge>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Header Summary */}
      <Card>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Agreed Skill Exchange
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-lg font-extrabold text-navy-900">
              <span>{isStudentA ? exchange.skillA.name : exchange.skillB.name}</span>
              <ArrowLeftRight className="h-4 w-4 text-brand-600" />
              <span>{isStudentA ? exchange.skillB.name : exchange.skillA.name}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(exchange.status === 'ACTIVE' || exchange.status === 'COMPLETED') && (
              <Button
                variant="secondary"
                size="sm"
                isLoading={openingChat}
                onClick={() => void handleOpenChat()}
                leftIcon={<MessageSquare className="h-4 w-4" />}
              >
                Message Partner
              </Button>
            )}
            {exchange.status === 'COMPLETED' && reviewData?.canReview && (
              <Button
                size="sm"
                onClick={() => {
                  const partner = isStudentA ? exchange.studentB : exchange.studentA;
                  setReviewTarget({
                    exchangeId: exchange.id,
                    partnerName: partner.profile?.fullName ?? 'Exchange Partner',
                    skillsLabel: `${isStudentA ? exchange.skillA.name : exchange.skillB.name} ↔ ${
                      isStudentA ? exchange.skillB.name : exchange.skillA.name
                    }`,
                  });
                }}
                leftIcon={<Star className="h-4 w-4" />}
              >
                Leave a Review
              </Button>
            )}
            {exchange.status === 'COMPLETED' && reviewData?.hasReviewed && (
              <Badge variant="emerald">You Reviewed</Badge>
            )}
            {exchange.status === 'ACTIVE' && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-rose-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  disabled={updating}
                  onClick={() => void handleStatusChange('CANCELLED')}
                  leftIcon={<XCircle className="h-4 w-4" />}
                >
                  Cancel Exchange
                </Button>
                <Button
                  size="sm"
                  isLoading={updating}
                  onClick={() => void handleStatusChange('COMPLETED')}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                >
                  Mark Completed
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* Participating Students */}
      <div className="grid gap-4 md:grid-cols-2">
        {renderStudentCard(exchange.studentA, exchange.skillA.name, 'Initiator')}
        {renderStudentCard(exchange.studentB, exchange.skillB.name, 'Partner')}
      </div>

      {/* Original Request & Timestamps */}
      <Card className="space-y-4">
        <h2 className="text-base font-bold text-navy-900">Originating Request &amp; Timeline</h2>

        {exchange.request.message && (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Introductory Message
            </p>
            <p className="mt-1.5 whitespace-pre-line text-sm text-navy-800">
              {exchange.request.message}
            </p>
          </div>
        )}

        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-xl border border-slate-100 p-3">
            <dt className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-brand-600" />
              Request Sent
            </dt>
            <dd className="mt-1 font-semibold text-navy-900">
              {new Date(exchange.request.createdAt).toLocaleString()}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 p-3">
            <dt className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-brand-600" />
              Exchange Started
            </dt>
            <dd className="mt-1 font-semibold text-navy-900">
              {new Date(exchange.startedAt).toLocaleString()}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 p-3">
            <dt className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-brand-600" />
              Completed At
            </dt>
            <dd className="mt-1 font-semibold text-navy-900">
              {exchange.completedAt ? new Date(exchange.completedAt).toLocaleString() : '—'}
            </dd>
          </div>
        </dl>
      </Card>

      {/* Exchange Reviews */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy-900">Exchange Reviews</h2>
            <p className="text-sm text-slate-600">
              {exchange.status === 'COMPLETED'
                ? 'Share feedback on your peer learning experience.'
                : 'Reviews unlock once this exchange is marked as completed.'}
            </p>
          </div>
          {exchange.status === 'COMPLETED' && reviewData?.canReview && (
            <Button
              size="sm"
              onClick={() => {
                const partner = isStudentA ? exchange.studentB : exchange.studentA;
                setReviewTarget({
                  exchangeId: exchange.id,
                  partnerName: partner.profile?.fullName ?? 'Exchange Partner',
                  skillsLabel: `${isStudentA ? exchange.skillA.name : exchange.skillB.name} ↔ ${
                    isStudentA ? exchange.skillB.name : exchange.skillA.name
                  }`,
                });
              }}
              leftIcon={<Star className="h-4 w-4" />}
            >
              Leave a Review
            </Button>
          )}
        </div>

        {!reviewData || reviewData.reviews.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-5 text-center text-sm text-slate-500">
            {exchange.status === 'COMPLETED'
              ? 'No reviews submitted for this exchange yet.'
              : 'Complete this exchange before leaving a review.'}
          </p>
        ) : (
          <div className="space-y-3">
            {reviewData.reviews.map((review) => {
              const reviewerName = review.reviewer.profile?.fullName ?? 'SkillSwap Student';
              const isMine = review.reviewerId === user?.id;
              return (
                <div
                  key={review.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-navy-900">{reviewerName}</span>
                      {isMine && <Badge variant="indigo">Your Review</Badge>}
                      <StarRating value={review.rating} size="sm" readOnly />
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {review.comment && (
                    <p className="mt-2 whitespace-pre-line text-sm text-navy-800">{review.comment}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <ReviewModal
        isOpen={Boolean(reviewTarget)}
        target={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onSuccess={() => {
          void loadExchangeReviews(exchange.id);
        }}
      />
    </div>
  );
};
