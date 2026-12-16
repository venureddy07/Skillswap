import { ProficiencyLevel, SkillCategory, SkillType } from '@prisma/client';

export type MatchType = 'RECIPROCAL' | 'ONE_WAY';
export type OneWayDirection = 'CANDIDATE_TEACHES_ME' | 'I_TEACH_CANDIDATE' | null;
export type ProficiencyCompatibilityStatus = 'STRONG' | 'MODERATE' | 'LIMITED' | 'UNKNOWN';
export type AvailabilityCompatibilityStatus = 'COMPATIBLE' | 'NO_OVERLAP' | 'UNKNOWN';

export interface MatchCandidateSkillInput {
  id: string;
  skillId: string;
  type: SkillType;
  proficiency: ProficiencyLevel | null;
  description: string | null;
  skill: {
    id: string;
    name: string;
    slug: string;
    category: SkillCategory;
  };
}

export interface MatchStudentInput {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  college: string;
  course: string;
  yearOfStudy: number;
  bio: string | null;
  availability: string | null;
  availabilitySlots: string[];
  profileCompletion: number;
  skills: MatchCandidateSkillInput[];
}

export interface MatchedSkillPair {
  skillId: string;
  skillName: string;
  skillSlug: string;
  category: SkillCategory;
  teacherProficiency: ProficiencyLevel | null;
  learnerCurrentLevel: ProficiencyLevel | null;
  teacherDescription: string | null;
  learnerDescription: string | null;
  proficiencyFit: ProficiencyCompatibilityStatus;
}

export interface ScoreBreakdown {
  skillCompatibility: {
    score: number;
    maxScore: 60;
    isReciprocal: boolean;
    label: string;
  };
  proficiencyCompatibility: {
    score: number;
    maxScore: 20;
    status: ProficiencyCompatibilityStatus;
    summary: string;
  };
  availabilityCompatibility: {
    score: number;
    maxScore: 20;
    status: AvailabilityCompatibilityStatus;
    sharedWindows: string[];
    summary: string;
  };
}

export interface ComputedMatchResult {
  candidate: {
    userId: string;
    fullName: string;
    avatarUrl: string | null;
    college: string;
    course: string;
    yearOfStudy: number;
    bio: string | null;
    availability: string | null;
    profileCompletion: number;
  };
  matchScore: number;
  matchType: MatchType;
  oneWayDirection: OneWayDirection;
  canTeachMe: MatchedSkillPair[];
  iCanTeachThem: MatchedSkillPair[];
  scoreBreakdown: ScoreBreakdown;
  explanation: string;
  reasons: string[];
}

const PROFICIENCY_RANK: Record<ProficiencyLevel, number> = {
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
  EXPERT: 4,
};

const SLOT_LABELS: Record<string, string> = {
  WEEKDAY_MORNING: 'Weekday Mornings',
  WEEKDAY_AFTERNOON: 'Weekday Afternoons',
  WEEKDAY_EVENING: 'Weekday Evenings',
  WEEKEND_MORNING: 'Weekend Mornings',
  WEEKEND_AFTERNOON: 'Weekend Afternoons',
  WEEKEND_EVENING: 'Weekend Evenings',
};

function getProficiencyRank(level: ProficiencyLevel | null | undefined): number | null {
  if (!level) return null;
  return PROFICIENCY_RANK[level] ?? null;
}

function evaluatePairProficiency(
  teacherLevel: ProficiencyLevel | null,
  learnerLevel: ProficiencyLevel | null
): { score: number; fit: ProficiencyCompatibilityStatus; known: boolean } {
  const teacherRank = getProficiencyRank(teacherLevel);
  const learnerRank = getProficiencyRank(learnerLevel);

  if (teacherRank === null || learnerRank === null) {
    return { score: 10, fit: 'UNKNOWN', known: false };
  }

  if (teacherRank > learnerRank) {
    return { score: 20, fit: 'STRONG', known: true };
  }
  if (teacherRank === learnerRank) {
    return teacherRank >= 2
      ? { score: 14, fit: 'MODERATE', known: true }
      : { score: 8, fit: 'LIMITED', known: true };
  }
  return { score: 4, fit: 'LIMITED', known: true };
}

