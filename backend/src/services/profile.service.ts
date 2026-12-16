import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { calculateProfileCompletion } from '../utils/profileCompletion';
import { UpdateProfileInput } from '../validators/profile.validator';

const myProfileSelect = {
  id: true,
  userId: true,
  fullName: true,
  avatarUrl: true,
  college: true,
  course: true,
  yearOfStudy: true,
  bio: true,
  availability: true,
  profileCompletion: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      email: true,
      role: true,
      emailVerified: true,
      createdAt: true,
    },
  },
} satisfies Prisma.ProfileSelect;

const publicProfileSelect = {
  id: true,
  userId: true,
  fullName: true,
  avatarUrl: true,
  college: true,
  course: true,
  yearOfStudy: true,
  bio: true,
  availability: true,
  profileCompletion: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProfileSelect;

const profileSkillsSelect = {
  id: true,
  skillId: true,
  type: true,
  proficiency: true,
  description: true,
  skill: {
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
    },
  },
} satisfies Prisma.UserSkillSelect;

async function fetchProfileSkills(userId: string) {
  return prisma.userSkill.findMany({
    where: { userId },
    orderBy: [{ type: 'asc' }, { createdAt: 'desc' }],
    select: profileSkillsSelect,
  });
}

export type ProfileSkillSummaryDto = Prisma.UserSkillGetPayload<{
  select: typeof profileSkillsSelect;
}>;
export type MyProfileDto = Prisma.ProfileGetPayload<{ select: typeof myProfileSelect }> & {
  skills: ProfileSkillSummaryDto[];
};
export type PublicProfileDto = Prisma.ProfileGetPayload<{ select: typeof publicProfileSelect }> & {
  skills: ProfileSkillSummaryDto[];
};

export async function getMyProfile(userId: string): Promise<MyProfileDto> {
  const [profile, skills] = await Promise.all([
    prisma.profile.findFirst({
      where: {
        userId,
        user: { isActive: true },
      },
      select: myProfileSelect,
    }),
    fetchProfileSkills(userId),
  ]);

  if (!profile) {
    throw new AppError('Student profile not found.', 404);
  }

  return { ...profile, skills };
}

export async function updateMyProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<MyProfileDto> {
  const existing = await prisma.profile.findFirst({
    where: {
      userId,
      user: { isActive: true },
    },
    select: {
      id: true,
      fullName: true,
      college: true,
      course: true,
      yearOfStudy: true,
      bio: true,
      availability: true,
      avatarUrl: true,
    },
  });

  if (!existing) {
    throw new AppError('Student profile not found.', 404);
  }

  // Explicit field allowlist to prevent mass assignment
  const updateData: Prisma.ProfileUpdateInput = {};

  if (input.fullName !== undefined) updateData.fullName = input.fullName;
  if (input.college !== undefined) updateData.college = input.college;
  if (input.course !== undefined) updateData.course = input.course;
  if (input.yearOfStudy !== undefined) updateData.yearOfStudy = input.yearOfStudy;
  if (input.bio !== undefined) updateData.bio = input.bio;
  if (input.availability !== undefined) updateData.availability = input.availability;
  if (input.avatarUrl !== undefined) updateData.avatarUrl = input.avatarUrl;

  const nextProfileCompletion = calculateProfileCompletion({
    fullName: input.fullName !== undefined ? input.fullName : existing.fullName,
    college: input.college !== undefined ? input.college : existing.college,
    course: input.course !== undefined ? input.course : existing.course,
    yearOfStudy: input.yearOfStudy !== undefined ? input.yearOfStudy : existing.yearOfStudy,
    bio: input.bio !== undefined ? input.bio : existing.bio,
    availability: input.availability !== undefined ? input.availability : existing.availability,
    avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : existing.avatarUrl,
  });

  updateData.profileCompletion = nextProfileCompletion;

  const updated = await prisma.profile.update({
    where: { userId },
    data: updateData,
    select: myProfileSelect,
  });
  const skills = await fetchProfileSkills(userId);

  return { ...updated, skills };
}

export async function getPublicProfileByUserId(targetUserId: string): Promise<PublicProfileDto> {
  const [profile, skills] = await Promise.all([
    prisma.profile.findFirst({
      where: {
        userId: targetUserId,
        user: { isActive: true },
      },
      select: publicProfileSelect,
    }),
    fetchProfileSkills(targetUserId),
  ]);

  if (!profile) {
    throw new AppError('Student profile not found.', 404);
  }

  return { ...profile, skills };
}
