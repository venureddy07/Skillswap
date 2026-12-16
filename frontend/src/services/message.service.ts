import { IS_DEMO_MODE } from '../config/demo';
import {
  demoCreateOrGetConversation,
  demoFetchConversationById,
  demoFetchConversationMessages,
  demoFetchConversations,
  demoMarkConversationRead,
  demoSendMessage,
} from '../demo/demoStore';
import { ConversationDto, MessageDto } from '../types';
import { api } from './api';

export interface MessagesHistoryResponse {
  messages: MessageDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMoreOlder: boolean;
  };
}

export async function fetchConversations(): Promise<ConversationDto[]> {
  if (IS_DEMO_MODE) {
    return demoFetchConversations();
  }
  const response = await api.get<{
    success: boolean;
    data: { conversations: ConversationDto[] };
  }>('/conversations');
  return response.data.data.conversations;
}

export async function createOrGetConversation(payload: {
  participantId: string;
  exchangeId?: string;
}): Promise<{ created: boolean; conversation: ConversationDto }> {
  if (IS_DEMO_MODE) {
    return demoCreateOrGetConversation(payload);
  }
  const response = await api.post<{
    success: boolean;
    data: { created: boolean; conversation: ConversationDto };
  }>('/conversations', payload);
  return response.data.data;
}

export async function fetchConversationById(conversationId: string): Promise<ConversationDto> {
  if (IS_DEMO_MODE) {
    return demoFetchConversationById(conversationId);
  }
  const response = await api.get<{
    success: boolean;
    data: { conversation: ConversationDto };
  }>(`/conversations/${conversationId}`);
  return response.data.data.conversation;
}

export async function fetchConversationMessages(
  conversationId: string,
  params?: { page?: number; limit?: number }
): Promise<MessagesHistoryResponse> {
  if (IS_DEMO_MODE) {
    return demoFetchConversationMessages(conversationId, params);
  }
  const response = await api.get<{
    success: boolean;
    data: MessagesHistoryResponse;
  }>(`/conversations/${conversationId}/messages`, {
    params: {
      page: params?.page ?? 1,
      limit: params?.limit ?? 30,
    },
  });
  return response.data.data;
}

export async function sendMessageRest(
  conversationId: string,
  content: string
): Promise<MessageDto> {
  if (IS_DEMO_MODE) {
    return demoSendMessage(conversationId, content);
  }
  const response = await api.post<{
    success: boolean;
    data: { message: MessageDto };
  }>(`/conversations/${conversationId}/messages`, { content });
  return response.data.data.message;
}

export async function markConversationRead(
  conversationId: string
): Promise<{ conversationId: string; markedCount: number; readAt: string }> {
  if (IS_DEMO_MODE) {
    return demoMarkConversationRead(conversationId);
  }
  const response = await api.patch<{
    success: boolean;
    data: { conversationId: string; markedCount: number; readAt: string };
  }>(`/conversations/${conversationId}/read`);
  return response.data.data;
}