interface NormalizedAvailability {
  hasData: boolean;
  isFlexible: boolean;
  slots: Set<string>;
}

function normalizeAvailability(
  availabilityText: string | null | undefined,
  availabilitySlots: string[] | undefined
): NormalizedAvailability {
  const slots = new Set<string>();
  let isFlexible = false;

  for (const rawSlot of availabilitySlots ?? []) {
    const clean = rawSlot.trim().toUpperCase();
    if (clean in SLOT_LABELS) {
      slots.add(clean);
    } else if (clean === 'FLEXIBLE' || clean === 'ANYTIME') {
      isFlexible = true;
    }
  }

  const text = availabilityText?.trim().toLowerCase() ?? '';
  const hasData = slots.size > 0 || text.length > 0;

  if (!text) {
    return { hasData, isFlexible, slots };
  }

  if (/\b(flexible|anytime|any time)\b/.test(text)) {
    isFlexible = true;
  }

  const mentionsWeekend = /\b(weekend|weekends|saturday|sunday|sat|sun)\b/.test(text);
  const mentionsWeekday = /\b(weekday|weekdays|weeknight|weeknights|mon|tue|wed|thu|fri|monday|tuesday|wednesday|thursday|friday)\b/.test(
    text
  );
  const mentionsMorning = /\bmorning|mornings\b/.test(text);
  const mentionsAfternoon = /\bafternoon|afternoons\b/.test(text);
  const mentionsEvening = /\bevening|evenings|night|nights\b/.test(text);

  if (mentionsWeekend) {
    if (mentionsMorning) slots.add('WEEKEND_MORNING');
    if (mentionsAfternoon) slots.add('WEEKEND_AFTERNOON');
    if (mentionsEvening) slots.add('WEEKEND_EVENING');
    if (!mentionsMorning && !mentionsAfternoon && !mentionsEvening) {
      slots.add('WEEKEND_MORNING');
      slots.add('WEEKEND_AFTERNOON');
    }
  }

  if (mentionsWeekday) {
    if (mentionsMorning) slots.add('WEEKDAY_MORNING');
    if (mentionsAfternoon) slots.add('WEEKDAY_AFTERNOON');
    if (mentionsEvening) slots.add('WEEKDAY_EVENING');
    if (!mentionsMorning && !mentionsAfternoon && !mentionsEvening) {
      slots.add('WEEKDAY_EVENING');
    }
  }

  if (!mentionsWeekend && !mentionsWeekday) {
    if (mentionsMorning) {
      slots.add('WEEKDAY_MORNING');
      slots.add('WEEKEND_MORNING');
    }
    if (mentionsAfternoon) {
      slots.add('WEEKDAY_AFTERNOON');
      slots.add('WEEKEND_AFTERNOON');
    }
    if (mentionsEvening) {
      slots.add('WEEKDAY_EVENING');
      slots.add('WEEKEND_EVENING');
    }
  }

  return { hasData, isFlexible, slots };
}

function evaluateAvailability(
  studentA: MatchStudentInput,
  studentB: MatchStudentInput
): ScoreBreakdown['availabilityCompatibility'] {
  const normA = normalizeAvailability(studentA.availability, studentA.availabilitySlots);
  const normB = normalizeAvailability(studentB.availability, studentB.availabilitySlots);

  if (!normA.hasData || !normB.hasData) {
    return {
      score: 0,
      maxScore: 20,
      status: 'UNKNOWN',
      sharedWindows: [],
      summary:
        'Availability is unknown because one or both students have not provided schedule details.',
    };
  }

  if (normA.isFlexible || normB.isFlexible) {
    return {
      score: 16,
      maxScore: 20,
      status: 'COMPATIBLE',
      sharedWindows: ['Flexible Schedule'],
      summary: 'Schedules appear compatible because at least one student listed flexible availability.',
    };
  }

  if (normA.slots.size === 0 || normB.slots.size === 0) {
    return {
      score: 0,
      maxScore: 20,
      status: 'UNKNOWN',
      sharedWindows: [],
      summary:
        'Availability is marked unknown because schedule text could not be matched into standard time windows.',
    };
  }

  const sharedKeys = [...normA.slots].filter((slot) => normB.slots.has(slot));
  if (sharedKeys.length === 0) {
    return {
      score: 0,
      maxScore: 20,
      status: 'NO_OVERLAP',
      sharedWindows: [],
      summary: 'No overlapping time windows found between your stated schedules.',
    };
  }

  const minSlots = Math.min(normA.slots.size, normB.slots.size);
  const overlapRatio = minSlots > 0 ? sharedKeys.length / minSlots : 0;
  const score = Math.min(20, Math.round(12 + 8 * overlapRatio));
  const sharedWindows = sharedKeys.map((key) => SLOT_LABELS[key] ?? key);

  return {
    score,
    maxScore: 20,
    status: 'COMPATIBLE',
    sharedWindows,
    summary: `Overlapping availability detected: ${sharedWindows.join(', ')}.`,
  };
}

