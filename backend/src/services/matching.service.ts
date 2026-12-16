import { Prisma, SkillType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import {
  ComputedMatchResult,
  computeStudentMatch,
  MatchStudentInput,
} from '../utils/matchingEngine';
import { MatchesQueryInput } from '../validators/matching.validator';

const matchUserSelect = {
  id: true,
  profile: {
    select: {
      fullName: true,
      avatarUrl: true,
      college: true,
      course: true,
      yearOfStudy: true,
      bio: true,
      availability: true,
      availabilitySlots: true,
      profileCompletion: true,
    },
  },
  userSkills: {
    select: {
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
    },
  },
} satisfies Prisma.UserSelect;

type MatchUserRecord = Prisma.UserGetPayload<{ select: typeof matchUserSelect }>;

function toMatchStudentInput(user: MatchUserRecord): MatchStudentInput | null {
  if (!user.profile) return null;

  return {
    userId: user.id,
    fullName: user.profile.fullName,
    avatarUrl: user.profile.avatarUrl,
    college: user.profile.college,
    course: user.profile.course,
    yearOfStudy: user.profile.yearOfStudy,
    bio: user.profile.bio,
    availability: user.profile.availability,
    availabilitySlots: user.profile.availabilitySlots,
    profileCompletion: user.profile.profileCompletion,
    skills: user.userSkills,
  };
}

function compareMatches(a: ComputedMatchResult, b: ComputedMatchResult): number {
  if (a.matchType !== b.matchType) {
    return a.matchType === 'RECIPROCAL' ? -1 : 1;
  }
  if (b.matchScore !== a.matchScore) {
    return b.matchScore - a.matchScore;
  }
  const aPairs = a.canTeachMe.length + a.iCanTeachThem.length;
  const bPairs = b.canTeachMe.length + b.iCanTeachThem.length;
  if (bPairs !== aPairs) {
    return bPairs - aPairs;
  }
  if (b.candidate.profileCompletion !== a.candidate.profileCompletion) {
    return b.candidate.profileCompletion - a.candidate.profileCompletion;
  }
  return a.candidate.userId.localeCompare(b.candidate.userId);
}

export async function getRecommendedMatches(userId: string, query: MatchesQueryInput) {
  const currentUserRecord = await prisma.user.findFirst({
    where: { id: userId, isActive: true },
    select: matchUserSelect,
  });

  const currentStudent = currentUserRecord ? toMatchStudentInput(currentUserRecord) : null;
  if (!currentStudent) {
    throw new AppError('Student profile not found.', 404);
  }

  const currentUserSkillCounts = {
    teachCount: currentStudent.skills.filter((s) => s.type === SkillType.TEACH).length,
    learnCount: currentStudent.skills.filter((s) => s.type === SkillType.LEARN).length,
  };

  if (currentStudent.skills.length === 0) {
    return {
      matches: [],
      pagination: {
        page: query.page,
        limit: query.limit,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
      summary: {
        totalMatches: 0,
        reciprocalCount: 0,
        oneWayCount: 0,
      },
      currentUserSkillCounts,
    };
  }

  const candidateRecords = await prisma.user.findMany({
    where: {
      id: { not: userId },
      isActive: true,
      profile: { isNot: null },
      userSkills: { some: {} },
    },
    select: matchUserSelect,
  });

  const allMatches: ComputedMatchResult[] = [];
  for (const record of candidateRecords) {
    const candidateInput = toMatchStudentInput(record);
    if (!candidateInput) continue;

    const computed = computeStudentMatch(currentStudent, candidateInput);
    if (computed) {
      allMatches.push(computed);
    }
  }

  allMatches.sort(compareMatches);

  const reciprocalCount = allMatches.filter((m) => m.matchType === 'RECIPROCAL').length;
  const oneWayCount = allMatches.filter((m) => m.matchType === 'ONE_WAY').length;

  const filteredMatches =
    query.type === 'ALL'
      ? allMatches
      : allMatches.filter((m) => m.matchType === query.type);

  const total = filteredMatches.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
  const offset = (query.page - 1) * query.limit;
  const paginatedMatches = filteredMatches.slice(offset, offset + query.limit);

  return {
    matches: paginatedMatches,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPrevPage: query.page > 1 && total > 0,
    },
    summary: {
      totalMatches: allMatches.length,
      reciprocalCount,
      oneWayCount,
    },
    currentUserSkillCounts,
  };
}

export async function getMatchDetails(userId: string, candidateUserId: string) {
  if (userId === candidateUserId) {
    throw new AppError('Cannot compute skill match details with your own profile.', 400);
  }

  const [currentUserRecord, candidateRecord] = await Promise.all([
    prisma.user.findFirst({
      where: { id: userId, isActive: true },
      select: matchUserSelect,
    }),
    prisma.user.findFirst({
      where: { id: candidateUserId, isActive: true },
      select: matchUserSelect,
    }),
  ]);

  const currentStudent = currentUserRecord ? toMatchStudentInput(currentUserRecord) : null;
  if (!currentStudent) {
    throw new AppError('Your student profile was not found.', 404);
  }

  const candidateStudent = candidateRecord ? toMatchStudentInput(candidateRecord) : null;
  if (!candidateStudent) {
    throw new AppError('Candidate student profile not found.', 404);
  }

  const computed = computeStudentMatch(currentStudent, candidateStudent);

  if (!computed) {
    return {
      isCompatible: false,
      candidate: {
        userId: candidateStudent.userId,
        fullName: candidateStudent.fullName,
        avatarUrl: candidateStudent.avatarUrl,
        college: candidateStudent.college,
        course: candidateStudent.course,
        yearOfStudy: candidateStudent.yearOfStudy,
        bio: candidateStudent.bio,
        availability: candidateStudent.availability,
        profileCompletion: candidateStudent.profileCompletion,
      },
      matchScore: 0,
      matchType: null,
      oneWayDirection: null,
      canTeachMe: [],
      iCanTeachThem: [],
      scoreBreakdown: null,
      explanation: `No direct skill overlap was found between your skills and ${candidateStudent.fullName}.`,
      reasons: ['Add more teaching or learning skills to discover potential overlap.'],
    };
  }

  return {
    isCompatible: true,
    ...computed,
  };
}
