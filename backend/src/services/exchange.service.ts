import { ExchangeStatus, NotificationType, Prisma, RequestStatus, SkillType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import {
  CreateExchangeRequestInput,
  ExchangeListQuery,
  RequestListQuery,
  UpdateExchangeStatusInput,
} from '../validators/exchange.validator';
import {
  createNotificationInTx,
  emitRealtimeNotification,
  NotificationDto,
} from './notification.service';

const publicStudentSelect = {
  id: true,
  profile: {
    select: {
      userId: true,
      fullName: true,
      avatarUrl: true,
      college: true,
      course: true,
      yearOfStudy: true,
      availability: true,
    },
  },
} satisfies Prisma.UserSelect;

const skillSummarySelect = {
  id: true,
  name: true,
  slug: true,
  category: true,
} satisfies Prisma.SkillSelect;

const exchangeRequestSelect = {
  id: true,
  senderId: true,
  receiverId: true,
  skillOfferedId: true,
  skillRequestedId: true,
  message: true,
  status: true,
  respondedAt: true,
  createdAt: true,
  updatedAt: true,
  sender: { select: publicStudentSelect },
  receiver: { select: publicStudentSelect },
  skillOffered: { select: skillSummarySelect },
  skillRequested: { select: skillSummarySelect },
  exchange: {
    select: {
      id: true,
      status: true,
      startedAt: true,
      completedAt: true,
    },
  },
} satisfies Prisma.ExchangeRequestSelect;

const exchangeSelect = {
  id: true,
  requestId: true,
  studentAId: true,
  studentBId: true,
  skillAId: true,
  skillBId: true,
  status: true,
  startedAt: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
  studentA: { select: publicStudentSelect },
  studentB: { select: publicStudentSelect },
  skillA: { select: skillSummarySelect },
  skillB: { select: skillSummarySelect },
  request: {
    select: {
      id: true,
      message: true,
      status: true,
      respondedAt: true,
      createdAt: true,
    },
  },
} satisfies Prisma.ExchangeSelect;

export async function createExchangeRequest(
  senderId: string,
  input: CreateExchangeRequestInput
) {
  if (senderId === input.receiverId) {
    throw new AppError('You cannot send an exchange request to yourself.', 400);
  }

  if (input.skillOfferedId === input.skillRequestedId) {
    throw new AppError('Offered skill and requested skill must be different.', 400);
  }

  const [receiver, senderOffersSkill, receiverOffersSkill, receiverWantsOfferedSkill] =
    await Promise.all([
      prisma.user.findFirst({
        where: {
          id: input.receiverId,
          isActive: true,
          profile: { isNot: null },
        },
        select: { id: true },
      }),
      prisma.userSkill.findUnique({
        where: {
          userId_skillId_type: {
            userId: senderId,
            skillId: input.skillOfferedId,
            type: SkillType.TEACH,
          },
        },
        select: { id: true },
      }),
      prisma.userSkill.findUnique({
        where: {
          userId_skillId_type: {
            userId: input.receiverId,
            skillId: input.skillRequestedId,
            type: SkillType.TEACH,
          },
        },
        select: { id: true },
      }),
      prisma.userSkill.findUnique({
        where: {
          userId_skillId_type: {
            userId: input.receiverId,
            skillId: input.skillOfferedId,
            type: SkillType.LEARN,
          },
        },
        select: { id: true },
      }),
    ]);

  if (!receiver) {
    throw new AppError('Recipient student was not found.', 404);
  }

  if (!senderOffersSkill) {
    throw new AppError(
      'You must have the offered skill listed under "Skills I Can Teach" before sending this request.',
      400
    );
  }

  if (!receiverOffersSkill) {
    throw new AppError(
      'The selected student does not currently offer the requested skill.',
      400
    );
  }

  // Prevent duplicate pending requests or active exchanges for the same skill arrangement
  const [duplicatePendingRequest, duplicateActiveExchange] = await Promise.all([
    prisma.exchangeRequest.findFirst({
      where: {
        status: RequestStatus.PENDING,
        OR: [
          {
            senderId,
            receiverId: input.receiverId,
            skillOfferedId: input.skillOfferedId,
            skillRequestedId: input.skillRequestedId,
          },
          {
            senderId: input.receiverId,
            receiverId: senderId,
            skillOfferedId: input.skillRequestedId,
            skillRequestedId: input.skillOfferedId,
          },
        ],
      },
      select: { id: true },
    }),
    prisma.exchange.findFirst({
      where: {
        status: ExchangeStatus.ACTIVE,
        OR: [
          {
            studentAId: senderId,
            studentBId: input.receiverId,
            skillAId: input.skillOfferedId,
            skillBId: input.skillRequestedId,
          },
          {
            studentAId: input.receiverId,
            studentBId: senderId,
            skillAId: input.skillRequestedId,
            skillBId: input.skillOfferedId,
          },
        ],
      },
      select: { id: true },
    }),
  ]);

  if (duplicatePendingRequest || duplicateActiveExchange) {
    throw new AppError(
      'An active exchange or pending request already exists between you and this student for these skills.',
      409
    );
  }

  let createdNotification: NotificationDto | null = null;

  const request = await prisma.$transaction(async (tx) => {
    const createdReq = await tx.exchangeRequest.create({
      data: {
        senderId,
        receiverId: input.receiverId,
        skillOfferedId: input.skillOfferedId,
        skillRequestedId: input.skillRequestedId,
        message: input.message,
        status: RequestStatus.PENDING,
      },
      select: exchangeRequestSelect,
    });

    const senderName = createdReq.sender.profile?.fullName ?? 'A student';
    createdNotification = await createNotificationInTx(tx, {
      userId: input.receiverId,
      actorId: senderId,
      type: NotificationType.NEW_REQUEST,
      title: `New exchange request from ${senderName}`,
      body: `${senderName} offered ${createdReq.skillOffered.name} to learn ${createdReq.skillRequested.name}.`,
      linkUrl: '/exchange-requests',
      eventKey: `request:${createdReq.id}:NEW_REQUEST`,
      metadata: {
        requestId: createdReq.id,
        senderId,
      },
    });

    return createdReq;
  });

  await emitRealtimeNotification(createdNotification);

  return {
    request,
    isReciprocalProposal: Boolean(receiverWantsOfferedSkill),
  };
}

export async function listSentRequests(userId: string, query: RequestListQuery) {
  const where: Prisma.ExchangeRequestWhereInput = { senderId: userId };
  if (query.status) {
    where.status = query.status;
  }

  return prisma.exchangeRequest.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: exchangeRequestSelect,
  });
}

