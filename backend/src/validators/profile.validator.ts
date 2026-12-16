import { z } from 'zod';

const optionalNullableText = (maxLength: number, label: string) =>
  z
    .union([
      z.string().trim().max(maxLength, `${label} must be at most ${maxLength} characters`),
      z.null(),
    ])
    .optional()
    .transform((value) => {
      if (value === undefined) return undefined;
      if (value === null || value === '') return null;
      return value;
    });

const optionalNullableHttpUrl = z
  .union([z.string().trim(), z.null()])
  .optional()
  .superRefine((value, ctx) => {
    if (value === undefined || value === null || value === '') return;

    if (value.length > 500) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Profile image URL must be at most 500 characters',
      });
      return;
    }

    try {
      const parsed = new URL(value);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Profile image URL must start with http:// or https://',
        });
      }
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please enter a valid image URL',
      });
    }
  })
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    return value;
  });

export const updateProfileSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name must be at most 100 characters')
      .optional(),
    college: z
      .string()
      .trim()
      .min(2, 'College or university must be at least 2 characters')
      .max(150, 'College name must be at most 150 characters')
      .optional(),
    course: z
      .string()
      .trim()
      .min(2, 'Course or major must be at least 2 characters')
      .max(120, 'Course name must be at most 120 characters')
      .optional(),
    yearOfStudy: z.coerce
      .number({ invalid_type_error: 'Academic year must be a number' })
      .int('Academic year must be a whole number')
      .min(1, 'Academic year must be between 1 and 8')
      .max(8, 'Academic year must be between 1 and 8')
      .optional(),
    bio: optionalNullableText(1000, 'Bio'),
    availability: optionalNullableText(250, 'Availability'),
    avatarUrl: optionalNullableHttpUrl,
  })
  .strict();

export const userIdParamSchema = z.object({
  userId: z.string().uuid('Invalid student user ID'),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
