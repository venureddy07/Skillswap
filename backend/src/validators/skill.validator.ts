import { ProficiencyLevel, SkillCategory, SkillType } from '@prisma/client';
import { z } from 'zod';

const skillTypeSchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .pipe(
    z.enum(['TEACH', 'LEARN', 'OFFERED', 'WANTED'], {
      errorMap: () => ({ message: 'Skill type must be OFFERED (TEACH) or WANTED (LEARN)' }),
    })
  )
  .transform((val): SkillType => {
    if (val === 'OFFERED' || val === 'TEACH') return SkillType.TEACH;
    return SkillType.LEARN;
  });

const proficiencySchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .pipe(z.nativeEnum(ProficiencyLevel));

const categorySchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .pipe(z.nativeEnum(SkillCategory));

const optionalNullableDescription = z
  .union([
    z.string().trim().max(500, 'Description must be 500 characters or fewer'),
    z.null(),
  ])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    return value;
  });

export const browseSkillsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  category: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 && v.toUpperCase() !== 'ALL' ? v : undefined))
    .pipe(categorySchema.optional()),
});

export const skillIdParamSchema = z.object({
  skillId: z.string().uuid('Invalid skill ID'),
});

export const userSkillIdParamSchema = z.object({
  userSkillId: z.string().uuid('Invalid user skill ID'),
});

export const addUserSkillSchema = z
  .object({
    skillId: z.string().uuid('Please select a valid skill'),
    type: skillTypeSchema,
    proficiency: proficiencySchema,
    description: optionalNullableDescription,
  })
  .strict();

export const updateUserSkillSchema = z
  .object({
    type: skillTypeSchema.optional(),
    proficiency: proficiencySchema.optional(),
    description: optionalNullableDescription,
  })
  .strict()
  .refine(
    (data) =>
      data.type !== undefined ||
      data.proficiency !== undefined ||
      data.description !== undefined,
    { message: 'Provide at least one field to update' }
  );

export type BrowseSkillsQuery = z.infer<typeof browseSkillsQuerySchema>;
export type AddUserSkillInput = z.infer<typeof addUserSkillSchema>;
export type UpdateUserSkillInput = z.infer<typeof updateUserSkillSchema>;