function formatSkillNames(pairs: MatchedSkillPair[]): string {
  const names = pairs.map((p) => p.skillName);
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

export function computeStudentMatch(
  currentStudent: MatchStudentInput,
  candidate: MatchStudentInput
): ComputedMatchResult | null {
  if (currentStudent.userId === candidate.userId) {
    return null;
  }

  const myTeachMap = new Map<string, MatchCandidateSkillInput>();
  const myLearnMap = new Map<string, MatchCandidateSkillInput>();
  for (const s of currentStudent.skills) {
    if (s.type === SkillType.TEACH) myTeachMap.set(s.skillId, s);
    if (s.type === SkillType.LEARN) myLearnMap.set(s.skillId, s);
  }

  const candTeachMap = new Map<string, MatchCandidateSkillInput>();
  const candLearnMap = new Map<string, MatchCandidateSkillInput>();
  for (const s of candidate.skills) {
    if (s.type === SkillType.TEACH) candTeachMap.set(s.skillId, s);
    if (s.type === SkillType.LEARN) candLearnMap.set(s.skillId, s);
  }

  const canTeachMe: MatchedSkillPair[] = [];
  for (const [skillId, myLearn] of myLearnMap.entries()) {
    const candTeach = candTeachMap.get(skillId);
    if (!candTeach) continue;

    const evalResult = evaluatePairProficiency(candTeach.proficiency, myLearn.proficiency);
    canTeachMe.push({
      skillId,
      skillName: candTeach.skill.name,
      skillSlug: candTeach.skill.slug,
      category: candTeach.skill.category,
      teacherProficiency: candTeach.proficiency,
      learnerCurrentLevel: myLearn.proficiency,
      teacherDescription: candTeach.description,
      learnerDescription: myLearn.description,
      proficiencyFit: evalResult.fit,
    });
  }

  const iCanTeachThem: MatchedSkillPair[] = [];
  for (const [skillId, myTeach] of myTeachMap.entries()) {
    const candLearn = candLearnMap.get(skillId);
    if (!candLearn) continue;

    const evalResult = evaluatePairProficiency(myTeach.proficiency, candLearn.proficiency);
    iCanTeachThem.push({
      skillId,
      skillName: myTeach.skill.name,
      skillSlug: myTeach.skill.slug,
      category: myTeach.skill.category,
      teacherProficiency: myTeach.proficiency,
      learnerCurrentLevel: candLearn.proficiency,
      teacherDescription: myTeach.description,
      learnerDescription: candLearn.description,
      proficiencyFit: evalResult.fit,
    });
  }

  if (canTeachMe.length === 0 && iCanTeachThem.length === 0) {
    return null;
  }

  const isReciprocal = canTeachMe.length > 0 && iCanTeachThem.length > 0;
  const matchType: MatchType = isReciprocal ? 'RECIPROCAL' : 'ONE_WAY';
  const oneWayDirection: OneWayDirection = isReciprocal
    ? null
    : canTeachMe.length > 0
      ? 'CANDIDATE_TEACHES_ME'
      : 'I_TEACH_CANDIDATE';

  // 1. Skill compatibility (60 points max)
  const totalMatchedPairs = canTeachMe.length + iCanTeachThem.length;
  const skillScore = isReciprocal ? 60 : Math.min(30, 25 + (totalMatchedPairs > 1 ? 5 : 0));

  // 2. Proficiency compatibility (20 points max)
  const allPairEvaluations = [
    ...canTeachMe.map((p) => evaluatePairProficiency(p.teacherProficiency, p.learnerCurrentLevel)),
    ...iCanTeachThem.map((p) => evaluatePairProficiency(p.teacherProficiency, p.learnerCurrentLevel)),
  ];

  const knownEvaluations = allPairEvaluations.filter((e) => e.known);
  let proficiencyScore = 0;
  let proficiencyStatus: ProficiencyCompatibilityStatus = 'UNKNOWN';
  let proficiencySummary =
    'Proficiency data is unavailable for the matched skills, so proficiency fit is marked unknown.';

  if (knownEvaluations.length > 0) {
    const avgScore =
      knownEvaluations.reduce((sum, item) => sum + item.score, 0) / knownEvaluations.length;
    proficiencyScore = Math.round(avgScore);

    if (proficiencyScore >= 16) {
      proficiencyStatus = 'STRONG';
      proficiencySummary =
        'Teacher proficiency exceeds the learner’s current level (note: learner entries reflect current level rather than an explicit minimum requirement).';
    } else if (proficiencyScore >= 10) {
      proficiencyStatus = 'MODERATE';
      proficiencySummary =
        'Teacher and learner proficiencies align at a peer-mentoring or intermediate level (based on current skill levels).';
    } else {
      proficiencyStatus = 'LIMITED';
      proficiencySummary =
        'Teacher proficiency is equal to or below the learner’s current level on matched skills.';
    }
  }

  // 3. Availability compatibility (20 points max)
  const availabilityBreakdown = evaluateAvailability(currentStudent, candidate);

  const matchScore = Math.min(
    100,
    Math.max(0, skillScore + proficiencyScore + availabilityBreakdown.score)
  );

  // Build transparent explanation & reasons
  const learnNames = formatSkillNames(canTeachMe);
  const teachNames = formatSkillNames(iCanTeachThem);

  let explanation = '';
  if (isReciprocal) {
    explanation = `You can learn ${learnNames} from ${candidate.fullName}, and they can learn ${teachNames} from you.`;
  } else if (oneWayDirection === 'CANDIDATE_TEACHES_ME') {
    explanation = `${candidate.fullName} can teach you ${learnNames} (one-way match; they are not currently seeking a skill you teach).`;
  } else {
    explanation = `You can teach ${teachNames} to ${candidate.fullName} (one-way match; they do not currently offer a skill you want to learn).`;
  }

  const reasons: string[] = [
    isReciprocal
      ? `Reciprocal exchange: mutual skill overlap (${canTeachMe.length} they teach you, ${iCanTeachThem.length} you teach them).`
      : 'One-way compatibility: ranked below reciprocal matches.',
    proficiencySummary,
    availabilityBreakdown.summary,
  ];

  return {
    candidate: {
      userId: candidate.userId,
      fullName: candidate.fullName,
      avatarUrl: candidate.avatarUrl,
      college: candidate.college,
      course: candidate.course,
      yearOfStudy: candidate.yearOfStudy,
      bio: candidate.bio,
      availability: candidate.availability,
      profileCompletion: candidate.profileCompletion,
    },
    matchScore,
    matchType,
    oneWayDirection,
    canTeachMe,
    iCanTeachThem,
    scoreBreakdown: {
      skillCompatibility: {
        score: skillScore,
        maxScore: 60,
        isReciprocal,
        label: isReciprocal ? 'Reciprocal skill match' : 'One-way skill match',
      },
      proficiencyCompatibility: {
        score: proficiencyScore,
        maxScore: 20,
        status: proficiencyStatus,
        summary: proficiencySummary,
      },
      availabilityCompatibility: availabilityBreakdown,
    },
    explanation,
    reasons,
  };
}
