import { z } from 'zod';
import { passwordSchema } from './auth.validator';

export const AVAILABILITY_SLOT_VALUES = [
  'WEEKDAY_MORNING',
  'WEEKDAY_AFTERNOON',
  'WEEKDAY_EVENING',
  'WEEKEND_MORNING',
  'WEEKEND_AFTERNOON',
  'WEEKEND_EVENING',
] as const;

function isValidTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const updateSettingsSchema = z
  .object({
    timezone: z
      .string()
      .trim()
      .min(1, 'Timezone is required')
      .max(64, 'Timezone identifier is too long')
      .refine(isValidTimeZone, 'Please provide a valid IANA timezone (e.g., UTC, Asia/Kolkata)')
      .optional(),
    availabilitySlots: z
      .array(z.enum(AVAILABILITY_SLOT_VALUES))
      .max(6)
      .transform((arr) => [...new Set(arr)])
      .optional(),
  })
  .strict()
  .refine((data) => data.timezone !== undefined || data.availabilitySlots !== undefined, {
    message: 'Provide at least one preference field to update.',
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
  })
  .strict();

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
