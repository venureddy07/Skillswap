import { DemoServiceError } from '../config/demo';
import {
  AddUserSkillPayload,
  AuthUser,
  AvailabilitySlotKey,
  CatalogSkill,
  ConversationDto,
  CreateExchangeRequestPayload,
  DashboardSummaryData,
  ExchangeDto,
  ExchangeRequestDto,
  ExchangeReviewsData,
  ExchangeStatus,
  LoginPayload,
  MatchDetail,
  MatchedSkillPair,
  MatchesListResponseData,
  MatchFilterType,
  MatchRecommendation,
  MessageDto,
  MyProfileData,
  NotificationDto,
  NotificationsResponseData,
  ProficiencyCompatibilityStatus,
  ProficiencyLevel,
  PublicStudentProfile,
  RegisterPayload,
  RequestStatus,
  ReviewDto,
  ReviewSummary,
  SkillDetails,
  StudentSettingsData,
  UpdateProfilePayload,
  UpdateUserSkillPayload,
  UserSkillEntry,
} from '../types';
import {
  createInitialDemoState,
  DEMO_DEFAULT_USER_ID,
  DemoState,
  DemoUserRecord,
  DemoUserSkillRecord,
} from './demoData';

const STORAGE_KEY = 'skillswap_demo_state_v2';
const STATE_VERSION = 2;

type DemoRealtimeEvent =
  | { type: 'message:new'; payload: { message: MessageDto } }
  | { type: 'conversation:activity'; payload: { conversationId: string; latestMessage: MessageDto } }
  | { type: 'notification:new'; payload: { notification: NotificationDto; unreadCount: number } }
  | { type: 'notification:updated'; payload: { unreadCount: number } };

const realtimeListeners = new Set<(event: DemoRealtimeEvent) => void>();

export function subscribeDemoRealtime(handler: (event: DemoRealtimeEvent) => void): () => void {
  realtimeListeners.add(handler);
  return () => {
    realtimeListeners.delete(handler);
  };
}

function emitDemoEvent(event: DemoRealtimeEvent): void {
  realtimeListeners.forEach((cb) => cb(event));
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && parsed.version === STATE_VERSION && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial state if storage is blocked or corrupted
  }
  const initial = createInitialDemoState();
  saveState(initial);
  return initial;
}

function saveState(state: DemoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function resetDemoData(activeUserId: string | null = DEMO_DEFAULT_USER_ID): DemoState {
  const fresh = createInitialDemoState();
  fresh.currentUserId = activeUserId;
  saveState(fresh);
  const unreadCount = fresh.notifications.filter(
    (n) => n.userId === fresh.currentUserId && !n.isRead
  ).length;
  emitDemoEvent({ type: 'notification:updated', payload: { unreadCount } });
  return fresh;
}

function computeCompletion(profile: DemoUserRecord['profile']): number {
  let score = 0;
  if (profile.fullName.trim()) score += 15;
  if (profile.college.trim()) score += 15;
  if (profile.course.trim()) score += 15;
  if (profile.yearOfStudy >= 1) score += 10;
  if (profile.bio && profile.bio.trim().length > 0) score += 20;
  if (profile.avatarUrl && profile.avatarUrl.trim().length > 0) score += 5;
  if (profile.availability && profile.availability.trim().length > 0) score += 10;
  if (profile.availabilitySlots && profile.availabilitySlots.length > 0) score += 10;
  return Math.min(100, score);
}

function requireSessionUser(state: DemoState): DemoUserRecord {
  if (!state.currentUserId) {
    throw new DemoServiceError('Please sign in to access your SkillSwap demo workspace.', 401);
  }
  const user = state.users.find((u) => u.id === state.currentUserId && u.isActive);
  if (!user) {
    throw new DemoServiceError('Demo user session not found.', 401);
  }
  return user;
}

function hydrateUserSkill(state: DemoState, rec: DemoUserSkillRecord): UserSkillEntry {
  const skill = state.skillsCatalog.find((s) => s.id === rec.skillId)!;
  return {
    id: rec.id,
    userId: rec.userId,
    skillId: rec.skillId,
    type: rec.type,
    proficiency: rec.proficiency,
    description: rec.description,
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
    skill: {
      id: skill.id,
      name: skill.name,
      slug: skill.slug,
      category: skill.category,
    },
  };
}

function toAuthUser(state: DemoState, user: DemoUserRecord): AuthUser {
  const skills = state.userSkills
    .filter((us) => us.userId === user.id)
    .map((us) => hydrateUserSkill(state, us));
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    profile: {
      ...user.profile,
      skills,
    },
  };
}

function toStudentSummary(user: DemoUserRecord) {
  return {
    id: user.id,
    profile: {
      userId: user.id,
      fullName: user.profile.fullName,
      avatarUrl: user.profile.avatarUrl,
      college: user.profile.college,
      course: user.profile.course,
      yearOfStudy: user.profile.yearOfStudy,
      availability: user.profile.availability,
    },
  };
}

function pushNotification(
  state: DemoState,
  input: Omit<NotificationDto, 'id' | 'isRead' | 'readAt' | 'createdAt'>
): NotificationDto {
  const notif: NotificationDto = {
    id: newId(),
    ...input,
    isRead: false,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  state.notifications.unshift(notif);
  if (notif.userId === state.currentUserId) {
    const unreadCount = state.notifications.filter(
      (n) => n.userId === notif.userId && !n.isRead
    ).length;
    emitDemoEvent({ type: 'notification:new', payload: { notification: notif, unreadCount } });
  }
  return notif;
}

// ---------- AUTH ----------

export function demoHasSession(): boolean {
  const state = loadState();
  return Boolean(state.currentUserId);
}

export function demoLogin(payload: LoginPayload): AuthUser {
  const state = loadState();
  const normalized = payload.email.trim().toLowerCase();
  const user = state.users.find((u) => u.email.toLowerCase() === normalized);
  if (!user || user.password !== payload.password) {
    throw new DemoServiceError('Invalid email or password.', 401);
  }
  user.lastLoginAt = new Date().toISOString();
  state.currentUserId = user.id;
  saveState(state);
  return toAuthUser(state, user);
}

export function demoLoginAsPreset(userId: string): AuthUser {
  const state = loadState();
  const user = state.users.find((u) => u.id === userId);
  if (!user) {
    throw new DemoServiceError('Demo student persona not found.', 404);
  }
  user.lastLoginAt = new Date().toISOString();
  state.currentUserId = user.id;
  saveState(state);
  return toAuthUser(state, user);
}

export function demoRegister(payload: RegisterPayload): AuthUser {
  const state = loadState();
  const normalized = payload.email.trim().toLowerCase();
  if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
    throw new DemoServiceError('An account with this email already exists.', 409);
  }
  const now = new Date().toISOString();
  const userId = newId();
  const newUser: DemoUserRecord = {
    id: userId,
    email: normalized,
    password: payload.password,
    role: 'STUDENT',
    isActive: true,
    emailVerified: true,
    lastLoginAt: now,
    createdAt: now,
    profile: {
      id: newId(),
      userId,
      fullName: payload.fullName.trim(),
      avatarUrl: null,
      college: payload.college.trim(),
      course: payload.course.trim(),
      yearOfStudy: payload.yearOfStudy,
      bio: null,
      availability: null,
      availabilitySlots: ['WEEKDAY_EVENING'],
      learningInterests: [],
      timezone: 'UTC',
      profileCompletion: 65,
      createdAt: now,
      updatedAt: now,
    },
  };
  newUser.profile.profileCompletion = computeCompletion(newUser.profile);
  state.users.push(newUser);
  state.currentUserId = userId;
  saveState(state);
  return toAuthUser(state, newUser);
}

