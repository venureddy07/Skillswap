import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  Award,
  Calendar,
  CheckCircle2,
  MessageSquarePlus,
  Star,
} from 'lucide-react';
import { ReviewModal, ReviewTargetExchange } from '../../components/reviews/ReviewModal';
import { StarRating } from '../../components/reviews/StarRating';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { extractApiErrorMessage } from '../../services/api';
import { fetchDashboardSummary } from '../../services/dashboard.service';
import { fetchMyReceivedReviews, fetchMyWrittenReviews } from '../../services/review.service';
import { PendingReviewOpportunity, ReviewDto, ReviewSummary } from '../../types';

type ReviewsTab = 'RECEIVED' | 'WRITTEN';

export const ReviewsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReviewsTab>('RECEIVED');
  const [receivedSummary, setReceivedSummary] = useState<ReviewSummary>({
    averageRating: null,
    totalReviews: 0,
  });
  const [receivedReviews, setReceivedReviews] = useState<ReviewDto[]>([]);
  const [writtenReviews, setWrittenReviews] = useState<ReviewDto[]>([]);
  const [pendingReviews, setPendingReviews] = useState<PendingReviewOpportunity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewTarget, setReviewTarget] = useState<ReviewTargetExchange | null>(null);

  const loadAllReviews = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [receivedData, writtenData, dashboardData] = await Promise.all([
        fetchMyReceivedReviews(),
        fetchMyWrittenReviews(),
        fetchDashboardSummary(),
      ]);
      setReceivedSummary(receivedData.summary);
      setReceivedReviews(receivedData.reviews);
      setWrittenReviews(writtenData);
      setPendingReviews(dashboardData.pendingReviews);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load reviews.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllReviews();
  }, [loadAllReviews]);

  const displayedReviews = activeTab === 'RECEIVED' ? receivedReviews : writtenReviews;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="violet">Peer Reputation</Badge>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            Reviews &amp; Ratings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Feedback from completed skill exchanges and pending review opportunities.
          </p>
        </div>

        <Link to="/exchanges">
          <Button variant="outline" size="sm">
            My Exchanges
          </Button>
        </Link>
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
          <Button variant="outline" size="sm" onClick={() => void loadAllReviews()}>
            Retry
          </Button>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Average Rating
            </p>
            <p className="mt-1 text-2xl font-extrabold text-navy-900">
              {receivedSummary.averageRating !== null ? `${receivedSummary.averageRating} / 5` : '—'}
            </p>
            {receivedSummary.averageRating !== null ? (
              <div className="mt-1">
                <StarRating value={receivedSummary.averageRating} size="sm" />
              </div>
            ) : (
              <p className="mt-0.5 text-xs text-slate-400">No ratings yet</p>
            )}
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
            <Star className="h-5 w-5 fill-amber-400" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Reviews Received
            </p>
            <p className="mt-1 text-2xl font-extrabold text-navy-900">
              {receivedSummary.totalReviews}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">From completed swaps</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Award className="h-5 w-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Reviews
            </p>
            <p className="mt-1 text-2xl font-extrabold text-navy-900">
              {pendingReviews.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {writtenReviews.length} submitted by you
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </Card>
      </div>

      {/* Pending Review Opportunities */}
      {pendingReviews.length > 0 && (
        <Card className="border-brand-200/80 bg-brand-50/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Completed Exchanges Awaiting Your Review
              </h2>
              <p className="text-xs text-slate-600">
                Share feedback with peers you recently completed exchanges with.
              </p>
            </div>
            <Badge variant="indigo">{pendingReviews.length} pending</Badge>
          </div>

          <div className="mt-4 space-y-3">
            {pendingReviews.map((item) => (
              <div
                key={item.exchangeId}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    name={item.partner.fullName}
                    src={item.partner.avatarUrl}
                    size="md"
                  />
                  <div>
                    <p className="text-sm font-bold text-navy-900">{item.partner.fullName}</p>
                    <p className="text-xs text-slate-600">
                      Taught {item.youTaught} · Learned {item.youLearned}
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  onClick={() =>
                    setReviewTarget({
                      exchangeId: item.exchangeId,
                      partnerName: item.partner.fullName,
                      skillsLabel: `${item.youTaught} ↔ ${item.youLearned}`,
                    })
                  }
                  leftIcon={<MessageSquarePlus className="h-4 w-4" />}
                >
                  Leave Review
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('RECEIVED')}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === 'RECEIVED'
              ? 'border-brand-600 bg-brand-50 text-brand-700'
              : 'border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
          }`}
        >
          <span>Reviews Received</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              activeTab === 'RECEIVED'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {receivedReviews.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('WRITTEN')}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === 'WRITTEN'
              ? 'border-brand-600 bg-brand-50 text-brand-700'
              : 'border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
          }`}
        >
          <span>My Reviews (Written)</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              activeTab === 'WRITTEN'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {writtenReviews.length}
          </span>
        </button>
      </div>

      {/* Review List */}
      {displayedReviews.length === 0 ? (
        <EmptyState
          icon={<Star className="h-6 w-6" />}
          title={
            activeTab === 'RECEIVED'
              ? 'No reviews received yet'
              : 'You have not written any reviews yet'
          }
          description={
            activeTab === 'RECEIVED'
              ? 'Complete a skill exchange and receive feedback from your learning partner.'
              : 'After completing an exchange, you can rate and review your peer from My Exchanges or above.'
          }
        />
      ) : (
        <div className="space-y-4">
          {displayedReviews.map((review) => {
            const person = activeTab === 'RECEIVED' ? review.reviewer : review.reviewee;
            const personName = person.profile?.fullName ?? 'Student';

            return (
              <Card key={review.id} className="space-y-3">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="flex items-center gap-3">
                    <Avatar name={personName} src={person.profile?.avatarUrl} size="md" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/students/${person.id}`}
                          className="text-base font-bold text-navy-900 hover:text-brand-600"
                        >
                          {personName}
                        </Link>
                        <Badge variant="slate" className="text-[11px]">
                          {activeTab === 'RECEIVED' ? 'Reviewed you' : 'You reviewed'}
                        </Badge>
                      </div>
                      {person.profile && (
                        <p className="text-xs text-slate-500">
                          {person.profile.college} · {person.profile.course}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-1 sm:items-end">
                    <div className="flex items-center gap-2">
                      <StarRating value={review.rating} size="sm" />
                      <span className="text-sm font-bold text-navy-900">{review.rating}/5</span>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(review.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                {review.comment && (
                  <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-sm text-navy-800">
                    {review.comment}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                    <ArrowLeftRight className="h-3.5 w-3.5 text-brand-600" />
                    {review.exchange.skillA.name} ↔ {review.exchange.skillB.name}
                  </span>
                  <Link
                    to={`/exchanges/${review.exchange.id}`}
                    className="font-semibold text-brand-600 hover:text-brand-700"
                  >
                    View Exchange
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ReviewModal
        isOpen={Boolean(reviewTarget)}
        target={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onSuccess={() => void loadAllReviews()}
      />
    </div>
  );
};
