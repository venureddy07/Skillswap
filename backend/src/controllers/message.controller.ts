import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createOrGetConversation,
  getConversationById,
  getConversationMessages,
  listConversations,
  markConversationAsRead,
  sendMessage,
} from '../services/message.service';
import {
  CreateConversationInput,
  MessageHistoryQuery,
  SendMessageInput,
} from '../validators/message.validator';

export const listConversationsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const conversations = await listConversations(req.user.id);

  res.status(200).json({
    success: true,
    data: { conversations },
  });
});

export const createConversationHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await createOrGetConversation(
    req.user.id,
    req.body as CreateConversationInput
  );

  res.status(result.created ? 201 : 200).json({
    success: true,
    data: {
      created: result.created,
      conversation: result.conversation,
    },
  });
});

export const getConversationHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const conversation = await getConversationById(
    req.user.id,
    String(req.params.conversationId)
  );

  res.status(200).json({
    success: true,
    data: { conversation },
  });
});

export const getMessagesHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await getConversationMessages(
    req.user.id,
    String(req.params.conversationId),
    req.query as unknown as MessageHistoryQuery
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const sendMessageHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const message = await sendMessage(
    req.user.id,
    String(req.params.conversationId),
    req.body as SendMessageInput
  );

  res.status(201).json({
    success: true,
    data: { message },
  });
});

export const markConversationReadHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await markConversationAsRead(
    req.user.id,
    String(req.params.conversationId)
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});
