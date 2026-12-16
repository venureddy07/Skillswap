import {
  AvailabilitySlotKey,
  CatalogSkill,
  ConversationDto,
  ExchangeDto,
  ExchangeRequestDto,
  MessageDto,
  NotificationDto,
  ProficiencyLevel,
  ReviewDto,
  SkillType,
  UserRole,
} from '../types';

export interface DemoUserRecord {
  id: string;
  email: string;
  password: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  profile: {
    id: string;
    userId: string;
    fullName: string;
    avatarUrl: string | null;
    college: string;
    course: string;
    yearOfStudy: number;
    bio: string | null;
    availability: string | null;
    availabilitySlots: AvailabilitySlotKey[];
    learningInterests: string[];
    timezone: string;
    profileCompletion: number;
    createdAt: string;
    updatedAt: string;
  };
}

export interface DemoUserSkillRecord {
  id: string;
  userId: string;
  skillId: string;
  type: SkillType;
  proficiency: ProficiencyLevel;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DemoState {
  version: number;
  currentUserId: string | null;
  users: DemoUserRecord[];
  skillsCatalog: Omit<CatalogSkill, 'teachersCount' | 'learnersCount'>[];
  userSkills: DemoUserSkillRecord[];
  exchangeRequests: ExchangeRequestDto[];
  exchanges: ExchangeDto[];
  conversations: Array<
    Omit<ConversationDto, 'otherParticipant' | 'latestMessage' | 'unreadCount'> & {
      participantIds: [string, string];
    }
  >;
  messages: MessageDto[];
  reviews: ReviewDto[];
  notifications: NotificationDto[];
}

export const DEMO_USER_IDS = {
  ananya: '11111111-1111-4111-8111-000000000001',
  lucas: '11111111-1111-4111-8111-000000000002',
  maya: '11111111-1111-4111-8111-000000000003',
  rohan: '11111111-1111-4111-8111-000000000004',
  elena: '11111111-1111-4111-8111-000000000005',
} as const;

export const DEMO_DEFAULT_USER_ID = DEMO_USER_IDS.ananya;

export const DEMO_ACCOUNT_HINTS = [
  {
    id: DEMO_USER_IDS.ananya,
    name: 'Ananya Sharma (Demo)',
    email: 'ananya.demo@skillswap.edu',
    roleLabel: 'CS Student · Teaches Python & React',
  },
  {
    id: DEMO_USER_IDS.lucas,
    name: 'Lucas Meyer (Demo)',
    email: 'lucas.demo@skillswap.edu',
    roleLabel: 'Design Student · Teaches UI/UX & Figma',
  },
];

const SKILL_IDS = {
  python: '22222222-2222-4222-8222-000000000001',
  ts: '22222222-2222-4222-8222-000000000002',
  react: '22222222-2222-4222-8222-000000000003',
  node: '22222222-2222-4222-8222-000000000004',
  dataviz: '22222222-2222-4222-8222-000000000005',
  ml: '22222222-2222-4222-8222-000000000006',
  uiux: '22222222-2222-4222-8222-000000000007',
  figma: '22222222-2222-4222-8222-000000000008',
  speaking: '22222222-2222-4222-8222-000000000009',
  pitch: '22222222-2222-4222-8222-000000000010',
  marketing: '22222222-2222-4222-8222-000000000011',
  photo: '22222222-2222-4222-8222-000000000012',
  video: '22222222-2222-4222-8222-000000000013',
  spanish: '22222222-2222-4222-8222-000000000014',
  notion: '22222222-2222-4222-8222-000000000015',
} as const;

const t0 = '2026-12-10T09:00:00.000Z';
const t1 = '2026-12-13T14:30:00.000Z';
const t2 = '2026-12-15T10:15:00.000Z';
const t3 = '2026-12-16T16:45:00.000Z';

const SKILLS_CATALOG: DemoState['skillsCatalog'] = [
  { id: SKILL_IDS.python, name: 'Python', slug: 'python', category: 'PROGRAMMING', createdAt: t0 },
  { id: SKILL_IDS.ts, name: 'TypeScript', slug: 'typescript', category: 'PROGRAMMING', createdAt: t0 },
  { id: SKILL_IDS.react, name: 'React', slug: 'react', category: 'WEB_DEVELOPMENT', createdAt: t0 },
  { id: SKILL_IDS.node, name: 'Node.js & Express', slug: 'nodejs-express', category: 'WEB_DEVELOPMENT', createdAt: t0 },
  { id: SKILL_IDS.dataviz, name: 'Data Visualization', slug: 'data-visualization', category: 'DATA_SCIENCE', createdAt: t0 },
  { id: SKILL_IDS.ml, name: 'Machine Learning', slug: 'machine-learning', category: 'ARTIFICIAL_INTELLIGENCE', createdAt: t0 },
  { id: SKILL_IDS.uiux, name: 'UI/UX Design', slug: 'ui-ux-design', category: 'DESIGN', createdAt: t0 },
  { id: SKILL_IDS.figma, name: 'Figma', slug: 'figma', category: 'DESIGN', createdAt: t0 },
  { id: SKILL_IDS.speaking, name: 'Public Speaking', slug: 'public-speaking', category: 'COMMUNICATION', createdAt: t0 },
  { id: SKILL_IDS.pitch, name: 'Startup Pitching', slug: 'startup-pitching', category: 'BUSINESS', createdAt: t0 },
  { id: SKILL_IDS.marketing, name: 'Digital Marketing', slug: 'digital-marketing', category: 'MARKETING', createdAt: t0 },
  { id: SKILL_IDS.photo, name: 'Photography', slug: 'photography', category: 'PHOTOGRAPHY', createdAt: t0 },
  { id: SKILL_IDS.video, name: 'Video Editing', slug: 'video-editing', category: 'VIDEO_EDITING', createdAt: t0 },
  { id: SKILL_IDS.spanish, name: 'Spanish', slug: 'spanish', category: 'LANGUAGES', createdAt: t0 },
  { id: SKILL_IDS.notion, name: 'Productivity Systems', slug: 'productivity-systems', category: 'OTHER', createdAt: t0 },
];

const skillById = (id: string) => {
  const s = SKILLS_CATALOG.find((item) => item.id === id)!;
  return { id: s.id, name: s.name, slug: s.slug, category: s.category };
};

export function createInitialDemoState(): DemoState {
  const users: DemoUserRecord[] = [
    {
      id: DEMO_USER_IDS.ananya,
      email: 'ananya.demo@skillswap.edu',
      password: 'DemoPassword2026!',
      role: 'STUDENT',
      isActive: true,
      emailVerified: true,
      lastLoginAt: t3,
      createdAt: t0,
      profile: {
        id: '33333333-3333-4333-8333-000000000001',
        userId: DEMO_USER_IDS.ananya,
        fullName: 'Ananya Sharma (Demo)',
        avatarUrl: null,
        college: 'National Institute of Technology',
        course: 'B.Tech Computer Science',
        yearOfStudy: 3,
        bio: 'Junior CS student building full-stack web apps in Python & React. Looking to trade coding mentorship for clean UI/UX design critiques and presentation coaching.',
        availability: 'Weekday evenings & Saturday mornings (IST / UTC)',
        availabilitySlots: ['WEEKDAY_EVENING', 'WEEKEND_MORNING'],
        learningInterests: ['Design Systems', 'User Research', 'Technical Storytelling'],
        timezone: 'Asia/Kolkata',
        profileCompletion: 95,
        createdAt: t0,
        updatedAt: t3,
      },
    },
    {
      id: DEMO_USER_IDS.lucas,
      email: 'lucas.demo@skillswap.edu',
      password: 'DemoPassword2026!',
      role: 'STUDENT',
      isActive: true,
      emailVerified: true,
      lastLoginAt: t3,
      createdAt: t0,
      profile: {
        id: '33333333-3333-4333-8333-000000000002',
        userId: DEMO_USER_IDS.lucas,
        fullName: 'Lucas Meyer (Demo)',
        avatarUrl: null,
        college: 'School of Visual Arts',
        course: 'B.Des Interaction Design',
        yearOfStudy: 4,
        bio: 'Final-year interaction design student crafting Figma design systems and interactive prototypes. Eager to master Python automation and frontend React state.',
        availability: 'Weekday evenings & Weekend mornings',
        availabilitySlots: ['WEEKDAY_EVENING', 'WEEKEND_MORNING'],
        learningInterests: ['Python Scripting', 'React Components'],
        timezone: 'UTC',
        profileCompletion: 95,
        createdAt: t0,
        updatedAt: t2,
      },
    },
    {
      id: DEMO_USER_IDS.maya,
      email: 'maya.demo@skillswap.edu',
      password: 'DemoPassword2026!',
      role: 'STUDENT',
      isActive: true,
      emailVerified: true,
      lastLoginAt: t2,
      createdAt: t0,
      profile: {
        id: '33333333-3333-4333-8333-000000000003',
        userId: DEMO_USER_IDS.maya,
        fullName: 'Maya Patel (Demo)',
        avatarUrl: null,
        college: 'State Tech & Analytics University',
        course: 'B.Sc. Data Science',
        yearOfStudy: 2,
        bio: 'Data visualization and applied ML enthusiast helping peers turn messy datasets into readable dashboards while leveling up full-stack React.',
        availability: 'Weekday afternoons & Weekend afternoons',
        availabilitySlots: ['WEEKDAY_AFTERNOON', 'WEEKEND_AFTERNOON'],
        learningInterests: ['React UI', 'Public Speaking'],
        timezone: 'UTC',
        profileCompletion: 90,
        createdAt: t0,
        updatedAt: t2,
      },
    },
    {
      id: DEMO_USER_IDS.rohan,
      email: 'rohan.demo@skillswap.edu',
      password: 'DemoPassword2026!',
      role: 'STUDENT',
      isActive: true,
      emailVerified: true,
      lastLoginAt: t2,
      createdAt: t0,
      profile: {
        id: '33333333-3333-4333-8333-000000000004',
        userId: DEMO_USER_IDS.rohan,
        fullName: 'Rohan Verma (Demo)',
        avatarUrl: null,
        college: 'Central Engineering College',
        course: 'B.E. Information Technology',
        yearOfStudy: 3,
        bio: 'Debate club president and campus video producer. Happy to coach technical demo pitches and video storytelling in exchange for backend Python.',
        availability: 'Weekday evenings',
        availabilitySlots: ['WEEKDAY_EVENING', 'WEEKEND_EVENING'],
        learningInterests: ['Python APIs', 'TypeScript'],
        timezone: 'Asia/Kolkata',
        profileCompletion: 90,
        createdAt: t0,
        updatedAt: t2,
      },
    },
    {
      id: DEMO_USER_IDS.elena,
      email: 'elena.demo@skillswap.edu',
      password: 'DemoPassword2026!',
      role: 'STUDENT',
      isActive: true,
      emailVerified: true,
      lastLoginAt: t1,
      createdAt: t0,
      profile: {
        id: '33333333-3333-4333-8333-000000000005',
        userId: DEMO_USER_IDS.elena,
        fullName: 'Elena Chen (Demo)',
        avatarUrl: null,
        college: 'Pacific Arts & Media College',
        course: 'B.A. Digital Marketing',
        yearOfStudy: 2,
        bio: 'Content strategist and bilingual Spanish tutor exploring UI prototyping and analytics.',
        availability: 'Weekend mornings & afternoons',
        availabilitySlots: ['WEEKEND_MORNING', 'WEEKEND_AFTERNOON'],
        learningInterests: ['Figma Prototyping', 'Analytics'],
        timezone: 'America/Los_Angeles',
        profileCompletion: 85,
        createdAt: t0,
        updatedAt: t1,
      },
    },
  ];

  const toSummary = (u: DemoUserRecord) => ({
    id: u.id,
    profile: {
      userId: u.id,
      fullName: u.profile.fullName,
      avatarUrl: u.profile.avatarUrl,
      college: u.profile.college,
      course: u.profile.course,
      yearOfStudy: u.profile.yearOfStudy,
      availability: u.profile.availability,
    },
  });

  const ananya = toSummary(users[0]);
  const lucas = toSummary(users[1]);
  const maya = toSummary(users[2]);
  const rohan = toSummary(users[3]);
  const elena = toSummary(users[4]);

  const userSkills: DemoUserSkillRecord[] = [
    // Ananya
    { id: '44444444-4444-4444-8444-000000000001', userId: DEMO_USER_IDS.ananya, skillId: SKILL_IDS.python, type: 'TEACH', proficiency: 'ADVANCED', description: 'Data structures, FastAPI/Flask basics, and clean scripting.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000002', userId: DEMO_USER_IDS.ananya, skillId: SKILL_IDS.react, type: 'TEACH', proficiency: 'INTERMEDIATE', description: 'Hooks, Tailwind layouts, and REST integration.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000003', userId: DEMO_USER_IDS.ananya, skillId: SKILL_IDS.ts, type: 'TEACH', proficiency: 'INTERMEDIATE', description: 'Strict interfaces and React TypeScript patterns.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000004', userId: DEMO_USER_IDS.ananya, skillId: SKILL_IDS.uiux, type: 'LEARN', proficiency: 'BEGINNER', description: 'Want to learn wireframing, hierarchy, and usability heuristics.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000005', userId: DEMO_USER_IDS.ananya, skillId: SKILL_IDS.speaking, type: 'LEARN', proficiency: 'BEGINNER', description: 'Preparing for viva presentations and technical demos.', createdAt: t0, updatedAt: t0 },

    // Lucas
    { id: '44444444-4444-4444-8444-000000000006', userId: DEMO_USER_IDS.lucas, skillId: SKILL_IDS.uiux, type: 'TEACH', proficiency: 'EXPERT', description: 'User flows, design critiques, and component systems.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000007', userId: DEMO_USER_IDS.lucas, skillId: SKILL_IDS.figma, type: 'TEACH', proficiency: 'ADVANCED', description: 'Auto-layout, variants, and interactive prototyping.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000008', userId: DEMO_USER_IDS.lucas, skillId: SKILL_IDS.python, type: 'LEARN', proficiency: 'BEGINNER', description: 'Automation scripts and data parsing fundamentals.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000009', userId: DEMO_USER_IDS.lucas, skillId: SKILL_IDS.react, type: 'LEARN', proficiency: 'BEGINNER', description: 'Bringing Figma prototypes into live React components.', createdAt: t0, updatedAt: t0 },

    // Maya
    { id: '44444444-4444-4444-8444-000000000010', userId: DEMO_USER_IDS.maya, skillId: SKILL_IDS.dataviz, type: 'TEACH', proficiency: 'ADVANCED', description: 'Storytelling with charts, dashboards, and Python notebooks.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000011', userId: DEMO_USER_IDS.maya, skillId: SKILL_IDS.ml, type: 'TEACH', proficiency: 'INTERMEDIATE', description: 'Supervised learning models and scikit-learn evaluation.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000012', userId: DEMO_USER_IDS.maya, skillId: SKILL_IDS.react, type: 'LEARN', proficiency: 'BEGINNER', description: 'Interactive dashboard frontends.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000013', userId: DEMO_USER_IDS.maya, skillId: SKILL_IDS.speaking, type: 'LEARN', proficiency: 'BEGINNER', description: 'Presenting analytics insights clearly.', createdAt: t0, updatedAt: t0 },

    // Rohan
    { id: '44444444-4444-4444-8444-000000000014', userId: DEMO_USER_IDS.rohan, skillId: SKILL_IDS.speaking, type: 'TEACH', proficiency: 'EXPERT', description: 'Confidence, pacing, slide storytelling, and Q&A prep.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000015', userId: DEMO_USER_IDS.rohan, skillId: SKILL_IDS.video, type: 'TEACH', proficiency: 'ADVANCED', description: 'Clean cuts, audio leveling, and demo reels.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000016', userId: DEMO_USER_IDS.rohan, skillId: SKILL_IDS.python, type: 'LEARN', proficiency: 'BEGINNER', description: 'Python syntax and backend scripting.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000017', userId: DEMO_USER_IDS.rohan, skillId: SKILL_IDS.ts, type: 'LEARN', proficiency: 'BEGINNER', description: 'Typed Node.js workflows.', createdAt: t0, updatedAt: t0 },

    // Elena
    { id: '44444444-4444-4444-8444-000000000018', userId: DEMO_USER_IDS.elena, skillId: SKILL_IDS.marketing, type: 'TEACH', proficiency: 'ADVANCED', description: 'Campaign strategy, SEO basics, and launch copy.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000019', userId: DEMO_USER_IDS.elena, skillId: SKILL_IDS.photo, type: 'TEACH', proficiency: 'INTERMEDIATE', description: 'Lighting, composition, and portrait editing.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000020', userId: DEMO_USER_IDS.elena, skillId: SKILL_IDS.spanish, type: 'TEACH', proficiency: 'EXPERT', description: 'Conversational Spanish practice for beginners.', createdAt: t0, updatedAt: t0 },
    { id: '44444444-4444-4444-8444-000000000021', userId: DEMO_USER_IDS.elena, skillId: SKILL_IDS.figma, type: 'LEARN', proficiency: 'BEGINNER', description: 'Social media templates and landing mocks.', createdAt: t0, updatedAt: t0 },
  ];

  const reqIds = {
    r1: '55555555-5555-4555-8555-000000000001',
    r2: '55555555-5555-4555-8555-000000000002',
    r3: '55555555-5555-4555-8555-000000000003',
    r4: '55555555-5555-4555-8555-000000000004',
    r5: '55555555-5555-4555-8555-000000000005',
  };

  const exIds = {
    e1: '66666666-6666-4666-8666-000000000001',
    e2: '66666666-6666-4666-8666-000000000002',
    e3: '66666666-6666-4666-8666-000000000003',
  };

  const convIds = {
    c1: '77777777-7777-4777-8777-000000000001',
    c2: '77777777-7777-4777-8777-000000000002',
  };

  const exchangeRequests: ExchangeRequestDto[] = [
    {
      id: reqIds.r1,
      senderId: DEMO_USER_IDS.ananya,
      receiverId: DEMO_USER_IDS.lucas,
      skillOfferedId: SKILL_IDS.python,
      skillRequestedId: SKILL_IDS.uiux,
      message: 'Hi Lucas! I can walk you through Python automation if you can review my SkillSwap UI hierarchy.',
      status: 'ACCEPTED',
      respondedAt: t1,
      createdAt: t1,
      updatedAt: t1,
      sender: ananya,
      receiver: lucas,
      skillOffered: skillById(SKILL_IDS.python),
      skillRequested: skillById(SKILL_IDS.uiux),
      exchange: { id: exIds.e1, status: 'ACTIVE', startedAt: t1, completedAt: null },
    },
    {
      id: reqIds.r2,
      senderId: DEMO_USER_IDS.maya,
      receiverId: DEMO_USER_IDS.ananya,
      skillOfferedId: SKILL_IDS.dataviz,
      skillRequestedId: SKILL_IDS.react,
      message: 'Hey Ananya, would love to swap Data Visualization dashboards for React hooks fundamentals!',
      status: 'ACCEPTED',
      respondedAt: t0,
      createdAt: t0,
      updatedAt: t2,
      sender: maya,
      receiver: ananya,
      skillOffered: skillById(SKILL_IDS.dataviz),
      skillRequested: skillById(SKILL_IDS.react),
      exchange: { id: exIds.e2, status: 'COMPLETED', startedAt: t0, completedAt: t2 },
    },
    {
      id: reqIds.r3,
      senderId: DEMO_USER_IDS.lucas,
      receiverId: DEMO_USER_IDS.ananya,
      skillOfferedId: SKILL_IDS.figma,
      skillRequestedId: SKILL_IDS.ts,
      message: 'Can teach Figma auto-layout & component variants in exchange for TypeScript interfaces.',
      status: 'ACCEPTED',
      respondedAt: t0,
      createdAt: t0,
      updatedAt: t1,
      sender: lucas,
      receiver: ananya,
      skillOffered: skillById(SKILL_IDS.figma),
      skillRequested: skillById(SKILL_IDS.ts),
      exchange: { id: exIds.e3, status: 'COMPLETED', startedAt: t0, completedAt: t1 },
    },
    {
      id: reqIds.r4,
      senderId: DEMO_USER_IDS.rohan,
      receiverId: DEMO_USER_IDS.ananya,
      skillOfferedId: SKILL_IDS.speaking,
      skillRequestedId: SKILL_IDS.python,
      message: 'Hi Ananya! Happy to help sharpen your college viva presentation in return for two Python sessions.',
      status: 'PENDING',
      respondedAt: null,
      createdAt: t3,
      updatedAt: t3,
      sender: rohan,
      receiver: ananya,
      skillOffered: skillById(SKILL_IDS.speaking),
      skillRequested: skillById(SKILL_IDS.python),
      exchange: null,
    },
    {
      id: reqIds.r5,
      senderId: DEMO_USER_IDS.ananya,
      receiverId: DEMO_USER_IDS.elena,
      skillOfferedId: SKILL_IDS.react,
      skillRequestedId: SKILL_IDS.photo,
      message: 'Hi Elena, interested in learning composition & campus portrait tips in exchange for React.',
      status: 'PENDING',
      respondedAt: null,
      createdAt: t2,
      updatedAt: t2,
      sender: ananya,
      receiver: elena,
      skillOffered: skillById(SKILL_IDS.react),
      skillRequested: skillById(SKILL_IDS.photo),
      exchange: null,
    },
  ];

  const exchanges: ExchangeDto[] = [
    {
      id: exIds.e1,
      requestId: reqIds.r1,
      studentAId: DEMO_USER_IDS.ananya,
      studentBId: DEMO_USER_IDS.lucas,
      skillAId: SKILL_IDS.python,
      skillBId: SKILL_IDS.uiux,
      status: 'ACTIVE',
      startedAt: t1,
      completedAt: null,
      createdAt: t1,
      updatedAt: t3,
      studentA: ananya,
      studentB: lucas,
      skillA: skillById(SKILL_IDS.python),
      skillB: skillById(SKILL_IDS.uiux),
      request: {
        id: reqIds.r1,
        message: exchangeRequests[0].message,
        status: 'ACCEPTED',
        respondedAt: t1,
        createdAt: t1,
      },
    },
    {
      id: exIds.e2,
      requestId: reqIds.r2,
      studentAId: DEMO_USER_IDS.maya,
      studentBId: DEMO_USER_IDS.ananya,
      skillAId: SKILL_IDS.dataviz,
      skillBId: SKILL_IDS.react,
      status: 'COMPLETED',
      startedAt: t0,
      completedAt: t2,
      createdAt: t0,
      updatedAt: t2,
      studentA: maya,
      studentB: ananya,
      skillA: skillById(SKILL_IDS.dataviz),
      skillB: skillById(SKILL_IDS.react),
      request: {
        id: reqIds.r2,
        message: exchangeRequests[1].message,
        status: 'ACCEPTED',
        respondedAt: t0,
        createdAt: t0,
      },
    },
    {
      id: exIds.e3,
      requestId: reqIds.r3,
      studentAId: DEMO_USER_IDS.lucas,
      studentBId: DEMO_USER_IDS.ananya,
      skillAId: SKILL_IDS.figma,
      skillBId: SKILL_IDS.ts,
      status: 'COMPLETED',
      startedAt: t0,
      completedAt: t1,
      createdAt: t0,
      updatedAt: t1,
      studentA: lucas,
      studentB: ananya,
      skillA: skillById(SKILL_IDS.figma),
      skillB: skillById(SKILL_IDS.ts),
      request: {
        id: reqIds.r3,
        message: exchangeRequests[2].message,
        status: 'ACCEPTED',
        respondedAt: t0,
        createdAt: t0,
      },
    },
  ];

  const conversations: DemoState['conversations'] = [
    {
      id: convIds.c1,
      exchangeId: exIds.e1,
      participantIds: [DEMO_USER_IDS.ananya, DEMO_USER_IDS.lucas],
      lastMessageAt: t3,
      createdAt: t1,
      updatedAt: t3,
      exchange: {
        id: exIds.e1,
        status: 'ACTIVE',
        skillA: { id: SKILL_IDS.python, name: 'Python', slug: 'python' },
        skillB: { id: SKILL_IDS.uiux, name: 'UI/UX Design', slug: 'ui-ux-design' },
      },
    },
    {
      id: convIds.c2,
      exchangeId: exIds.e2,
      participantIds: [DEMO_USER_IDS.ananya, DEMO_USER_IDS.maya],
      lastMessageAt: t2,
      createdAt: t0,
      updatedAt: t2,
      exchange: {
        id: exIds.e2,
        status: 'COMPLETED',
        skillA: { id: SKILL_IDS.dataviz, name: 'Data Visualization', slug: 'data-visualization' },
        skillB: { id: SKILL_IDS.react, name: 'React', slug: 'react' },
      },
    },
  ];

  const messages: MessageDto[] = [
    {
      id: '88888888-8888-4888-8888-000000000001',
      conversationId: convIds.c1,
      senderId: DEMO_USER_IDS.ananya,
      content: 'Hi Lucas! Excited to kick off our Python <-> UI/UX swap this week.',
      isRead: true,
      readAt: t1,
      createdAt: '2026-12-13T15:00:00.000Z',
      updatedAt: '2026-12-13T15:00:00.000Z',
    },
    {
      id: '88888888-8888-4888-8888-000000000002',
      conversationId: convIds.c1,
      senderId: DEMO_USER_IDS.lucas,
      content: 'Same here! I put together a quick Figma audit checklist for your dashboard.',
      isRead: true,
      readAt: t2,
      createdAt: '2026-12-15T11:20:00.000Z',
      updatedAt: '2026-12-15T11:20:00.000Z',
    },
    {
      id: '88888888-8888-4888-8888-000000000003',
      conversationId: convIds.c1,
      senderId: DEMO_USER_IDS.lucas,
      content: 'Does Thursday 7 PM work for our Python scripting walkthrough?',
      isRead: false,
      readAt: null,
      createdAt: t3,
      updatedAt: t3,
    },
    {
      id: '88888888-8888-4888-8888-000000000004',
      conversationId: convIds.c2,
      senderId: DEMO_USER_IDS.maya,
      content: 'Thanks for the React state walkthrough, that solved my chart filter bug!',
      isRead: true,
      readAt: t2,
      createdAt: t2,
      updatedAt: t2,
    },
  ];

  const reviews: ReviewDto[] = [
    {
      id: '99999999-9999-4999-8999-000000000001',
      exchangeId: exIds.e3,
      reviewerId: DEMO_USER_IDS.lucas,
      revieweeId: DEMO_USER_IDS.ananya,
      rating: 5,
      comment: 'Ananya broke down TypeScript generics and React props super clearly. Awesome peer mentor!',
      createdAt: t1,
      updatedAt: t1,
      reviewer: lucas,
      reviewee: ananya,
      exchange: {
        id: exIds.e3,
        status: 'COMPLETED',
        completedAt: t1,
        skillA: { id: SKILL_IDS.figma, name: 'Figma', slug: 'figma' },
        skillB: { id: SKILL_IDS.ts, name: 'TypeScript', slug: 'typescript' },
      },
    },
    {
      id: '99999999-9999-4999-8999-000000000002',
      exchangeId: exIds.e3,
      reviewerId: DEMO_USER_IDS.ananya,
      revieweeId: DEMO_USER_IDS.lucas,
      rating: 5,
      comment: 'Lucas helped me structure responsive Figma components and spacing tokens in one session.',
      createdAt: t1,
      updatedAt: t1,
      reviewer: ananya,
      reviewee: lucas,
      exchange: {
        id: exIds.e3,
        status: 'COMPLETED',
        completedAt: t1,
        skillA: { id: SKILL_IDS.figma, name: 'Figma', slug: 'figma' },
        skillB: { id: SKILL_IDS.ts, name: 'TypeScript', slug: 'typescript' },
      },
    },
  ];

  const notifications: NotificationDto[] = [
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001',
      userId: DEMO_USER_IDS.ananya,
      type: 'NEW_REQUEST',
      title: 'Rohan Verma (Demo) sent a skill exchange request',
      body: 'Offering Public Speaking in exchange for Python.',
      linkUrl: '/exchange-requests?tab=received',
      metadata: { requestId: reqIds.r4 },
      isRead: false,
      readAt: null,
      createdAt: t3,
    },
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002',
      userId: DEMO_USER_IDS.ananya,
      type: 'NEW_MESSAGE',
      title: 'New message from Lucas Meyer (Demo)',
      body: 'Does Thursday 7 PM work for our Python scripting walkthrough?',
      linkUrl: `/messages?conversationId=${convIds.c1}`,
      metadata: { conversationId: convIds.c1 },
      isRead: false,
      readAt: null,
      createdAt: t3,
    },
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000003',
      userId: DEMO_USER_IDS.ananya,
      type: 'NEW_REVIEW',
      title: 'Lucas Meyer (Demo) left you a 5-star review',
      body: 'Review for your Figma ↔ TypeScript exchange.',
      linkUrl: '/reviews',
      metadata: { reviewId: reviews[0].id, exchangeId: exIds.e3 },
      isRead: true,
      readAt: t2,
      createdAt: t1,
    },
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000004',
      userId: DEMO_USER_IDS.lucas,
      type: 'NEW_REVIEW',
      title: 'Ananya Sharma (Demo) left you a 5-star review',
      body: 'Review for your Figma ↔ TypeScript exchange.',
      linkUrl: '/reviews',
      metadata: { reviewId: reviews[1].id, exchangeId: exIds.e3 },
      isRead: false,
      readAt: null,
      createdAt: t1,
    },
  ];

  return {
    version: 2,
    currentUserId: null,
    users,
    skillsCatalog: SKILLS_CATALOG,
    userSkills,
    exchangeRequests,
    exchanges,
    conversations,
    messages,
    reviews,
    notifications,
  };
}