export async function listReceivedRequests(userId: string, query: RequestListQuery) {
  const where: Prisma.ExchangeRequestWhereInput = { receiverId: userId };
  if (query.status) {
    where.status = query.status;
  }

  return prisma.exchangeRequest.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: exchangeRequestSelect,
  });
}

export async function getExchangeRequestById(userId: string, requestId: string) {
  const request = await prisma.exchangeRequest.findUnique({
    where: { id: requestId },
    select: exchangeRequestSelect,
  });

  if (!request) {
    throw new AppError('Exchange request not found.', 404);
  }

  if (request.senderId !== userId && request.receiverId !== userId) {
    throw new AppError('You do not have permission to view this exchange request.', 403);
  }

  return request;
}

export async function acceptExchangeRequest(userId: string, requestId: string) {
  let createdNotification: NotificationDto | null = null;

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.exchangeRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        senderId: true,
        receiverId: true,
        skillOfferedId: true,
        skillRequestedId: true,
        status: true,
      },
    });

    if (!existing) {
      throw new AppError('Exchange request not found.', 404);
    }

    if (existing.receiverId !== userId) {
      throw new AppError('Only the intended recipient can accept this exchange request.', 403);
    }

    if (existing.status !== RequestStatus.PENDING) {
      throw new AppError(
        `Only pending requests can be accepted (current status: ${existing.status}).`,
        409
      );
    }

    // Atomic conditional update guards against concurrent acceptance calls
    const updatedCount = await tx.exchangeRequest.updateMany({
      where: {
        id: requestId,
        receiverId: userId,
        status: RequestStatus.PENDING,
      },
      data: {
        status: RequestStatus.ACCEPTED,
        respondedAt: new Date(),
      },
    });

    if (updatedCount.count === 0) {
      throw new AppError('This exchange request has already been processed.', 409);
    }

    const exchange = await tx.exchange.create({
      data: {
        requestId: existing.id,
        studentAId: existing.senderId,
        studentBId: existing.receiverId,
        skillAId: existing.skillOfferedId,
        skillBId: existing.skillRequestedId,
        status: ExchangeStatus.ACTIVE,
      },
      select: exchangeSelect,
    });

    const request = await tx.exchangeRequest.findUniqueOrThrow({
      where: { id: requestId },
      select: exchangeRequestSelect,
    });

    const receiverName = request.receiver.profile?.fullName ?? 'Your peer';
    createdNotification = await createNotificationInTx(tx, {
      userId: existing.senderId,
      actorId: userId,
      type: NotificationType.REQUEST_ACCEPTED,
      title: `${receiverName} accepted your exchange request`,
      body: `Your ${request.skillOffered.name} ↔ ${request.skillRequested.name} exchange is now active.`,
      linkUrl: `/exchanges/${exchange.id}`,
      eventKey: `request:${request.id}:ACCEPTED`,
      metadata: {
        requestId: request.id,
        exchangeId: exchange.id,
      },
    });

    return { request, exchange };
  });

  await emitRealtimeNotification(createdNotification);
  return result;
}

