import { z } from 'zod';

export const notificationListQuerySchema = z.object({
  page: z.coerce
    .number({ invalid_type_error: 'Page must be a positive integer' })
    .int()
    .min(1)
    .default(1),
  limit: z.coerce
    .number({ invalid_type_error: 'Limit must be a positive integer' })
    .int()
    .min(1)
    .max(50)
    .default(20),
  unreadOnly: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
});

export const notificationIdParamSchema = z.object({
  notificationId: z.string().uuid('Invalid notification ID'),
});

export type NotificationListQuery = z.infer<typeof notificationListQuerySchema>;
