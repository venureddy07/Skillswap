import { Prisma, SkillType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import {
  AddUserSkillInput,
  BrowseSkillsQuery,
  UpdateUserSkillInput,
} from '../validators/skill.validator';

const userSkillSelect = {
  id: true,
  userId: true,
  skillId: true,
  type: true,
  proficiency: true,
  description: true,
  createdAt: true,
  updatedAt: true,
  skill: {
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
    },
  },
} satisfies Prisma.UserSkillSelect;

export type UserSkillDto = Prisma.UserSkillGetPayload<{ select: typeof userSkillSelect }>;

export async function browseSkills(query: BrowseSkillsQuery) {
  const where: Prisma.SkillWhereInput = {};

  if (query.category) {
    where.category = query.category;
  }

  if (query.search) {
    where.name = {
      contains: query.search,
      mode: 'insensitive',
    };
  }

  const skills = await prisma.skill.findMany({
    where,
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
      createdAt: true,
    },
  });

  if (skills.length === 0) {
    return [];
  }

  const skillIds = skills.map((s) => s.id);
  const groupedCounts = await prisma.userSkill.groupBy({
    by: ['skillId', 'type'],
    where: {
      skillId: { in: skillIds },
      user: { isActive: true },
    },
    _count: {
      _all: true,
    },
  });

  const countMap = new Map<string, { teachersCount: number; learnersCount: number }>();
  for (const row of groupedCounts) {
    const entry = countMap.get(row.skillId) ?? { teachersCount: 0, learnersCount: 0 };
    if (row.type === SkillType.TEACH) {
      entry.teachersCount = row._count._all;
    } else if (row.type === SkillType.LEARN) {
      entry.learnersCount = row._count._all;
    }
    countMap.set(row.skillId, entry);
  }

  return skills.map((skill) => {
    const counts = countMap.get(skill.id) ?? { teachersCount: 0, learnersCount: 0 };
    return {
      ...skill,
      teachersCount: counts.teachersCount,
      learnersCount: counts.learnersCount,
    };
  });
}

export async function getSkillById(skillId: string) {
  const skill = await prisma.skill.findUnique({
    where: { id: skillId },
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!skill) {
    throw new AppError('Skill not found.', 404);
  }

  const activeUserSkills = await prisma.userSkill.findMany({
    where: {
      skillId,
      user: { isActive: true },
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      type: true,
      proficiency: true,
      description: true,
      user: {
        select: {
          id: true,
          profile: {
            select: {
              fullName: true,
              avatarUrl: true,
              college: true,
              course: true,
              yearOfStudy: true,
              availability: true,
            },
          },
        },
      },
    },
  });

  const formatEntry = (entry: (typeof activeUserSkills)[number]) => ({
    userSkillId: entry.id,
    userId: entry.user.id,
    type: entry.type,
    proficiency: entry.proficiency,
    description: entry.description,
    student: entry.user.profile
      ? {
          userId: entry.user.id,
          fullName: entry.user.profile.fullName,
          avatarUrl: entry.user.profile.avatarUrl,
          college: entry.user.profile.college,
          course: entry.user.profile.course,
          yearOfStudy: entry.user.profile.yearOfStudy,
          availability: entry.user.profile.availability,
        }
      : null,
  });

  const teachers = activeUserSkills
    .filter((item) => item.type === SkillType.TEACH && item.user.profile !== null)
    .map(formatEntry);

  const learners = activeUserSkills
    .filter((item) => item.type === SkillType.LEARN && item.user.profile !== null)
    .map(formatEntry);

  return {
    ...skill,
    teachersCount: teachers.length,
    learnersCount: learners.length,
    teachers,
    learners,
  };
}

export async function getMySkills(userId: string) {
  const skills = await prisma.userSkill.findMany({
    where: { userId },
    orderBy: [{ type: 'asc' }, { createdAt: 'desc' }],
    select: userSkillSelect,
  });

  return {
    offered: skills.filter((item) => item.type === SkillType.TEACH),
    wanted: skills.filter((item) => item.type === SkillType.LEARN),
    skills,
  };
}

export async function addMySkill(userId: string, input: AddUserSkillInput): Promise<UserSkillDto> {
  const skill = await prisma.skill.findUnique({
    where: { id: input.skillId },
    select: { id: true },
  });

  if (!skill) {
    throw new AppError('Selected skill was not found.', 404);
  }

  const duplicate = await prisma.userSkill.findUnique({
    where: {
      userId_skillId_type: {
        userId,
        skillId: input.skillId,
        type: input.type,
      },
    },
    select: { id: true },
  });

  if (duplicate) {
    const listLabel =
      input.type === SkillType.TEACH ? 'Skills I Can Teach' : 'Skills I Want to Learn';
    throw new AppError(`You have already added this skill to "${listLabel}".`, 409);
  }

  return prisma.userSkill.create({
    data: {
      userId,
      skillId: input.skillId,
      type: input.type,
      proficiency: input.proficiency,
      description: input.description ?? null,
    },
    select: userSkillSelect,
  });
}

export async function updateMySkill(
  userId: string,
  userSkillId: string,
  input: UpdateUserSkillInput
): Promise<UserSkillDto> {
  const existing = await prisma.userSkill.findUnique({
    where: { id: userSkillId },
    select: {
      id: true,
      userId: true,
      skillId: true,
      type: true,
    },
  });

  if (!existing) {
    throw new AppError('Skill entry not found.', 404);
  }

  if (existing.userId !== userId) {
    throw new AppError('You do not have permission to modify this skill.', 403);
  }

  if (input.type !== undefined && input.type !== existing.type) {
    const duplicate = await prisma.userSkill.findUnique({
      where: {
        userId_skillId_type: {
          userId,
          skillId: existing.skillId,
          type: input.type,
        },
      },
      select: { id: true },
    });

    if (duplicate) {
      const listLabel =
        input.type === SkillType.TEACH ? 'Skills I Can Teach' : 'Skills I Want to Learn';
      throw new AppError(`This skill is already in "${listLabel}".`, 409);
    }
  }

  const updateData: Prisma.UserSkillUpdateInput = {};
  if (input.type !== undefined) updateData.type = input.type;
  if (input.proficiency !== undefined) updateData.proficiency = input.proficiency;
  if (input.description !== undefined) updateData.description = input.description;

  return prisma.userSkill.update({
    where: { id: userSkillId },
    data: updateData,
    select: userSkillSelect,
  });
}

export async function deleteMySkill(userId: string, userSkillId: string): Promise<void> {
  const existing = await prisma.userSkill.findUnique({
    where: { id: userSkillId },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!existing) {
    throw new AppError('Skill entry not found.', 404);
  }

  if (existing.userId !== userId) {
    throw new AppError('You do not have permission to remove this skill.', 403);
  }

  await prisma.userSkill.delete({
    where: { id: userSkillId },
  });
}
