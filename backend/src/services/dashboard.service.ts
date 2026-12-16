import { ExchangeStatus, RequestStatus } from '@prisma/client';
import { prisma } from '../config/prisma';

const publicPartnerSelect = {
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
} as const;

export async function getDashboardSummary(userId: string) {
  const [
    receivedRequestsTotal,
    receivedRequestsPending,
    sentRequestsTotal,
    sentRequestsPending,
    activeExchanges,
    completedExchanges,
    reviewAggregate,
    unreadNotifications,
    pendingReviewExchanges,
    recentExchanges,
    recentNotifications,
  ] = await Promise.all([
    prisma.exchangeRequest.count({ where: { receiverId: userId } }),
    prisma.exchangeRequest.count({
      where: { receiverId: userId, status: RequestStatus.PENDING },
    }),
    prisma.exchangeRequest.count({ where: { senderId: userId } }),
    prisma.exchangeRequest.count({
      where: { senderId: userId, status: RequestStatus.PENDING },
    }),
    prisma.exchange.count({
      where: {
        status: ExchangeStatus.ACTIVE,
        OR: [{ studentAId: userId }, { studentBId: userId }],
      },
    }),
    prisma.exchange.count({
      where: {
        status: ExchangeStatus.COMPLETED,
        OR: [{ studentAId: userId }, { studentBId: userId }],
      },
    }),
    prisma.review.aggregate({
      where: { revieweeId: userId },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
    prisma.exchange.findMany({
      where: {
        status: ExchangeStatus.COMPLETED,
        OR: [{ studentAId: userId }, { studentBId: userId }],
        reviews: {
          none: { reviewerId: userId },
        },
      },
      orderBy: { completedAt: 'desc' },
      take: 5,
      select: {
        id: true,
        studentAId: true,
        studentBId: true,
        completedAt: true,
        studentA: { select: publicPartnerSelect },
        studentB: { select: publicPartnerSelect },
        skillA: { select: { id: true, name: true, slug: true } },
        skillB: { select: { id: true, name: true, slug: true } },
      },
    }),
    prisma.exchange.findMany({
      where: {
        OR: [{ studentAId: userId }, { studentBId: userId }],
      },
      orderBy: { updatedAt: 'desc' },
      take: 4,
      select: {
        id: true,
        studentAId: true,
        studentBId: true,
        status: true,
        startedAt: true,
        completedAt: true,
        updatedAt: true,
        studentA: { select: publicPartnerSelect },
        studentB: { select: publicPartnerSelect },
        skillA: { select: { id: true, name: true, slug: true } },
        skillB: { select: { id: true, name: true, slug: true } },
      },
    }),
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 4,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        linkUrl: true,
        isRead: true,
        createdAt: true,
      },
    }),
  ]);

  const rawAvg = reviewAggregate._avg.rating;
  const averageRating = rawAvg !== null ? Math.round(rawAvg * 10) / 10 : null;

  const pendingReviews = pendingReviewExchanges.map((ex) => {
    const isA = ex.studentAId === userId;
    const partner = isA ? ex.studentB : ex.studentA;
    return {
      exchangeId: ex.id,
      completedAt: ex.completedAt,
      partner: {
        userId: partner.id,
        fullName: partner.profile?.fullName ?? 'Student',
        avatarUrl: partner.profile?.avatarUrl ?? null,
        college: partner.profile?.college ?? '',
      },
      youTaught: isA ? ex.skillA.name : ex.skillB.name,
      youLearned: isA ? ex.skillB.name : ex.skillA.name,
    };
  });

  const formattedRecentExchanges = recentExchanges.map((ex) => {
    const isA = ex.studentAId === userId;
    const partner = isA ? ex.studentB : ex.studentA;
    return {
      id: ex.id,
      status: ex.status,
      startedAt: ex.startedAt,
      completedAt: ex.completedAt,
      updatedAt: ex.updatedAt,
      partner: {
        userId: partner.id,
        fullName: partner.profile?.fullName ?? 'Student',
        avatarUrl: partner.profile?.avatarUrl ?? null,
      },
      youTeach: isA ? ex.skillA.name : ex.skillB.name,
      youLearn: isA ? ex.skillB.name : ex.skillA.name,
    };
  });

  return {
    counts: {
      receivedRequestsTotal,
      receivedRequestsPending,
      sentRequestsTotal,
      sentRequestsPending,
      activeExchanges,
      completedExchanges,
      reviewsReceived: reviewAggregate._count._all,
      averageRating,
      unreadNotifications,
    },
    pendingReviews,
    recentExchanges: formattedRecentExchanges,
    recentNotifications,
  };
}
