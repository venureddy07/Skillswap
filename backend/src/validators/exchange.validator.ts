import { ExchangeStatus, RequestStatus } from '@prisma/client';
import { z } from 'zod';

export const createExchangeRequestSchema = z
  .object({
    receiverId: z.string().uuid('Invalid recipient student ID'),
    skillOfferedId: z.string().uuid('Please select a valid offered skill'),
    skillRequestedId: z.string().uuid('Please select a valid requested skill'),
    message: z
      .string()
      .trim()
      .min(5, 'Please include an introductory message (at least 5 characters)')
      .max(1000, 'Introductory message must be 1000 characters or fewer'),
  })
  .strict();

export const requestListQuerySchema = z.object({
  status: z
    .string()
    .trim()
    .optional()
    .transform((val) =>
      val && val.length > 0 && val.toUpperCase() !== 'ALL' ? val.toUpperCase() : undefined
    )
    .pipe(z.nativeEnum(RequestStatus).optional()),
});

export const requestIdParamSchema = z.object({
  requestId: z.string().uuid('Invalid exchange request ID'),
});

export const exchangeListQuerySchema = z.object({
  status: z
    .string()
    .trim()
    .optional()
    .transform((val) =>
      val && val.length > 0 && val.toUpperCase() !== 'ALL' ? val.toUpperCase() : undefined
    )
    .pipe(z.nativeEnum(ExchangeStatus).optional()),
});

export const exchangeIdParamSchema = z.object({
  exchangeId: z.string().uuid('Invalid exchange ID'),
});

export const updateExchangeStatusSchema = z
  .object({
    status: z.enum(['COMPLETED', 'CANCELLED'], {
      errorMap: () => ({ message: 'Status must be COMPLETED or CANCELLED' }),
    }),
  })
  .strict();

export type CreateExchangeRequestInput = z.infer<typeof createExchangeRequestSchema>;
export type RequestListQuery = z.infer<typeof requestListQuerySchema>;
export type ExchangeListQuery = z.infer<typeof exchangeListQuerySchema>;
export type UpdateExchangeStatusInput = z.infer<typeof updateExchangeStatusSchema>;