export function demoFetchCurrentUser(): AuthUser {
  const state = loadState();
  const user = requireSessionUser(state);
  return toAuthUser(state, user);
}

export function demoLogout(): void {
  const state = loadState();
  state.currentUserId = null;
  saveState(state);
}

// ---------- PROFILES ----------

export function demoFetchMyProfile(): MyProfileData {
  const state = loadState();
  const user = requireSessionUser(state);
  const skills = state.userSkills
    .filter((us) => us.userId === user.id)
    .map((us) => hydrateUserSkill(state, us));
  return {
    ...user.profile,
    skills,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    },
  };
}

export function demoUpdateMyProfile(payload: UpdateProfilePayload): MyProfileData {
  const state = loadState();
  const user = requireSessionUser(state);
  if (payload.fullName !== undefined) user.profile.fullName = payload.fullName.trim();
  if (payload.college !== undefined) user.profile.college = payload.college.trim();
  if (payload.course !== undefined) user.profile.course = payload.course.trim();
  if (payload.yearOfStudy !== undefined) user.profile.yearOfStudy = payload.yearOfStudy;
  if (payload.bio !== undefined) user.profile.bio = payload.bio;
  if (payload.availability !== undefined) user.profile.availability = payload.availability;
  if (payload.avatarUrl !== undefined) user.profile.avatarUrl = payload.avatarUrl;
  user.profile.updatedAt = new Date().toISOString();
  user.profile.profileCompletion = computeCompletion(user.profile);
  saveState(state);
  return demoFetchMyProfile();
}

export function demoFetchPublicProfile(userId: string): PublicStudentProfile {
  const state = loadState();
  requireSessionUser(state);
  const target = state.users.find((u) => u.id === userId && u.isActive);
  if (!target) {
    throw new DemoServiceError('Student profile not found.', 404);
  }
  const skills = state.userSkills
    .filter((us) => us.userId === target.id)
    .map((us) => hydrateUserSkill(state, us));
  return {
    ...target.profile,
    skills,
  };
}

// ---------- SKILLS ----------

export function demoBrowseSkills(params?: { search?: string; category?: string }): CatalogSkill[] {
  const state = loadState();
  const q = params?.search?.trim().toLowerCase() ?? '';
  const cat = params?.category && params.category !== 'ALL' ? params.category : null;

  return state.skillsCatalog
    .filter((s) => {
      if (cat && s.category !== cat) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.slug.toLowerCase().includes(q)) return false;
      return true;
    })
    .map((s) => ({
      ...s,
      teachersCount: state.userSkills.filter((us) => us.skillId === s.id && us.type === 'TEACH').length,
      learnersCount: state.userSkills.filter((us) => us.skillId === s.id && us.type === 'LEARN').length,
    }));
}

export function demoFetchSkillDetails(skillId: string): SkillDetails {
  const state = loadState();
  requireSessionUser(state);
  const skill = state.skillsCatalog.find((s) => s.id === skillId);
  if (!skill) {
    throw new DemoServiceError('Skill not found.', 404);
  }
  const toParticipant = (us: DemoUserSkillRecord) => {
    const u = state.users.find((item) => item.id === us.userId);
    return {
      userSkillId: us.id,
      userId: us.userId,
      type: us.type,
      proficiency: us.proficiency,
      description: us.description,
      student: u
        ? {
            userId: u.id,
            fullName: u.profile.fullName,
            avatarUrl: u.profile.avatarUrl,
            college: u.profile.college,
            course: u.profile.course,
            yearOfStudy: u.profile.yearOfStudy,
            availability: u.profile.availability,
          }
        : null,
    };
  };
  const teachers = state.userSkills
    .filter((us) => us.skillId === skillId && us.type === 'TEACH')
    .map(toParticipant);
  const learners = state.userSkills
    .filter((us) => us.skillId === skillId && us.type === 'LEARN')
    .map(toParticipant);

  return {
    ...skill,
    teachersCount: teachers.length,
    learnersCount: learners.length,
    teachers,
    learners,
  };
}

export function demoFetchMySkills() {
  const state = loadState();
  const user = requireSessionUser(state);
  const skills = state.userSkills
    .filter((us) => us.userId === user.id)
    .map((us) => hydrateUserSkill(state, us));
  return {
    offered: skills.filter((s) => s.type === 'TEACH'),
    wanted: skills.filter((s) => s.type === 'LEARN'),
    skills,
  };
}

export function demoAddMySkill(payload: AddUserSkillPayload): UserSkillEntry {
  const state = loadState();
  const user = requireSessionUser(state);
  const skill = state.skillsCatalog.find((s) => s.id === payload.skillId);
  if (!skill) throw new DemoServiceError('Selected skill does not exist.', 404);
  if (
    state.userSkills.some(
      (us) => us.userId === user.id && us.skillId === payload.skillId && us.type === payload.type
    )
  ) {
    throw new DemoServiceError('You already added this skill in that role.', 409);
  }
  const now = new Date().toISOString();
  const created: DemoUserSkillRecord = {
    id: newId(),
    userId: user.id,
    skillId: payload.skillId,
    type: payload.type,
    proficiency: payload.proficiency,
    description: payload.description?.trim() || null,
    createdAt: now,
    updatedAt: now,
  };
  state.userSkills.push(created);
  saveState(state);
  return hydrateUserSkill(state, created);
}

