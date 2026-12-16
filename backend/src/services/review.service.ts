import { ExchangeStatus, NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { CreateReviewInput } from '../validators/review.validator';
import {
  createNotificationInTx,
  emitRealtimeNotification,
  NotificationDto,
} from './notification.service';

const reviewUserSelect = {
  id: true,
  profile: {
    select: {
      userId: true,
      fullName: true,
      avatarUrl: true,
      college: true,
      course: true,
      yearOfStudy: true,
    },
  },
} satisfies Prisma.UserSelect;

const reviewSelect = {
  id: true,
  exchangeId: true,
  reviewerId: true,
  revieweeId: true,
  rating: true,
  comment: true,
  createdAt: true,
  updatedAt: true,
  reviewer: { select: reviewUserSelect },
  reviewee: { select: reviewUserSelect },
  exchange: {
    select: {
      id: true,
      status: true,
      completedAt: true,
      skillA: { select: { id: true, name: true, slug: true } },
      skillB: { select: { id: true, name: true, slug: true } },
    },
  },
} satisfies Prisma.ReviewSelect;

function roundRating(avg: number | null): number | null {
  if (avg === null) return null;
  return Math.round(avg * 10) / 10;
}

export async function createReview(reviewerId: string, input: CreateReviewInput) {
  let createdNotification: NotificationDto | null = null;

  const review = await prisma.$transaction(async (tx) => {
    const exchange = await tx.exchange.findUnique({
      where: { id: input.exchangeId },
      select: {
        id: true,
        studentAId: true,
        studentBId: true,
        status: true,
        skillA: { select: { name: true } },
        skillB: { select: { name: true } },
      },
    });

    if (!exchange) {
      throw new AppError('Exchange not found.', 404);
    }

    const isParticipant =
      exchange.studentAId === reviewerId || exchange.studentBId === reviewerId;
    if (!isParticipant) {
      throw new AppError('Only participants of this exchange can submit a review.', 403);
    }

    if (exchange.status !== ExchangeStatus.COMPLETED) {
      throw new AppError(
        'Reviews can only be submitted after the exchange is marked as completed.',
        400
      );
    }

    const revieweeId =
      exchange.studentAId === reviewerId ? exchange.studentBId : exchange.studentAId;

    if (revieweeId === reviewerId) {
      throw new AppError('You cannot review yourself.', 400);
    }

    const existingReview = await tx.review.findUnique({
      where: {
        exchangeId_reviewerId: {
          exchangeId: input.exchangeId,
          reviewerId,
        },
      },
      select: { id: true },
    });

    if (existingReview) {
      throw new AppError('You have already submitted a review for this exchange.', 409);
    }

    const created = await tx.review.create({
      data: {
        exchangeId: input.exchangeId,
        reviewerId,
        revieweeId,
        rating: input.rating,
        comment: input.comment ?? null,
      },
      select: reviewSelect,
    });

    const reviewerName = created.reviewer.profile?.fullName ?? 'A peer';
    createdNotification = await createNotificationInTx(tx, {
      userId: revieweeId,
      actorId: reviewerId,
      type: NotificationType.NEW_REVIEW,
      title: `${reviewerName} left you a ${input.rating}-star review`,
      body: `Review for your ${exchange.skillA.name} ↔ ${exchange.skillB.name} exchange.`,
      linkUrl: '/reviews',
      eventKey: `review:${created.id}`,
      metadata: {
        reviewId: created.id,
        exchangeId: input.exchangeId,
        rating: input.rating,
      },
    });

    return created;
  });

  await emitRealtimeNotification(createdNotification);

  const aggregate = await prisma.review.aggregate({
    where: { revieweeId: review.revieweeId },
    _avg: { rating: true },
    _count: { _all: true },
  });

  return {
    review,
    revieweeSummary: {
      averageRating: roundRating(aggregate._avg.rating),
      totalReviews: aggregate._count._all,
    },
  };
}

export async function getMyWrittenReviews(userId: string) {
  return prisma.review.findMany({
    where: { reviewerId: userId },
    orderBy: { createdAt: 'desc' },
    select: reviewSelect,
  });
}

export async function getMyReceivedReviews(userId: string) {
  const [reviews, aggregate] = await Promise.all([
    prisma.review.findMany({
      where: { revieweeId: userId },
      orderBy: { createdAt: 'desc' },
      select: reviewSelect,
    }),
    prisma.review.aggregate({
      where: { revieweeId: userId },
      _avg: { rating: true },
      _count: { _all: true },
    }),
  ]);

  return {
    summary: {
      averageRating: roundRating(aggregate._avg.rating),
      totalReviews: aggregate._count._all,
    },
    reviews,
  };
}

export async function getPublicStudentReviews(targetUserId: string) {
  const targetUser = await prisma.user.findFirst({
    where: {
      id: targetUserId,
      isActive: true,
      profile: { isNot: null },
    },
    select: { id: true },
  });

  if (!targetUser) {
    throw new AppError('Student profile not found.', 404);
  }

  const [reviews, aggregate, completedExchangesCount] = await Promise.all([
    prisma.review.findMany({
      where: { revieweeId: targetUserId },
      orderBy: { createdAt: 'desc' },
      select: reviewSelect,
    }),
    prisma.review.aggregate({
      where: { revieweeId: targetUserId },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.exchange.count({
      where: {
        status: ExchangeStatus.COMPLETED,
        OR: [{ studentAId: targetUserId }, { studentBId: targetUserId }],
      },
    }),
  ]);

  return {
    summary: {
      averageRating: roundRating(aggregate._avg.rating),
      totalReviews: aggregate._count._all,
      completedExchangesCount,
    },
    reviews,
  };
}

export async function getExchangeReviews(userId: string, exchangeId: string) {
  const exchange = await prisma.exchange.findUnique({
    where: { id: exchangeId },
    select: {
      id: true,
      studentAId: true,
      studentBId: true,
      status: true,
    },
  });

  if (!exchange) {
    throw new AppError('Exchange not found.', 404);
  }

  if (exchange.studentAId !== userId && exchange.studentBId !== userId) {
    throw new AppError('You do not have permission to view reviews for this exchange.', 403);
  }

  const reviews = await prisma.review.findMany({
    where: { exchangeId },
    orderBy: { createdAt: 'desc' },
    select: reviewSelect,
  });

  const hasReviewed = reviews.some((r) => r.reviewerId === userId);
  const canReview = exchange.status === ExchangeStatus.COMPLETED && !hasReviewed;

  return {
    reviews,
    hasReviewed,
    canReview,
  };
}