export async function rejectExchangeRequest(userId: string, requestId: string) {
  let createdNotification: NotificationDto | null = null;

  const request = await prisma.$transaction(async (tx) => {
    const existing = await tx.exchangeRequest.findUnique({
      where: { id: requestId },
      select: { id: true, senderId: true, receiverId: true, status: true },
    });

    if (!existing) {
      throw new AppError('Exchange request not found.', 404);
    }

    if (existing.receiverId !== userId) {
      throw new AppError('Only the intended recipient can reject this exchange request.', 403);
    }

    if (existing.status !== RequestStatus.PENDING) {
      throw new AppError(
        `Only pending requests can be rejected (current status: ${existing.status}).`,
        409
      );
    }

    const updatedCount = await tx.exchangeRequest.updateMany({
      where: {
        id: requestId,
        receiverId: userId,
        status: RequestStatus.PENDING,
      },
      data: {
        status: RequestStatus.REJECTED,
        respondedAt: new Date(),
      },
    });

    if (updatedCount.count === 0) {
      throw new AppError('This exchange request has already been processed.', 409);
    }

    const updatedRequest = await tx.exchangeRequest.findUniqueOrThrow({
      where: { id: requestId },
      select: exchangeRequestSelect,
    });

    const receiverName = updatedRequest.receiver.profile?.fullName ?? 'The recipient';
    createdNotification = await createNotificationInTx(tx, {
      userId: existing.senderId,
      actorId: userId,
      type: NotificationType.REQUEST_REJECTED,
      title: 'Exchange request declined',
      body: `${receiverName} declined your request for ${updatedRequest.skillRequested.name}.`,
      linkUrl: '/exchange-requests',
      eventKey: `request:${updatedRequest.id}:REJECTED`,
      metadata: {
        requestId: updatedRequest.id,
        event: 'REQUEST_REJECTED',
      },
    });

    return updatedRequest;
  });

  await emitRealtimeNotification(createdNotification);
  return request;
}

export async function cancelExchangeRequest(userId: string, requestId: string) {
  let createdNotification: NotificationDto | null = null;

  const request = await prisma.$transaction(async (tx) => {
    const existing = await tx.exchangeRequest.findUnique({
      where: { id: requestId },
      select: { id: true, senderId: true, receiverId: true, status: true },
    });

    if (!existing) {
      throw new AppError('Exchange request not found.', 404);
    }

    if (existing.senderId !== userId) {
      throw new AppError('Only the sender can cancel this exchange request.', 403);
    }

    if (existing.status !== RequestStatus.PENDING) {
      throw new AppError(
        `Only pending requests can be cancelled (current status: ${existing.status}).`,
        409
      );
    }

    const updatedCount = await tx.exchangeRequest.updateMany({
      where: {
        id: requestId,
        senderId: userId,
        status: RequestStatus.PENDING,
      },
      data: {
        status: RequestStatus.CANCELLED,
        respondedAt: new Date(),
      },
    });

    if (updatedCount.count === 0) {
      throw new AppError('This exchange request has already been processed.', 409);
    }

    const updatedRequest = await tx.exchangeRequest.findUniqueOrThrow({
      where: { id: requestId },
      select: exchangeRequestSelect,
    });

    const senderName = updatedRequest.sender.profile?.fullName ?? 'A student';
    createdNotification = await createNotificationInTx(tx, {
      userId: existing.receiverId,
      actorId: userId,
      type: NotificationType.REQUEST_REJECTED,
      title: 'Exchange request cancelled',
      body: `${senderName} cancelled their pending request for ${updatedRequest.skillRequested.name}.`,
      linkUrl: '/exchange-requests',
      eventKey: `request:${updatedRequest.id}:CANCELLED`,
      metadata: {
        requestId: updatedRequest.id,
        event: 'REQUEST_CANCELLED',
      },
    });

    return updatedRequest;
  });

  await emitRealtimeNotification(createdNotification);
  return request;
}

