import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(100, 'Password must be at most 100 characters long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must be at most 100 characters'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .max(255, 'Email address is too long')
    .transform((value) => value.toLowerCase()),
  password: passwordSchema,
  college: z
    .string()
    .trim()
    .min(2, 'College or university is required')
    .max(150, 'College name must be at most 150 characters'),
  course: z
    .string()
    .trim()
    .min(2, 'Course or degree program is required')
    .max(120, 'Course name must be at most 120 characters'),
  yearOfStudy: z.coerce
    .number({ invalid_type_error: 'Academic year must be a number' })
    .int('Academic year must be a whole number')
    .min(1, 'Academic year must be between 1 and 8')
    .max(8, 'Academic year must be between 1 and 8'),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Password is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
