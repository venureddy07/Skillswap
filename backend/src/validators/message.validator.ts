import { z } from 'zod';

export const createConversationSchema = z
  .object({
    participantId: z.string().uuid('Invalid participant student ID'),
    exchangeId: z.string().uuid('Invalid exchange ID').optional(),
  })
  .strict();

export const conversationIdParamSchema = z.object({
  conversationId: z.string().uuid('Invalid conversation ID'),
});

export const messageHistoryQuerySchema = z.object({
  page: z.coerce
    .number({ invalid_type_error: 'Page must be a positive integer' })
    .int()
    .min(1)
    .default(1),
  limit: z.coerce
    .number({ invalid_type_error: 'Limit must be a positive integer' })
    .int()
    .min(1)
    .max(100)
    .default(30),
});

export const sendMessageSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, 'Message cannot be empty')
      .max(2000, 'Message must be 2000 characters or fewer'),
  })
  .strict();

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type MessageHistoryQuery = z.infer<typeof messageHistoryQuerySchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