export async function listMyExchanges(userId: string, query: ExchangeListQuery) {
  const where: Prisma.ExchangeWhereInput = {
    OR: [{ studentAId: userId }, { studentBId: userId }],
  };

  if (query.status) {
    where.status = query.status;
  }

  return prisma.exchange.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: exchangeSelect,
  });
}

export async function getExchangeById(userId: string, exchangeId: string) {
  const exchange = await prisma.exchange.findUnique({
    where: { id: exchangeId },
    select: exchangeSelect,
  });

  if (!exchange) {
    throw new AppError('Exchange not found.', 404);
  }

  if (exchange.studentAId !== userId && exchange.studentBId !== userId) {
    throw new AppError('You do not have permission to view this exchange.', 403);
  }

  return exchange;
}

export async function updateExchangeStatus(
  userId: string,
  exchangeId: string,
  input: UpdateExchangeStatusInput
) {
  let createdNotification: NotificationDto | null = null;

  const exchange = await prisma.$transaction(async (tx) => {
    const existing = await tx.exchange.findUnique({
      where: { id: exchangeId },
      select: {
        id: true,
        requestId: true,
        studentAId: true,
        studentBId: true,
        status: true,
      },
    });

    if (!existing) {
      throw new AppError('Exchange not found.', 404);
    }

    if (existing.studentAId !== userId && existing.studentBId !== userId) {
      throw new AppError('You do not have permission to update this exchange.', 403);
    }

    if (existing.status !== ExchangeStatus.ACTIVE) {
      throw new AppError(
        `Only active exchanges can be updated (current status: ${existing.status}).`,
        409
      );
    }

    const nextStatus =
      input.status === 'COMPLETED' ? ExchangeStatus.COMPLETED : ExchangeStatus.CANCELLED;

    const updatedCount = await tx.exchange.updateMany({
      where: {
        id: exchangeId,
        status: ExchangeStatus.ACTIVE,
      },
      data: {
        status: nextStatus,
        completedAt: nextStatus === ExchangeStatus.COMPLETED ? new Date() : null,
      },
    });

    if (updatedCount.count === 0) {
      throw new AppError('This exchange has already been updated.', 409);
    }

    if (nextStatus === ExchangeStatus.COMPLETED) {
      await tx.exchangeRequest.update({
        where: { id: existing.requestId },
        data: { status: RequestStatus.COMPLETED },
      });
    }

    const updatedExchange = await tx.exchange.findUniqueOrThrow({
      where: { id: exchangeId },
      select: exchangeSelect,
    });

    const otherUserId =
      existing.studentAId === userId ? existing.studentBId : existing.studentAId;
    const actorName =
      (existing.studentAId === userId
        ? updatedExchange.studentA.profile?.fullName
        : updatedExchange.studentB.profile?.fullName) ?? 'Your peer';

    createdNotification = await createNotificationInTx(tx, {
      userId: otherUserId,
      actorId: userId,
      type: NotificationType.EXCHANGE_COMPLETED,
      title:
        nextStatus === ExchangeStatus.COMPLETED
          ? `${actorName} marked your exchange as completed`
          : `${actorName} cancelled your exchange`,
      body:
        nextStatus === ExchangeStatus.COMPLETED
          ? `Your ${updatedExchange.skillA.name} ↔ ${updatedExchange.skillB.name} exchange is now completed.`
          : `Your ${updatedExchange.skillA.name} ↔ ${updatedExchange.skillB.name} exchange was cancelled.`,
      linkUrl: `/exchanges/${updatedExchange.id}`,
      eventKey: `exchange:${updatedExchange.id}:${nextStatus}`,
      metadata: {
        exchangeId: updatedExchange.id,
        event: nextStatus === ExchangeStatus.COMPLETED ? 'EXCHANGE_COMPLETED' : 'EXCHANGE_CANCELLED',
      },
    });

    return updatedExchange;
  });

  await emitRealtimeNotification(createdNotification);
  return exchange;
}
