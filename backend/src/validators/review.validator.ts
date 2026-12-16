import { z } from 'zod';

const optionalNullableComment = z
  .union([
    z.string().trim().max(1000, 'Feedback comment must be 1000 characters or fewer'),
    z.null(),
  ])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    return value;
  });

export const createReviewSchema = z
  .object({
    exchangeId: z.string().uuid('Invalid exchange ID'),
    rating: z
      .number({ invalid_type_error: 'Rating must be an integer between 1 and 5' })
      .int('Rating must be an integer between 1 and 5')
      .min(1, 'Rating must be at least 1 star')
      .max(5, 'Rating cannot exceed 5 stars'),
    comment: optionalNullableComment,
  })
  .strict();

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
