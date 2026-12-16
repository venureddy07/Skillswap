import { ExchangeStatus, NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { emitToConversation, emitToUser } from '../realtime/emitter';
import { AppError } from '../utils/AppError';
import {
  CreateConversationInput,
  MessageHistoryQuery,
  SendMessageInput,
} from '../validators/message.validator';
import {
  createNotificationInTx,
  emitRealtimeNotification,
  NotificationDto,
} from './notification.service';

const participantProfileSelect = {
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

const messageSelect = {
  id: true,
  conversationId: true,
  senderId: true,
  content: true,
  isRead: true,
  readAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MessageSelect;

const conversationSelect = {
  id: true,
  exchangeId: true,
  lastMessageAt: true,
  createdAt: true,
  updatedAt: true,
  exchange: {
    select: {
      id: true,
      status: true,
      skillA: { select: { id: true, name: true, slug: true } },
      skillB: { select: { id: true, name: true, slug: true } },
    },
  },
  participants: {
    select: {
      id: true,
      userId: true,
      lastReadAt: true,
      joinedAt: true,
      user: { select: participantProfileSelect },
    },
  },
} satisfies Prisma.ConversationSelect;

type ConversationWithParticipants = Prisma.ConversationGetPayload<{
  select: typeof conversationSelect;
}>;

function formatConversation(conv: ConversationWithParticipants, currentUserId: string, latestMessage: Prisma.MessageGetPayload<{ select: typeof messageSelect }> | null, unreadCount: number) {
  const other = conv.participants.find((p) => p.userId !== currentUserId);
  const otherProfile = other?.user.profile ?? null;

  return {
    id: conv.id,
    exchangeId: conv.exchangeId,
    lastMessageAt: conv.lastMessageAt,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
    exchange: conv.exchange,
    otherParticipant: other
      ? {
          userId: other.user.id,
          fullName: otherProfile?.fullName ?? 'Student',
          avatarUrl: otherProfile?.avatarUrl ?? null,
          college: otherProfile?.college ?? '',
          course: otherProfile?.course ?? '',
          yearOfStudy: otherProfile?.yearOfStudy ?? 1,
        }
      : null,
    latestMessage,
    unreadCount,
  };
}

export async function assertConversationParticipant(conversationId: string, userId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      participants: {
        select: { userId: true },
      },
    },
  });

  if (!conversation) {
    throw new AppError('Conversation not found.', 404);
  }

  const isParticipant = conversation.participants.some((p) => p.userId === userId);
  if (!isParticipant) {
    throw new AppError('You do not have permission to access this conversation.', 403);
  }

  return conversation;
}

export async function listConversations(userId: string) {
  const conversations = await prisma.conversation.findMany({
    where: {
      participants: {
        some: { userId },
      },
    },
    orderBy: [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }],
    select: {
      ...conversationSelect,
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: messageSelect,
      },
    },
  });

  if (conversations.length === 0) {
    return [];
  }

  const conversationIds = conversations.map((c) => c.id);
  const unreadGroups = await prisma.message.groupBy({
    by: ['conversationId'],
    where: {
      conversationId: { in: conversationIds },
      senderId: { not: userId },
      isRead: false,
    },
    _count: { _all: true },
  });

  const unreadMap = new Map<string, number>();
  for (const row of unreadGroups) {
    unreadMap.set(row.conversationId, row._count._all);
  }

  return conversations.map((conv) =>
    formatConversation(
      conv,
      userId,
      conv.messages[0] ?? null,
      unreadMap.get(conv.id) ?? 0
    )
  );
}

export async function createOrGetConversation(
  userId: string,
  input: CreateConversationInput
) {
  if (userId === input.participantId) {
    throw new AppError('You cannot start a conversation with yourself.', 400);
  }

  const targetUser = await prisma.user.findFirst({
    where: {
      id: input.participantId,
      isActive: true,
      profile: { isNot: null },
    },
    select: { id: true },
  });

  if (!targetUser) {
    throw new AppError('Recipient student was not found.', 404);
  }

  // Enforce exchange participation rules:
  // Students may message only if they share an ACTIVE or COMPLETED exchange.
  const eligibleExchange = input.exchangeId
    ? await prisma.exchange.findFirst({
        where: {
          id: input.exchangeId,
          status: { in: [ExchangeStatus.ACTIVE, ExchangeStatus.COMPLETED] },
          OR: [
            { studentAId: userId, studentBId: input.participantId },
            { studentAId: input.participantId, studentBId: userId },
          ],
        },
        select: { id: true },
      })
    : await prisma.exchange.findFirst({
        where: {
          status: { in: [ExchangeStatus.ACTIVE, ExchangeStatus.COMPLETED] },
          OR: [
            { studentAId: userId, studentBId: input.participantId },
            { studentAId: input.participantId, studentBId: userId },
          ],
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      });

  if (!eligibleExchange) {
    throw new AppError(
      'Messaging is only available between students with an accepted or completed skill exchange.',
      403
    );
  }

  const pairKey = [userId, input.participantId].sort().join(':');

  // Prevent duplicate 1-on-1 conversations between the same two students
  const findExisting = async () =>
    prisma.conversation.findFirst({
      where: {
        OR: [
          { participantPairKey: pairKey },
          {
            AND: [
              { participants: { some: { userId } } },
              { participants: { some: { userId: input.participantId } } },
            ],
          },
        ],
      },
      select: {
        ...conversationSelect,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: messageSelect,
        },
      },
    });

  const existingConversation = await findExisting();

  if (existingConversation) {
    const unreadCount = await prisma.message.count({
      where: {
        conversationId: existingConversation.id,
        senderId: { not: userId },
        isRead: false,
      },
    });
    return {
      created: false,
      conversation: formatConversation(
        existingConversation,
        userId,
        existingConversation.messages[0] ?? null,
        unreadCount
      ),
    };
  }

  // Link exchangeId only if that exchange isn't already bound to a conversation
  const exchangeAlreadyLinked = await prisma.conversation.findUnique({
    where: { exchangeId: eligibleExchange.id },
    select: { id: true },
  });

  try {
    const created = await prisma.$transaction(async (tx) => {
      return tx.conversation.create({
        data: {
          exchangeId: exchangeAlreadyLinked ? null : eligibleExchange.id,
          participantPairKey: pairKey,
          participants: {
            create: [{ userId }, { userId: input.participantId }],
          },
        },
        select: conversationSelect,
      });
    });

    return {
      created: true,
      conversation: formatConversation(created, userId, null, 0),
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const racedConversation = await findExisting();
      if (racedConversation) {
        const unreadCount = await prisma.message.count({
          where: {
            conversationId: racedConversation.id,
            senderId: { not: userId },
            isRead: false,
          },
        });
        return {
          created: false,
          conversation: formatConversation(
            racedConversation,
            userId,
            racedConversation.messages[0] ?? null,
            unreadCount
          ),
        };
      }
    }
    throw err;
  }
}

