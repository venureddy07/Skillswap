export interface ProfileCompletionFields {
  fullName?: string | null;
  college?: string | null;
  course?: string | null;
  yearOfStudy?: number | null;
  bio?: string | null;
  availability?: string | null;
  avatarUrl?: string | null;
}

const hasText = (value?: string | null): boolean => Boolean(value && value.trim().length > 0);

/**
 * Computes profile completion percentage strictly from supported Profile columns:
 * - fullName (15%)
 * - college (15%)
 * - course (15%)
 * - yearOfStudy (15%)
 * - bio (15%)
 * - availability (15%)
 * - avatarUrl (10%)
 */
export function calculateProfileCompletion(fields: ProfileCompletionFields): number {
  let score = 0;

  if (hasText(fields.fullName)) score += 15;
  if (hasText(fields.college)) score += 15;
  if (hasText(fields.course)) score += 15;
  if (typeof fields.yearOfStudy === 'number' && fields.yearOfStudy >= 1) score += 15;
  if (hasText(fields.bio)) score += 15;
  if (hasText(fields.availability)) score += 15;
  if (hasText(fields.avatarUrl)) score += 10;

  return Math.min(100, Math.max(0, score));
}