export function demoUpdateMySkill(
  userSkillId: string,
  payload: UpdateUserSkillPayload
): UserSkillEntry {
  const state = loadState();
  const user = requireSessionUser(state);
  const entry = state.userSkills.find((us) => us.id === userSkillId && us.userId === user.id);
  if (!entry) throw new DemoServiceError('Skill entry not found.', 404);
  const nextType = payload.type ?? entry.type;
  if (
    nextType !== entry.type &&
    state.userSkills.some(
      (us) =>
        us.id !== entry.id &&
        us.userId === user.id &&
        us.skillId === entry.skillId &&
        us.type === nextType
    )
  ) {
    throw new DemoServiceError('Duplicate skill and type combination.', 409);
  }
  entry.type = nextType;
  if (payload.proficiency !== undefined) entry.proficiency = payload.proficiency;
  if (payload.description !== undefined) entry.description = payload.description?.trim() || null;
  entry.updatedAt = new Date().toISOString();
  saveState(state);
  return hydrateUserSkill(state, entry);
}

export function demoDeleteMySkill(userSkillId: string): void {
  const state = loadState();
  const user = requireSessionUser(state);
  const idx = state.userSkills.findIndex((us) => us.id === userSkillId && us.userId === user.id);
  if (idx === -1) throw new DemoServiceError('Skill entry not found.', 404);
  state.userSkills.splice(idx, 1);
  saveState(state);
}

// ---------- MATCHING ENGINE (RULE-BASED IN DEMO STORE) ----------

