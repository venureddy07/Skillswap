import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Star, X } from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { submitReview } from '../../services/review.service';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Textarea';
import { StarRating } from './StarRating';

export interface ReviewTargetExchange {
  exchangeId: string;
  partnerName: string;
  skillsLabel: string;
}

interface ReviewModalProps {
  isOpen: boolean;
  target: ReviewTargetExchange | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  target,
  onClose,
  onSuccess,
}) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setRating(5);
    setComment('');
    setConfirmStep(false);
    setError(null);
    setSubmitted(false);
  }, [isOpen, target?.exchangeId]);

  if (!isOpen || !target) return null;

  const handleReviewStep = () => {
    setError(null);
    if (rating < 1 || rating > 5) {
      setError('Please select a rating between 1 and 5 stars.');
      return;
    }
    if (comment.trim().length > 1000) {
      setError('Feedback comment must be 1000 characters or fewer.');
      return;
    }
    setConfirmStep(true);
  };

  const handleConfirmSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      await submitReview({
        exchangeId: target.exchangeId,
        rating,
        comment: comment.trim() ? comment.trim() : null,
      });
      setSubmitted(true);
      onSuccess?.();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to submit review.'));
      setConfirmStep(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Badge variant="violet">Peer Feedback</Badge>
            <h2 id="review-modal-title" className="mt-2 text-xl font-extrabold text-navy-900">
              Review Exchange with {target.partnerName}
            </h2>
            <p className="mt-1 text-xs text-slate-500">{target.skillsLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-700"
            aria-label="Close review modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 space-y-5">
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold">Thank you for your review!</p>
                <p className="mt-1">
                  Your {rating}-star feedback for {target.partnerName} has been recorded.
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={onClose}>Done</Button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!confirmStep ? (
              <>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <label className="block text-sm font-semibold text-navy-800">
                    Your Rating ({rating} / 5)
                  </label>
                  <div className="mt-2">
                    <StarRating value={rating} onChange={setRating} size="lg" readOnly={false} />
                  </div>
                </div>

                <Textarea
                  label="Written Feedback (optional)"
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how the skill exchange went, what you learned, and what stood out..."
                />

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <Button type="button" variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button type="button" onClick={handleReviewStep} leftIcon={<Star className="h-4 w-4" />}>
                    Review &amp; Confirm
                  </Button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-brand-200/80 bg-brand-50/60 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                    Confirm Your Review
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <StarRating value={rating} size="md" readOnly />
                    <span className="text-sm font-bold text-navy-900">{rating} out of 5</span>
                  </div>
                  <p className="mt-3 text-xs text-slate-600">Written feedback:</p>
                  <p className="mt-1 whitespace-pre-line rounded-lg bg-white p-2.5 text-xs text-navy-800">
                    {comment.trim() || 'No written comment provided.'}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmStep(false)}
                    disabled={submitting}
                  >
                    Back to Edit
                  </Button>
                  <Button
                    type="button"
                    isLoading={submitting}
                    onClick={() => void handleConfirmSubmit()}
                    leftIcon={<Star className="h-4 w-4" />}
                  >
                    Submit Review
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
