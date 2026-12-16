import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Calendar, Pencil, Send, Star, UserX } from 'lucide-react';
import { SendExchangeRequestModal } from '../../components/exchanges/SendExchangeRequestModal';
import { StudentProfileCard } from '../../components/profile/StudentProfileCard';
import { StarRating } from '../../components/reviews/StarRating';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import { extractApiErrorMessage } from '../../services/api';
import { fetchPublicProfile } from '../../services/profile.service';
import { fetchPublicStudentReviews } from '../../services/review.service';
import { PublicStudentProfile, ReviewDto, ReviewSummary } from '../../types';

export const PublicProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profile, setProfile] = useState<PublicStudentProfile | null>(null);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestModalOpen, setRequestModalOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const loadPublicProfile = async () => {
      if (!id) {
        setError('Student profile ID is missing.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const [profileData, reviewsData] = await Promise.all([
          fetchPublicProfile(id),
          fetchPublicStudentReviews(id).catch(() => ({
            summary: { averageRating: null, totalReviews: 0, completedExchangesCount: 0 },
            reviews: [],
          })),
        ]);
        if (active) {
          setProfile(profileData);
          setReviewSummary(reviewsData.summary);
          setReviews(reviewsData.reviews);
        }
      } catch (err) {
        if (active) {
          setError(extractApiErrorMessage(err, 'Student profile could not be found.'));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadPublicProfile();
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <EmptyState
        icon={<UserX className="h-6 w-6" />}
        title="Student profile unavailable"
        description={error ?? 'The requested student profile could not be found.'}
        action={
          <Button variant="outline" onClick={() => navigate(-1)} leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Go Back
          </Button>
        }
      />
    );
  }

  const isOwnProfile = user?.id === profile.userId;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
      </div>

      <StudentProfileCard
        profile={profile}
        subtitleBadge={isOwnProfile ? 'Your Public Profile' : 'Student'}
        actions={
          isOwnProfile ? (
            <Link to="/profile/edit">
              <Button size="sm" leftIcon={<Pencil className="h-4 w-4" />}>
                Edit Profile
              </Button>
            </Link>
          ) : (
            <Button
              size="sm"
              onClick={() => setRequestModalOpen(true)}
              leftIcon={<Send className="h-4 w-4" />}
            >
              Request an Exchange
            </Button>
          )
        }
      />

      {/* Public Reviews & Rating Summary */}
      <Card className="space-y-5">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Reviews &amp; Reputation</h2>
            <p className="text-sm text-slate-600">
              Verified peer feedback from completed SkillSwap exchanges.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="text-base font-extrabold text-navy-900">
                {reviewSummary?.averageRating !== null && reviewSummary?.averageRating !== undefined
                  ? reviewSummary.averageRating.toFixed(1)
                  : 'New'}
              </span>
              <span className="text-xs text-slate-600">
                ({reviewSummary?.totalReviews ?? 0}{' '}
                {(reviewSummary?.totalReviews ?? 0) === 1 ? 'review' : 'reviews'})
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-brand-100 bg-brand-50/60 px-3.5 py-2">
              <Award className="h-4 w-4 text-brand-600" />
              <span className="text-sm font-bold text-navy-900">
                {reviewSummary?.completedExchangesCount ?? 0}
              </span>
              <span className="text-xs text-slate-600">completed exchanges</span>
            </div>
          </div>
        </div>

        {reviews.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">
            No peer reviews have been published for this student yet.
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => {
              const reviewerName = review.reviewer.profile?.fullName ?? 'SkillSwap Student';
              const reviewerCollege = review.reviewer.profile?.college;
              return (
                <div
                  key={review.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/students/${review.reviewerId}`}
                          className="text-sm font-bold text-navy-900 hover:text-brand-600"
                        >
                          {reviewerName}
                        </Link>
                        {reviewerCollege && (
                          <span className="text-xs text-slate-500">{reviewerCollege}</span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <StarRating value={review.rating} size="sm" readOnly />
                        <Badge variant="indigo">
                          {review.exchange.skillA.name} &harr; {review.exchange.skillB.name}
                        </Badge>
                      </div>
                    </div>

                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {review.comment && (
                    <p className="mt-2.5 whitespace-pre-line text-sm text-navy-800">
                      {review.comment}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {!isOwnProfile && (
        <SendExchangeRequestModal
          isOpen={requestModalOpen}
          recipient={{
            userId: profile.userId,
            fullName: profile.fullName,
            avatarUrl: profile.avatarUrl,
            college: profile.college,
            course: profile.course,
            yearOfStudy: profile.yearOfStudy,
          }}
          onClose={() => setRequestModalOpen(false)}
        />
      )}
    </div>
  );
};
