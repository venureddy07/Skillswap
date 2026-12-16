import { NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { emitToUser } from '../realtime/emitter';
import { AppError } from '../utils/AppError';
import { NotificationListQuery } from '../validators/notification.validator';

export interface CreateNotificationPayload {
  userId: string;
  actorId?: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string | null;
  eventKey?: string;
  metadata?: Record<string, unknown>;
}

const notificationSelect = {
  id: true,
  userId: true,
  type: true,
  title: true,
  body: true,
  linkUrl: true,
  metadata: true,
  isRead: true,
  readAt: true,
  createdAt: true,
} satisfies Prisma.NotificationSelect;

export type NotificationDto = Prisma.NotificationGetPayload<{ select: typeof notificationSelect }>;

export async function createNotificationInTx(
  tx: Prisma.TransactionClient,
  input: CreateNotificationPayload
): Promise<NotificationDto | null> {
  // Never notify a user about their own action
  if (input.actorId && input.actorId === input.userId) {
    return null;
  }

  // Prevent duplicate notifications when an idempotent eventKey is provided
  if (input.eventKey) {
    const existing = await tx.notification.findFirst({
      where: {
        userId: input.userId,
        type: input.type,
        metadata: {
          path: ['eventKey'],
          equals: input.eventKey,
        },
      },
      select: { id: true },
    });

    if (existing) {
      return null;
    }
  }

  const metadataObject: Record<string, unknown> = {
    ...(input.metadata ?? {}),
    ...(input.eventKey ? { eventKey: input.eventKey } : {}),
  };

  return tx.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      linkUrl: input.linkUrl ?? null,
      metadata:
        Object.keys(metadataObject).length > 0
          ? (metadataObject as Prisma.InputJsonValue)
          : undefined,
    },
    select: notificationSelect,
  });
}

export async function emitRealtimeNotification(notification: NotificationDto | null): Promise<void> {
  if (!notification) return;

  const unreadCount = await prisma.notification.count({
    where: { userId: notification.userId, isRead: false },
  });

  emitToUser(notification.userId, 'notification:new', {
    notification,
    unreadCount,
  });
}

export async function listNotifications(userId: string, query: NotificationListQuery) {
  const where: Prisma.NotificationWhereInput = {
    userId,
    ...(query.unreadOnly ? { isRead: false } : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
      select: notificationSelect,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    notifications,
    unreadCount,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1 && total > 0,
    },
  };
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const existing = await prisma.notification.findUnique({
    where: { id: notificationId },
    select: { id: true, userId: true, isRead: true },
  });

  if (!existing) {
    throw new AppError('Notification not found.', 404);
  }

  if (existing.userId !== userId) {
    throw new AppError('You do not have permission to update this notification.', 403);
  }

  const notification = existing.isRead
    ? await prisma.notification.findUniqueOrThrow({
        where: { id: notificationId },
        select: notificationSelect,
      })
    : await prisma.notification.update({
        where: { id: notificationId },
        data: { isRead: true, readAt: new Date() },
        select: notificationSelect,
      });

  const unreadCount = await prisma.notification.count({
    where: { userId, isRead: false },
  });

  emitToUser(userId, 'notification:updated', { unreadCount });

  return { notification, unreadCount };
}

export async function markAllNotificationsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });

  emitToUser(userId, 'notification:updated', { unreadCount: 0 });

  return {
    updatedCount: result.count,
    unreadCount: 0,
  };
}

export async function deleteNotification(userId: string, notificationId: string) {
  const existing = await prisma.notification.findUnique({
    where: { id: notificationId },
    select: { id: true, userId: true },
  });

  if (!existing) {
    throw new AppError('Notification not found.', 404);
  }

  if (existing.userId !== userId) {
    throw new AppError('You do not have permission to delete this notification.', 403);
  }

  await prisma.notification.delete({ where: { id: notificationId } });

  const unreadCount = await prisma.notification.count({
    where: { userId, isRead: false },
  });

  emitToUser(userId, 'notification:updated', { unreadCount });

  return { deletedId: notificationId, unreadCount };
}
