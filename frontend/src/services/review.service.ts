import { ExchangeReviewsData, ReviewDto, ReviewSummary } from '../types';
import { api } from './api';

export async function submitReview(payload: {
  exchangeId: string;
  rating: number;
  comment?: string | null;
}): Promise<{ review: ReviewDto; revieweeSummary: ReviewSummary }> {
  const response = await api.post<{
    success: boolean;
    message?: string;
    data: { review: ReviewDto; revieweeSummary: ReviewSummary };
  }>('/reviews', payload);
  return response.data.data;
}

export async function fetchMyWrittenReviews(): Promise<ReviewDto[]> {
  const response = await api.get<{
    success: boolean;
    data: { reviews: ReviewDto[] };
  }>('/reviews/me');
  return response.data.data.reviews;
}

export async function fetchMyReceivedReviews(): Promise<{
  summary: ReviewSummary;
  reviews: ReviewDto[];
}> {
  const response = await api.get<{
    success: boolean;
    data: { summary: ReviewSummary; reviews: ReviewDto[] };
  }>('/reviews/received');
  return response.data.data;
}

export async function fetchPublicStudentReviews(userId: string): Promise<{
  summary: ReviewSummary;
  reviews: ReviewDto[];
}> {
  const response = await api.get<{
    success: boolean;
    data: { summary: ReviewSummary; reviews: ReviewDto[] };
  }>(`/reviews/student/${userId}`);
  return response.data.data;
}

export async function fetchExchangeReviews(
  exchangeId: string
): Promise<ExchangeReviewsData> {
  const response = await api.get<{
    success: boolean;
    data: ExchangeReviewsData;
  }>(`/reviews/exchange/${exchangeId}`);
  return response.data.data;
}