const PROF_RANK: Record<ProficiencyLevel, number> = {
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

function proficiencyFit(
  teacherLevel: ProficiencyLevel,
  learnerLevel: ProficiencyLevel
): { status: ProficiencyCompatibilityStatus; points: number } {
  const diff = PROF_RANK[teacherLevel] - PROF_RANK[learnerLevel];
  if (diff >= 1) return { status: 'STRONG', points: 20 };
  if (diff === 0) return { status: 'MODERATE', points: 14 };
  return { status: 'LIMITED', points: 8 };
}

function computeDemoPairMatch(
  state: DemoState,
  me: DemoUserRecord,
  candidate: DemoUserRecord
): MatchRecommendation | null {
  const mySkills = state.userSkills.filter((us) => us.userId === me.id);
  const candSkills = state.userSkills.filter((us) => us.userId === candidate.id);

  const myTeach = mySkills.filter((s) => s.type === 'TEACH');
  const myLearn = mySkills.filter((s) => s.type === 'LEARN');
  const candTeach = candSkills.filter((s) => s.type === 'TEACH');
  const candLearn = candSkills.filter((s) => s.type === 'LEARN');

  const canTeachMe: MatchedSkillPair[] = [];
  for (const mine of myLearn) {
    const offer = candTeach.find((c) => c.skillId === mine.skillId);
    if (!offer) continue;
    const skill = state.skillsCatalog.find((s) => s.id === mine.skillId)!;
    const fit = proficiencyFit(offer.proficiency, mine.proficiency);
    canTeachMe.push({
      skillId: skill.id,
      skillName: skill.name,
      skillSlug: skill.slug,
      category: skill.category,
      teacherProficiency: offer.proficiency,
      learnerCurrentLevel: mine.proficiency,
      teacherDescription: offer.description,
      learnerDescription: mine.description,
      proficiencyFit: fit.status,
    });
  }

  const iCanTeachThem: MatchedSkillPair[] = [];
  for (const offer of myTeach) {
    const want = candLearn.find((c) => c.skillId === offer.skillId);
    if (!want) continue;
    const skill = state.skillsCatalog.find((s) => s.id === offer.skillId)!;
    const fit = proficiencyFit(offer.proficiency, want.proficiency);
    iCanTeachThem.push({
      skillId: skill.id,
      skillName: skill.name,
      skillSlug: skill.slug,
      category: skill.category,
      teacherProficiency: offer.proficiency,
      learnerCurrentLevel: want.proficiency,
      teacherDescription: offer.description,
      learnerDescription: want.description,
      proficiencyFit: fit.status,
    });
  }

  if (canTeachMe.length === 0 && iCanTeachThem.length === 0) {
    return null;
  }

  const isReciprocal = canTeachMe.length > 0 && iCanTeachThem.length > 0;
  const skillScore = isReciprocal ? 60 : 35;

  const allPairs = [...canTeachMe, ...iCanTeachThem];
  const profPoints = Math.round(
    allPairs.reduce((acc, p) => {
      if (p.proficiencyFit === 'STRONG') return acc + 20;
      if (p.proficiencyFit === 'MODERATE') return acc + 14;
      return acc + 8;
    }, 0) / allPairs.length
  );

  const mySlots = me.profile.availabilitySlots ?? [];
  const candSlots = candidate.profile.availabilitySlots ?? [];
  const shared = mySlots.filter((s) => candSlots.includes(s));
  const availStatus =
    mySlots.length === 0 || candSlots.length === 0
      ? 'UNKNOWN'
      : shared.length > 0
        ? 'COMPATIBLE'
        : 'NO_OVERLAP';
  const availScore = availStatus === 'COMPATIBLE' ? 20 : availStatus === 'NO_OVERLAP' ? 5 : 0;

  const matchScore = Math.min(100, skillScore + profPoints + availScore);

  const explanation = isReciprocal
    ? `You can learn ${canTeachMe.map((s) => s.skillName).join(', ')} from ${candidate.profile.fullName.split(' ')[0]}, and they can learn ${iCanTeachThem.map((s) => s.skillName).join(', ')} from you.`
    : canTeachMe.length > 0
      ? `${candidate.profile.fullName.split(' ')[0]} can teach you ${canTeachMe.map((s) => s.skillName).join(', ')}.`
      : `You can teach ${iCanTeachThem.map((s) => s.skillName).join(', ')} to ${candidate.profile.fullName.split(' ')[0]}.`;

  return {
    candidate: {
      userId: candidate.id,
      fullName: candidate.profile.fullName,
      avatarUrl: candidate.profile.avatarUrl,
      college: candidate.profile.college,
      course: candidate.profile.course,
      yearOfStudy: candidate.profile.yearOfStudy,
      bio: candidate.profile.bio,
      availability: candidate.profile.availability,
      profileCompletion: candidate.profile.profileCompletion,
    },
    matchScore,
    matchType: isReciprocal ? 'RECIPROCAL' : 'ONE_WAY',
    oneWayDirection: isReciprocal
      ? null
      : canTeachMe.length > 0
        ? 'CANDIDATE_TEACHES_ME'
        : 'I_TEACH_CANDIDATE',
    canTeachMe,
    iCanTeachThem,
    scoreBreakdown: {
      skillCompatibility: {
        score: skillScore,
        maxScore: 60,
        isReciprocal,
        label: isReciprocal ? 'Reciprocal exchange match' : 'One-way skill alignment',
      },
      proficiencyCompatibility: {
        score: profPoints,
        maxScore: 20,
        status: profPoints >= 18 ? 'STRONG' : profPoints >= 12 ? 'MODERATE' : 'LIMITED',
        summary: 'Teacher proficiency meets or exceeds learner target level.',
      },
      availabilityCompatibility: {
        score: availScore,
        maxScore: 20,
        status: availStatus,
        sharedWindows: shared.map((s) => SLOT_LABELS[s] ?? s),
        summary:
          availStatus === 'COMPATIBLE'
            ? `Shared schedule: ${shared.map((s) => SLOT_LABELS[s] ?? s).join(', ')}`
            : availStatus === 'NO_OVERLAP'
              ? 'No overlapping schedule slots selected yet'
              : 'Availability slots not set by both students',
      },
    },
    explanation,
    reasons: [
      isReciprocal ? 'Mutual two-way skill benefit' : 'One-way teaching compatibility',
      availStatus === 'COMPATIBLE' ? 'Overlapping study schedule' : 'Flexible scheduling needed',
    ],
  };
}

export function demoFetchMatches(params?: {
  type?: MatchFilterType;
  page?: number;
  limit?: number;
}): MatchesListResponseData {
  const state = loadState();
  const me = requireSessionUser(state);
  const filter = params?.type ?? 'ALL';
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 12;

  const allMatches = state.users
    .filter((u) => u.id !== me.id && u.isActive)
    .map((cand) => computeDemoPairMatch(state, me, cand))
    .filter((m): m is MatchRecommendation => m !== null)
    .sort((a, b) => {
      if (a.matchType !== b.matchType) return a.matchType === 'RECIPROCAL' ? -1 : 1;
      return b.matchScore - a.matchScore;
    });

  const filtered = filter === 'ALL' ? allMatches : allMatches.filter((m) => m.matchType === filter);
  const start = (page - 1) * limit;
  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const mySkills = state.userSkills.filter((us) => us.userId === me.id);

  return {
    matches: filtered.slice(start, start + limit),
    pagination: {
      page,
      limit,
      total: filtered.length,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    summary: {
      totalMatches: allMatches.length,
      reciprocalCount: allMatches.filter((m) => m.matchType === 'RECIPROCAL').length,
      oneWayCount: allMatches.filter((m) => m.matchType === 'ONE_WAY').length,
    },
    currentUserSkillCounts: {
      teachCount: mySkills.filter((s) => s.type === 'TEACH').length,
      learnCount: mySkills.filter((s) => s.type === 'LEARN').length,
    },
  };
}

export function demoFetchMatchDetails(userId: string): MatchDetail {
  const state = loadState();
  const me = requireSessionUser(state);
  const candidate = state.users.find((u) => u.id === userId && u.isActive);
  if (!candidate || candidate.id === me.id) {
    throw new DemoServiceError('Match candidate not found.', 404);
  }
  const computed = computeDemoPairMatch(state, me, candidate);
  if (computed) {
    return { ...computed, isCompatible: true };
  }
  return {
    candidate: {
      userId: candidate.id,
      fullName: candidate.profile.fullName,
      avatarUrl: candidate.profile.avatarUrl,
      college: candidate.profile.college,
      course: candidate.profile.course,
      yearOfStudy: candidate.profile.yearOfStudy,
      bio: candidate.profile.bio,
      availability: candidate.profile.availability,
      profileCompletion: candidate.profile.profileCompletion,
    },
    isCompatible: false,
    matchScore: 0,
    matchType: null,
    oneWayDirection: null,
    canTeachMe: [],
    iCanTeachThem: [],
    scoreBreakdown: null,
    explanation: 'No overlapping teach/learn skills found yet.',
    reasons: [],
  };
}

// ---------- EXCHANGE REQUESTS & EXCHANGES ----------

export function demoCreateExchangeRequest(
  payload: CreateExchangeRequestPayload
): { request: ExchangeRequestDto; isReciprocalProposal: boolean } {
  const state = loadState();
  const me = requireSessionUser(state);
  if (payload.receiverId === me.id) {
    throw new DemoServiceError('You cannot send an exchange request to yourself.', 400);
  }
  const receiver = state.users.find((u) => u.id === payload.receiverId && u.isActive);
  if (!receiver) throw new DemoServiceError('Recipient student not found.', 404);

  if (
    state.exchangeRequests.some(
      (r) =>
        r.status === 'PENDING' &&
        r.senderId === me.id &&
        r.receiverId === receiver.id &&
        r.skillOfferedId === payload.skillOfferedId &&
        r.skillRequestedId === payload.skillRequestedId
    )
  ) {
    throw new DemoServiceError('You already have an active pending request for these skills.', 409);
  }

  const offered = state.skillsCatalog.find((s) => s.id === payload.skillOfferedId);
  const requested = state.skillsCatalog.find((s) => s.id === payload.skillRequestedId);
  if (!offered || !requested) throw new DemoServiceError('Selected skill not found.', 404);

  const now = new Date().toISOString();
  const reqDto: ExchangeRequestDto = {
    id: newId(),
    senderId: me.id,
    receiverId: receiver.id,
    skillOfferedId: offered.id,
    skillRequestedId: requested.id,
    message: payload.message.trim(),
    status: 'PENDING',
    respondedAt: null,
    createdAt: now,
    updatedAt: now,
    sender: toStudentSummary(me),
    receiver: toStudentSummary(receiver),
    skillOffered: { id: offered.id, name: offered.name, slug: offered.slug, category: offered.category },
    skillRequested: {
      id: requested.id,
      name: requested.name,
      slug: requested.slug,
      category: requested.category,
    },
    exchange: null,
  };
  state.exchangeRequests.unshift(reqDto);
  pushNotification(state, {
    userId: receiver.id,
    type: 'NEW_REQUEST',
    title: `${me.profile.fullName} sent a skill exchange request`,
    body: `Offering ${offered.name} in exchange for ${requested.name}.`,
    linkUrl: '/exchange-requests?tab=received',
    metadata: { requestId: reqDto.id },
  });
  saveState(state);

  const isReciprocalProposal = state.userSkills.some(
    (us) => us.userId === receiver.id && us.skillId === offered.id && us.type === 'LEARN'
  );
  return { request: reqDto, isReciprocalProposal };
}

export function demoFetchSentRequests(status?: RequestStatus): ExchangeRequestDto[] {
  const state = loadState();
  const me = requireSessionUser(state);
  return state.exchangeRequests.filter(
    (r) => r.senderId === me.id && (!status || r.status === status)
  );
}

export function demoFetchReceivedRequests(status?: RequestStatus): ExchangeRequestDto[] {
  const state = loadState();
  const me = requireSessionUser(state);
  return state.exchangeRequests.filter(
    (r) => r.receiverId === me.id && (!status || r.status === status)
  );
}

export function demoFetchRequestById(requestId: string): ExchangeRequestDto {
  const state = loadState();
  const me = requireSessionUser(state);
  const req = state.exchangeRequests.find((r) => r.id === requestId);
  if (!req || (req.senderId !== me.id && req.receiverId !== me.id)) {
    throw new DemoServiceError('Exchange request not found.', 404);
  }
  return req;
}

export function demoAcceptRequest(
  requestId: string
): { request: ExchangeRequestDto; exchange: ExchangeDto } {
  const state = loadState();
  const me = requireSessionUser(state);
  const req = state.exchangeRequests.find((r) => r.id === requestId);
  if (!req) throw new DemoServiceError('Exchange request not found.', 404);
  if (req.receiverId !== me.id) {
    throw new DemoServiceError('Only the recipient can accept this request.', 403);
  }
  if (req.status !== 'PENDING') {
    throw new DemoServiceError('Only pending requests can be accepted.', 409);
  }
  const now = new Date().toISOString();
  req.status = 'ACCEPTED';
  req.respondedAt = now;
  req.updatedAt = now;

  const exchange: ExchangeDto = {
    id: newId(),
    requestId: req.id,
    studentAId: req.senderId,
    studentBId: req.receiverId,
    skillAId: req.skillOfferedId,
    skillBId: req.skillRequestedId,
    status: 'ACTIVE',
    startedAt: now,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
    studentA: req.sender,
    studentB: req.receiver,
    skillA: req.skillOffered,
    skillB: req.skillRequested,
    request: {
      id: req.id,
      message: req.message,
      status: 'ACCEPTED',
      respondedAt: now,
      createdAt: req.createdAt,
    },
  };
  req.exchange = { id: exchange.id, status: 'ACTIVE', startedAt: now, completedAt: null };
  state.exchanges.unshift(exchange);

  pushNotification(state, {
    userId: req.senderId,
    type: 'REQUEST_ACCEPTED',
    title: `${me.profile.fullName} accepted your exchange request`,
    body: `Your ${req.skillOffered.name} ↔ ${req.skillRequested.name} exchange is now active.`,
    linkUrl: `/exchanges/${exchange.id}`,
    metadata: { requestId: req.id, exchangeId: exchange.id },
  });
  saveState(state);
  return { request: req, exchange };
}

export function demoRejectRequest(requestId: string): ExchangeRequestDto {
  const state = loadState();
  const me = requireSessionUser(state);
  const req = state.exchangeRequests.find((r) => r.id === requestId);
  if (!req) throw new DemoServiceError('Exchange request not found.', 404);
  if (req.receiverId !== me.id) throw new DemoServiceError('Unauthorized.', 403);
  if (req.status !== 'PENDING') throw new DemoServiceError('Request is no longer pending.', 409);

  const now = new Date().toISOString();
  req.status = 'REJECTED';
  req.respondedAt = now;
  req.updatedAt = now;

  pushNotification(state, {
    userId: req.senderId,
    type: 'REQUEST_REJECTED',
    title: `${me.profile.fullName} declined your exchange request`,
    body: `${req.skillOffered.name} ↔ ${req.skillRequested.name}`,
    linkUrl: '/exchange-requests?tab=sent',
    metadata: { requestId: req.id },
  });
  saveState(state);
  return req;
}

export function demoCancelRequest(requestId: string): ExchangeRequestDto {
  const state = loadState();
  const me = requireSessionUser(state);
  const req = state.exchangeRequests.find((r) => r.id === requestId);
  if (!req) throw new DemoServiceError('Exchange request not found.', 404);
  if (req.senderId !== me.id) throw new DemoServiceError('Unauthorized.', 403);
  if (req.status !== 'PENDING') throw new DemoServiceError('Request is no longer pending.', 409);

  const now = new Date().toISOString();
  req.status = 'CANCELLED';
  req.respondedAt = now;
  req.updatedAt = now;
  saveState(state);
  return req;
}

export function demoFetchMyExchanges(status?: ExchangeStatus): ExchangeDto[] {
  const state = loadState();
  const me = requireSessionUser(state);
  return state.exchanges.filter(
    (ex) =>
      (ex.studentAId === me.id || ex.studentBId === me.id) && (!status || ex.status === status)
  );
}

export function demoFetchExchangeById(exchangeId: string): ExchangeDto {
  const state = loadState();
  const me = requireSessionUser(state);
  const ex = state.exchanges.find((item) => item.id === exchangeId);
  if (!ex || (ex.studentAId !== me.id && ex.studentBId !== me.id)) {
    throw new DemoServiceError('Exchange not found.', 404);
  }
  return ex;
}

export function demoUpdateExchangeStatus(
  exchangeId: string,
  status: 'COMPLETED' | 'CANCELLED'
): ExchangeDto {
  const state = loadState();
  const me = requireSessionUser(state);
  const ex = state.exchanges.find((item) => item.id === exchangeId);
  if (!ex || (ex.studentAId !== me.id && ex.studentBId !== me.id)) {
    throw new DemoServiceError('Exchange not found.', 404);
  }
  if (ex.status !== 'ACTIVE') {
    throw new DemoServiceError('Only active exchanges can change status.', 409);
  }
  const now = new Date().toISOString();
  ex.status = status;
  ex.updatedAt = now;
  if (status === 'COMPLETED') {
    ex.completedAt = now;
    const partnerId = ex.studentAId === me.id ? ex.studentBId : ex.studentAId;
    pushNotification(state, {
      userId: partnerId,
      type: 'EXCHANGE_COMPLETED',
      title: `${me.profile.fullName} marked your exchange as completed`,
      body: `You can now leave a peer review for ${ex.skillA.name} ↔ ${ex.skillB.name}.`,
      linkUrl: `/exchanges/${ex.id}`,
      metadata: { exchangeId: ex.id },
    });
  }
  saveState(state);
  return ex;
}

// ---------- MESSAGING ----------

function hydrateConversation(
  state: DemoState,
  conv: DemoState['conversations'][number],
  currentUserId: string
): ConversationDto {
  const otherId = conv.participantIds.find((id) => id !== currentUserId) ?? conv.participantIds[0];
  const otherUser = state.users.find((u) => u.id === otherId);
  const convMessages = state.messages
    .filter((m) => m.conversationId === conv.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const latestMessage = convMessages.length > 0 ? convMessages[convMessages.length - 1] : null;
  const unreadCount = convMessages.filter((m) => m.senderId !== currentUserId && !m.isRead).length;

  return {
    id: conv.id,
    exchangeId: conv.exchangeId,
    lastMessageAt: conv.lastMessageAt,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
    exchange: conv.exchange,
    otherParticipant: otherUser
      ? {
          userId: otherUser.id,
          fullName: otherUser.profile.fullName,
          avatarUrl: otherUser.profile.avatarUrl,
          college: otherUser.profile.college,
          course: otherUser.profile.course,
          yearOfStudy: otherUser.profile.yearOfStudy,
        }
      : null,
    latestMessage,
    unreadCount,
  };
}

export function demoFetchConversations(): ConversationDto[] {
  const state = loadState();
  const me = requireSessionUser(state);
  return state.conversations
    .filter((c) => c.participantIds.includes(me.id))
    .map((c) => hydrateConversation(state, c, me.id))
    .sort((a, b) => (b.lastMessageAt ?? b.updatedAt).localeCompare(a.lastMessageAt ?? a.updatedAt));
}

export function demoCreateOrGetConversation(payload: {
  participantId: string;
  exchangeId?: string;
}): { created: boolean; conversation: ConversationDto } {
  const state = loadState();
  const me = requireSessionUser(state);
  const existing = state.conversations.find(
    (c) => c.participantIds.includes(me.id) && c.participantIds.includes(payload.participantId)
  );
  if (existing) {
    return { created: false, conversation: hydrateConversation(state, existing, me.id) };
  }
  const ex = state.exchanges.find(
    (e) =>
      (e.status === 'ACTIVE' || e.status === 'COMPLETED') &&
      ((e.studentAId === me.id && e.studentBId === payload.participantId) ||
        (e.studentBId === me.id && e.studentAId === payload.participantId))
  );
  if (!ex) {
    throw new DemoServiceError(
      'Messaging is only available between students with an accepted or completed exchange.',
      403
    );
  }
  const now = new Date().toISOString();
  const created: DemoState['conversations'][number] = {
    id: newId(),
    exchangeId: ex.id,
    participantIds: [me.id, payload.participantId],
    lastMessageAt: null,
    createdAt: now,
    updatedAt: now,
    exchange: {
      id: ex.id,
      status: ex.status,
      skillA: { id: ex.skillA.id, name: ex.skillA.name, slug: ex.skillA.slug },
      skillB: { id: ex.skillB.id, name: ex.skillB.name, slug: ex.skillB.slug },
    },
  };
  state.conversations.unshift(created);
  saveState(state);
  return { created: true, conversation: hydrateConversation(state, created, me.id) };
}

export function demoFetchConversationById(conversationId: string): ConversationDto {
  const state = loadState();
  const me = requireSessionUser(state);
  const conv = state.conversations.find(
    (c) => c.id === conversationId && c.participantIds.includes(me.id)
  );
  if (!conv) throw new DemoServiceError('Conversation not found.', 404);
  return hydrateConversation(state, conv, me.id);
}

export function demoFetchConversationMessages(
  conversationId: string,
  params?: { page?: number; limit?: number }
) {
  const state = loadState();
  const me = requireSessionUser(state);
  const conv = state.conversations.find(
    (c) => c.id === conversationId && c.participantIds.includes(me.id)
  );
  if (!conv) throw new DemoServiceError('Conversation not found.', 404);

  const page = params?.page ?? 1;
  const limit = params?.limit ?? 30;
  const all = state.messages
    .filter((m) => m.conversationId === conversationId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const sliceEnd = Math.max(0, total - (page - 1) * limit);
  const sliceStart = Math.max(0, sliceEnd - limit);

  return {
    messages: all.slice(sliceStart, sliceEnd),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMoreOlder: page < totalPages,
    },
  };
}

export function demoSendMessage(conversationId: string, content: string): MessageDto {
  const state = loadState();
  const me = requireSessionUser(state);
  const conv = state.conversations.find(
    (c) => c.id === conversationId && c.participantIds.includes(me.id)
  );
  if (!conv) throw new DemoServiceError('Conversation not found.', 404);
  const trimmed = content.trim();
  if (!trimmed) throw new DemoServiceError('Message cannot be empty.', 400);

  const now = new Date().toISOString();
  const msg: MessageDto = {
    id: newId(),
    conversationId,
    senderId: me.id,
    content: trimmed,
    isRead: false,
    readAt: null,
    createdAt: now,
    updatedAt: now,
  };
  state.messages.push(msg);
  conv.lastMessageAt = now;
  conv.updatedAt = now;
  saveState(state);

  emitDemoEvent({ type: 'message:new', payload: { message: msg } });
  emitDemoEvent({
    type: 'conversation:activity',
    payload: { conversationId, latestMessage: msg },
  });

  // Simulate realistic peer response during live presentation if partner is another demo account
  const partnerId = conv.participantIds.find((id) => id !== me.id);
  const partner = partnerId ? state.users.find((u) => u.id === partnerId) : null;
  if (partner) {
    setTimeout(() => {
      const latestState = loadState();
      if (latestState.currentUserId !== me.id) return;
      const targetConv = latestState.conversations.find((c) => c.id === conversationId);
      if (!targetConv) return;
      const replyTime = new Date().toISOString();
      const reply: MessageDto = {
        id: newId(),
        conversationId,
        senderId: partner.id,
        content: `Sounds great, ${me.profile.fullName.split(' ')[0]}! Looking forward to our next SkillSwap session.`,
        isRead: false,
        readAt: null,
        createdAt: replyTime,
        updatedAt: replyTime,
      };
      latestState.messages.push(reply);
      targetConv.lastMessageAt = replyTime;
      targetConv.updatedAt = replyTime;
      pushNotification(latestState, {
        userId: me.id,
        type: 'NEW_MESSAGE',
        title: `New message from ${partner.profile.fullName}`,
        body: reply.content,
        linkUrl: `/messages?conversationId=${conversationId}`,
        metadata: { conversationId, messageId: reply.id },
      });
      saveState(latestState);
      emitDemoEvent({ type: 'message:new', payload: { message: reply } });
      emitDemoEvent({
        type: 'conversation:activity',
        payload: { conversationId, latestMessage: reply },
      });
    }, 900);
  }

  return msg;
}

export function demoMarkConversationRead(conversationId: string) {
  const state = loadState();
  const me = requireSessionUser(state);
  const conv = state.conversations.find(
    (c) => c.id === conversationId && c.participantIds.includes(me.id)
  );
  if (!conv) throw new DemoServiceError('Conversation not found.', 404);
  const now = new Date().toISOString();
  let markedCount = 0;
  for (const m of state.messages) {
    if (m.conversationId === conversationId && m.senderId !== me.id && !m.isRead) {
      m.isRead = true;
      m.readAt = now;
      markedCount += 1;
    }
  }
  saveState(state);
  return { conversationId, markedCount, readAt: now };
}

// ---------- NOTIFICATIONS ----------

export function demoFetchNotifications(params?: {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}): NotificationsResponseData {
  const state = loadState();
  const me = requireSessionUser(state);
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 20;

  const userNotifs = state.notifications
    .filter((n) => n.userId === me.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unreadCount = userNotifs.filter((n) => !n.isRead).length;
  const filtered = params?.unreadOnly ? userNotifs.filter((n) => !n.isRead) : userNotifs;
  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const start = (page - 1) * limit;

  return {
    notifications: filtered.slice(start, start + limit),
    unreadCount,
    pagination: {
      page,
      limit,
      total: filtered.length,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export function demoMarkNotificationRead(notificationId: string) {
  const state = loadState();
  const me = requireSessionUser(state);
  const notif = state.notifications.find((n) => n.id === notificationId && n.userId === me.id);
  if (!notif) throw new DemoServiceError('Notification not found.', 404);
  notif.isRead = true;
  notif.readAt = new Date().toISOString();
  const unreadCount = state.notifications.filter((n) => n.userId === me.id && !n.isRead).length;
  saveState(state);
  emitDemoEvent({ type: 'notification:updated', payload: { unreadCount } });
  return { notification: notif, unreadCount };
}

export function demoMarkAllNotificationsRead() {
  const state = loadState();
  const me = requireSessionUser(state);
  const now = new Date().toISOString();
  let updatedCount = 0;
  for (const n of state.notifications) {
    if (n.userId === me.id && !n.isRead) {
      n.isRead = true;
      n.readAt = now;
      updatedCount += 1;
    }
  }
  saveState(state);
  emitDemoEvent({ type: 'notification:updated', payload: { unreadCount: 0 } });
  return { updatedCount, unreadCount: 0 };
}

export function demoDeleteNotification(notificationId: string) {
  const state = loadState();
  const me = requireSessionUser(state);
  const idx = state.notifications.findIndex((n) => n.id === notificationId && n.userId === me.id);
  if (idx === -1) throw new DemoServiceError('Notification not found.', 404);
  state.notifications.splice(idx, 1);
  const unreadCount = state.notifications.filter((n) => n.userId === me.id && !n.isRead).length;
  saveState(state);
  emitDemoEvent({ type: 'notification:updated', payload: { unreadCount } });
  return { deletedId: notificationId, unreadCount };
}

// ---------- REVIEWS ----------

function summarizeReviews(reviews: ReviewDto[], completedExchangesCount?: number): ReviewSummary {
  if (reviews.length === 0) {
    return { averageRating: null, totalReviews: 0, completedExchangesCount };
  }
  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  return {
    averageRating: Math.round(avg * 10) / 10,
    totalReviews: reviews.length,
    completedExchangesCount,
  };
}

export function demoSubmitReview(payload: {
  exchangeId: string;
  rating: number;
  comment?: string | null;
}): { review: ReviewDto; revieweeSummary: ReviewSummary } {
  const state = loadState();
  const me = requireSessionUser(state);
  const ex = state.exchanges.find((e) => e.id === payload.exchangeId);
  if (!ex || (ex.studentAId !== me.id && ex.studentBId !== me.id)) {
    throw new DemoServiceError('Exchange not found or access denied.', 403);
  }
  if (ex.status !== 'COMPLETED') {
    throw new DemoServiceError('Only completed exchanges can be reviewed.', 400);
  }
  if (state.reviews.some((r) => r.exchangeId === ex.id && r.reviewerId === me.id)) {
    throw new DemoServiceError('You have already submitted a review for this exchange.', 409);
  }

  const revieweeId = ex.studentAId === me.id ? ex.studentBId : ex.studentAId;
  const revieweeUser = state.users.find((u) => u.id === revieweeId)!;
  const now = new Date().toISOString();

  const review: ReviewDto = {
    id: newId(),
    exchangeId: ex.id,
    reviewerId: me.id,
    revieweeId,
    rating: payload.rating,
    comment: payload.comment?.trim() || null,
    createdAt: now,
    updatedAt: now,
    reviewer: toStudentSummary(me),
    reviewee: toStudentSummary(revieweeUser),
    exchange: {
      id: ex.id,
      status: ex.status,
      completedAt: ex.completedAt,
      skillA: { id: ex.skillA.id, name: ex.skillA.name, slug: ex.skillA.slug },
      skillB: { id: ex.skillB.id, name: ex.skillB.name, slug: ex.skillB.slug },
    },
  };
  state.reviews.unshift(review);

  pushNotification(state, {
    userId: revieweeId,
    type: 'NEW_REVIEW',
    title: `${me.profile.fullName} left you a ${payload.rating}-star review`,
    body: `Review for your ${ex.skillA.name} ↔ ${ex.skillB.name} exchange.`,
    linkUrl: '/reviews',
    metadata: { reviewId: review.id, exchangeId: ex.id },
  });
  saveState(state);

  const revieweeReviews = state.reviews.filter((r) => r.revieweeId === revieweeId);
  return {
    review,
    revieweeSummary: summarizeReviews(revieweeReviews),
  };
}

export function demoFetchMyWrittenReviews(): ReviewDto[] {
  const state = loadState();
  const me = requireSessionUser(state);
  return state.reviews.filter((r) => r.reviewerId === me.id);
}

export function demoFetchMyReceivedReviews() {
  const state = loadState();
  const me = requireSessionUser(state);
  const reviews = state.reviews.filter((r) => r.revieweeId === me.id);
  return { summary: summarizeReviews(reviews), reviews };
}

export function demoFetchPublicStudentReviews(userId: string) {
  const state = loadState();
  requireSessionUser(state);
  const reviews = state.reviews.filter((r) => r.revieweeId === userId);
  const completedCount = state.exchanges.filter(
    (e) => e.status === 'COMPLETED' && (e.studentAId === userId || e.studentBId === userId)
  ).length;
  return { summary: summarizeReviews(reviews, completedCount), reviews };
}

export function demoFetchExchangeReviews(exchangeId: string): ExchangeReviewsData {
  const state = loadState();
  const me = requireSessionUser(state);
  const ex = state.exchanges.find((e) => e.id === exchangeId);
  if (!ex || (ex.studentAId !== me.id && ex.studentBId !== me.id)) {
    throw new DemoServiceError('Exchange not found.', 404);
  }
  const reviews = state.reviews.filter((r) => r.exchangeId === exchangeId);
  const hasReviewed = reviews.some((r) => r.reviewerId === me.id);
  return {
    reviews,
    hasReviewed,
    canReview: ex.status === 'COMPLETED' && !hasReviewed,
  };
}

// ---------- SETTINGS ----------

export function demoFetchSettings(): StudentSettingsData {
  const state = loadState();
  const me = requireSessionUser(state);
  return {
    account: {
      id: me.id,
      email: me.email,
      role: me.role,
      isActive: me.isActive,
      emailVerified: me.emailVerified,
      lastLoginAt: me.lastLoginAt,
      createdAt: me.createdAt,
    },
    preferences: {
      timezone: me.profile.timezone,
      availabilitySlots: me.profile.availabilitySlots,
    },
  };
}

export function demoUpdateSettings(payload: {
  timezone?: string;
  availabilitySlots?: AvailabilitySlotKey[];
}): StudentSettingsData {
  const state = loadState();
  const me = requireSessionUser(state);
  if (payload.timezone !== undefined) me.profile.timezone = payload.timezone;
  if (payload.availabilitySlots !== undefined) {
    me.profile.availabilitySlots = payload.availabilitySlots;
  }
  me.profile.updatedAt = new Date().toISOString();
  me.profile.profileCompletion = computeCompletion(me.profile);
  saveState(state);
  return demoFetchSettings();
}

export function demoChangePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): { updated: boolean; token: string } {
  const state = loadState();
  const me = requireSessionUser(state);
  if (me.password !== payload.currentPassword) {
    throw new DemoServiceError('Current password is incorrect.', 401);
  }
  if (payload.currentPassword === payload.newPassword) {
    throw new DemoServiceError('New password must be different from your current password.', 400);
  }
  me.password = payload.newPassword;
  saveState(state);
  return { updated: true, token: `demo-token-${me.id}-${Date.now()}` };
}

// ---------- DASHBOARD ----------

export function demoFetchDashboardSummary(): DashboardSummaryData {
  const state = loadState();
  const me = requireSessionUser(state);

  const received = state.exchangeRequests.filter((r) => r.receiverId === me.id);
  const sent = state.exchangeRequests.filter((r) => r.senderId === me.id);
  const myExchanges = state.exchanges.filter(
    (ex) => ex.studentAId === me.id || ex.studentBId === me.id
  );
  const activeExchanges = myExchanges.filter((ex) => ex.status === 'ACTIVE');
  const completedExchanges = myExchanges.filter((ex) => ex.status === 'COMPLETED');
  const receivedReviews = state.reviews.filter((r) => r.revieweeId === me.id);
  const reviewSummary = summarizeReviews(receivedReviews);
  const myNotifs = state.notifications
    .filter((n) => n.userId === me.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const pendingReviews = completedExchanges
    .filter((ex) => !state.reviews.some((r) => r.exchangeId === ex.id && r.reviewerId === me.id))
    .slice(0, 5)
    .map((ex) => {
      const isA = ex.studentAId === me.id;
      const partner = isA ? ex.studentB : ex.studentA;
      return {
        exchangeId: ex.id,
        completedAt: ex.completedAt,
        partner: {
          userId: partner.id,
          fullName: partner.profile?.fullName ?? 'Student',
          avatarUrl: partner.profile?.avatarUrl ?? null,
          college: partner.profile?.college ?? '',
        },
        youTaught: isA ? ex.skillA.name : ex.skillB.name,
        youLearned: isA ? ex.skillB.name : ex.skillA.name,
      };
    });

  const recentExchanges = [...myExchanges]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5)
    .map((ex) => {
      const isA = ex.studentAId === me.id;
      const partner = isA ? ex.studentB : ex.studentA;
      return {
        id: ex.id,
        status: ex.status,
        startedAt: ex.startedAt,
        completedAt: ex.completedAt,
        updatedAt: ex.updatedAt,
        partner: {
          userId: partner.id,
          fullName: partner.profile?.fullName ?? 'Student',
          avatarUrl: partner.profile?.avatarUrl ?? null,
        },
        youTeach: isA ? ex.skillA.name : ex.skillB.name,
        youLearn: isA ? ex.skillB.name : ex.skillA.name,
      };
    });

  return {
    counts: {
      receivedRequestsTotal: received.length,
      receivedRequestsPending: received.filter((r) => r.status === 'PENDING').length,
      sentRequestsTotal: sent.length,
      sentRequestsPending: sent.filter((r) => r.status === 'PENDING').length,
      activeExchanges: activeExchanges.length,
      completedExchanges: completedExchanges.length,
      reviewsReceived: reviewSummary.totalReviews,
      averageRating: reviewSummary.averageRating,
      unreadNotifications: myNotifs.filter((n) => !n.isRead).length,
    },
    pendingReviews,
    recentExchanges,
    recentNotifications: myNotifs.slice(0, 5).map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      linkUrl: n.linkUrl,
      isRead: n.isRead,
      createdAt: n.createdAt,
    })),
  };
}
