import { z } from 'zod';

export const matchesQuerySchema = z.object({
  type: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v.toUpperCase() : 'ALL'))
    .pipe(z.enum(['ALL', 'RECIPROCAL', 'ONE_WAY'])),
  page: z.coerce
    .number({ invalid_type_error: 'Page must be a positive integer' })
    .int('Page must be an integer')
    .min(1, 'Page must be at least 1')
    .default(1),
  limit: z.coerce
    .number({ invalid_type_error: 'Limit must be a positive integer' })
    .int('Limit must be an integer')
    .min(1, 'Limit must be between 1 and 50')
    .max(50, 'Limit must be between 1 and 50')
    .default(12),
});

export type MatchesQueryInput = z.infer<typeof matchesQuerySchema>;
