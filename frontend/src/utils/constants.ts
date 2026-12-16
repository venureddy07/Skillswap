import { ProficiencyLevel, SkillCategory } from '../types';

export const SKILL_CATEGORIES: Array<{ value: SkillCategory; label: string }> = [
  { value: 'PROGRAMMING', label: 'Programming' },
  { value: 'WEB_DEVELOPMENT', label: 'Web Development' },
  { value: 'DATA_SCIENCE', label: 'Data Science' },
  { value: 'ARTIFICIAL_INTELLIGENCE', label: 'Artificial Intelligence' },
  { value: 'DESIGN', label: 'Design' },
  { value: 'COMMUNICATION', label: 'Communication' },
  { value: 'BUSINESS', label: 'Business' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'PHOTOGRAPHY', label: 'Photography' },
  { value: 'VIDEO_EDITING', label: 'Video Editing' },
  { value: 'LANGUAGES', label: 'Languages' },
  { value: 'OTHER', label: 'Other' },
];

export const PROFICIENCY_LEVELS: Array<{ value: ProficiencyLevel; label: string }> = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
  { value: 'EXPERT', label: 'Expert' },
];

export const ACADEMIC_YEAR_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
  { value: '5', label: '5th Year (Integrated / Masters)' },
  { value: '6', label: '6th Year / Graduate' },
  { value: '7', label: '7th Year / Doctoral' },
  { value: '8', label: '8th Year / Doctoral' },
];

export function formatAcademicYear(year: number): string {
  const match = ACADEMIC_YEAR_OPTIONS.find((item) => Number(item.value) === year);
  return match ? match.label : `Year ${year}`;
}

export function formatSkillCategory(category: SkillCategory): string {
  const match = SKILL_CATEGORIES.find((item) => item.value === category);
  return match ? match.label : category;
}

export function formatProficiencyLevel(level: ProficiencyLevel): string {
  const match = PROFICIENCY_LEVELS.find((item) => item.value === level);
  return match ? match.label : level;
}