export async function getConversationById(userId: string, conversationId: string) {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      ...conversationSelect,
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: messageSelect,
      },
    },
  });

  if (!conv) {
    throw new AppError('Conversation not found.', 404);
  }

  const isParticipant = conv.participants.some((p) => p.userId === userId);
  if (!isParticipant) {
    throw new AppError('You do not have permission to access this conversation.', 403);
  }

  const unreadCount = await prisma.message.count({
    where: {
      conversationId,
      senderId: { not: userId },
      isRead: false,
    },
  });

  return formatConversation(conv, userId, conv.messages[0] ?? null, unreadCount);
}

export async function getConversationMessages(
  userId: string,
  conversationId: string,
  query: MessageHistoryQuery
) {
  await assertConversationParticipant(conversationId, userId);

  const skip = (query.page - 1) * query.limit;

  const [newestFirst, total] = await Promise.all([
    prisma.message.findMany({
      where: { conversationId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: query.limit,
      select: messageSelect,
    }),
    prisma.message.count({ where: { conversationId } }),
  ]);

  // Return messages in chronological ascending order for chat rendering
  const messages = newestFirst.reverse();
  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    messages,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasMoreOlder: query.page < totalPages,
    },
  };
}

export async function sendMessage(
  userId: string,
  conversationId: string,
  input: SendMessageInput
) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      participants: {
        select: {
          userId: true,
          user: {
            select: {
              profile: { select: { fullName: true } },
            },
          },
        },
      },
    },
  });

  if (!conversation) {
    throw new AppError('Conversation not found.', 404);
  }

  const senderParticipant = conversation.participants.find((p) => p.userId === userId);
  if (!senderParticipant) {
    throw new AppError('You do not have permission to send messages in this conversation.', 403);
  }

  const recipient = conversation.participants.find((p) => p.userId !== userId);
  const senderName = senderParticipant.user.profile?.fullName ?? 'A peer';
  const preview =
    input.content.length > 90 ? `${input.content.slice(0, 87)}...` : input.content;

  let createdNotification: NotificationDto | null = null;

  const message = await prisma.$transaction(async (tx) => {
    const msg = await tx.message.create({
      data: {
        conversationId,
        senderId: userId,
        content: input.content,
        isRead: false,
      },
      select: messageSelect,
    });

    await tx.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: msg.createdAt },
    });

    if (recipient) {
      createdNotification = await createNotificationInTx(tx, {
        userId: recipient.userId,
        actorId: userId,
        type: NotificationType.NEW_MESSAGE,
        title: `New message from ${senderName}`,
        body: preview,
        linkUrl: `/messages?conversationId=${conversationId}`,
        eventKey: `message:${msg.id}`,
        metadata: {
          conversationId,
          messageId: msg.id,
          senderId: userId,
        },
      });
    }

    return msg;
  });

  // Broadcast only after PostgreSQL transaction succeeds
  emitToConversation(conversationId, 'message:new', { message });

  if (recipient) {
    emitToUser(recipient.userId, 'conversation:activity', {
      conversationId,
      latestMessage: message,
    });
    await emitRealtimeNotification(createdNotification);
  }

  return message;
}

export async function markConversationAsRead(userId: string, conversationId: string) {
  await assertConversationParticipant(conversationId, userId);

  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    const msgResult = await tx.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: now,
      },
    });

    await tx.conversationParticipant.update({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
      data: { lastReadAt: now },
    });

    return msgResult.count;
  });

  if (updated > 0) {
    emitToConversation(conversationId, 'conversation:read', {
      conversationId,
      readerId: userId,
      readAt: now.toISOString(),
    });
  }

  return {
    conversationId,
    markedCount: updated,
    readAt: now.toISOString(),
  };
}
