export type SkillCategory =
  | 'PROGRAMMING'
  | 'WEB_DEVELOPMENT'
  | 'DATA_SCIENCE'
  | 'ARTIFICIAL_INTELLIGENCE'
  | 'DESIGN'
  | 'COMMUNICATION'
  | 'BUSINESS'
  | 'MARKETING'
  | 'PHOTOGRAPHY'
  | 'VIDEO_EDITING'
  | 'LANGUAGES'
  | 'OTHER';

export type SkillType = 'TEACH' | 'LEARN';

export type ProficiencyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';

export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export type ExchangeStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export type NotificationType =
  | 'NEW_REQUEST'
  | 'REQUEST_ACCEPTED'
  | 'REQUEST_REJECTED'
  | 'NEW_MESSAGE'
  | 'EXCHANGE_COMPLETED'
  | 'NEW_REVIEW';

export interface ApiHealthResponse {
  success: boolean;
  data: {
    service: string;
    version: string;
    status: string;
    database: 'connected' | 'disconnected';
    timestamp: string;
  };
}

export interface SkillItem {
  id: string;
  name: string;
  slug: string;
  category: SkillCategory;
}

export interface StudentProfileSummary {
  id: string;
  userId: string;
  fullName: string;
  avatarUrl?: string | null;
  college: string;
  course: string;
  yearOfStudy: number;
  bio?: string | null;
  availability?: string | null;
  availabilitySlots?: string[];
  learningInterests?: string[];
  timezone?: string;
  profileCompletion: number;
  createdAt?: string;
  updatedAt?: string;
  skills?: UserSkillEntry[];
}

export type UserRole = 'STUDENT' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  profile: StudentProfileSummary | null;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  college: string;
  course: string;
  yearOfStudy: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    user: AuthUser;
    token: string;
  };
}

export interface CurrentUserResponse {
  success: boolean;
  data: {
    user: AuthUser;
  };
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  details?: Record<string, string[] | undefined>;
}

export interface MyProfileData extends StudentProfileSummary {
  user: {
    id: string;
    email: string;
    role: UserRole;
    emailVerified: boolean;
    createdAt: string;
  };
}

export type PublicStudentProfile = StudentProfileSummary;

export interface UpdateProfilePayload {
  fullName?: string;
  college?: string;
  course?: string;
  yearOfStudy?: number;
  bio?: string | null;
  availability?: string | null;
  avatarUrl?: string | null;
}

export interface ProfileResponse<T> {
  success: boolean;
  message?: string;
  data: {
    profile: T;
  };
}

export interface CatalogSkill extends SkillItem {
  createdAt?: string;
  teachersCount: number;
  learnersCount: number;
}

export interface UserSkillEntry {
  id: string;
  userId?: string;
  skillId: string;
  type: SkillType;
  proficiency: ProficiencyLevel;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
  skill: SkillItem;
}

export interface SkillParticipantEntry {
  userSkillId: string;
  userId: string;
  type: SkillType;
  proficiency: ProficiencyLevel;
  description?: string | null;
  student: {
    userId: string;
    fullName: string;
    avatarUrl?: string | null;
    college: string;
    course: string;
    yearOfStudy: number;
    availability?: string | null;
  } | null;
}

export interface SkillDetails extends CatalogSkill {
  updatedAt?: string;
  teachers: SkillParticipantEntry[];
  learners: SkillParticipantEntry[];
}

export interface AddUserSkillPayload {
  skillId: string;
  type: SkillType;
  proficiency: ProficiencyLevel;
  description?: string | null;
}

export interface UpdateUserSkillPayload {
  type?: SkillType;
  proficiency?: ProficiencyLevel;
  description?: string | null;
}

export type MatchType = 'RECIPROCAL' | 'ONE_WAY';
export type MatchFilterType = 'ALL' | 'RECIPROCAL' | 'ONE_WAY';
export type OneWayDirection = 'CANDIDATE_TEACHES_ME' | 'I_TEACH_CANDIDATE' | null;
export type ProficiencyCompatibilityStatus = 'STRONG' | 'MODERATE' | 'LIMITED' | 'UNKNOWN';
export type AvailabilityCompatibilityStatus = 'COMPATIBLE' | 'NO_OVERLAP' | 'UNKNOWN';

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

export interface MatchScoreBreakdown {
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

export interface MatchCandidate {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  college: string;
  course: string;
  yearOfStudy: number;
  bio: string | null;
  availability: string | null;
  profileCompletion: number;
}

export interface MatchRecommendation {
  candidate: MatchCandidate;
  matchScore: number;
  matchType: MatchType;
  oneWayDirection: OneWayDirection;
  canTeachMe: MatchedSkillPair[];
  iCanTeachThem: MatchedSkillPair[];
  scoreBreakdown: MatchScoreBreakdown;
  explanation: string;
  reasons: string[];
}

export interface MatchDetail extends Omit<MatchRecommendation, 'matchType' | 'scoreBreakdown'> {
  isCompatible: boolean;
  matchType: MatchType | null;
  scoreBreakdown: MatchScoreBreakdown | null;
}

export interface MatchesListResponseData {
  matches: MatchRecommendation[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  summary: {
    totalMatches: number;
    reciprocalCount: number;
    oneWayCount: number;
  };
  currentUserSkillCounts: {
    teachCount: number;
    learnCount: number;
  };
}

export interface ExchangeStudentSummary {
  id: string;
  profile: {
    userId: string;
    fullName: string;
    avatarUrl?: string | null;
    college: string;
    course: string;
    yearOfStudy: number;
    availability?: string | null;
  } | null;
}

export interface ExchangeRequestDto {
  id: string;
  senderId: string;
  receiverId: string;
  skillOfferedId: string;
  skillRequestedId: string;
  message?: string | null;
  status: RequestStatus;
  respondedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  sender: ExchangeStudentSummary;
  receiver: ExchangeStudentSummary;
  skillOffered: SkillItem;
  skillRequested: SkillItem;
  exchange?: {
    id: string;
    status: ExchangeStatus;
    startedAt: string;
    completedAt?: string | null;
  } | null;
}

export interface ExchangeDto {
  id: string;
  requestId: string;
  studentAId: string;
  studentBId: string;
  skillAId: string;
  skillBId: string;
  status: ExchangeStatus;
  startedAt: string;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  studentA: ExchangeStudentSummary;
  studentB: ExchangeStudentSummary;
  skillA: SkillItem;
  skillB: SkillItem;
  request: {
    id: string;
    message?: string | null;
    status: RequestStatus;
    respondedAt?: string | null;
    createdAt: string;
  };
}

export interface CreateExchangeRequestPayload {
  receiverId: string;
  skillOfferedId: string;
  skillRequestedId: string;
  message: string;
}

export interface ConversationOtherParticipant {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  college: string;
  course: string;
  yearOfStudy: number;
}

export interface MessageDto {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDto {
  id: string;
  exchangeId: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  exchange: {
    id: string;
    status: ExchangeStatus;
    skillA: { id: string; name: string; slug: string };
    skillB: { id: string; name: string; slug: string };
  } | null;
  otherParticipant: ConversationOtherParticipant | null;
  latestMessage: MessageDto | null;
  unreadCount: number;
}

export interface NotificationDto {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl: string | null;
  metadata?: Record<string, unknown> | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface NotificationsResponseData {
  notifications: NotificationDto[];
  unreadCount: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface ReviewParticipantProfile {
  id: string;
  profile: {
    userId: string;
    fullName: string;
    avatarUrl?: string | null;
    college: string;
    course: string;
    yearOfStudy: number;
  } | null;
}

export interface ReviewDto {
  id: string;
  exchangeId: string;
  reviewerId: string;
  revieweeId: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
  reviewer: ReviewParticipantProfile;
  reviewee: ReviewParticipantProfile;
  exchange: {
    id: string;
    status: ExchangeStatus;
    completedAt?: string | null;
    skillA: { id: string; name: string; slug: string };
    skillB: { id: string; name: string; slug: string };
  };
}

export interface ReviewSummary {
  averageRating: number | null;
  totalReviews: number;
  completedExchangesCount?: number;
}

export interface ExchangeReviewsData {
  reviews: ReviewDto[];
  hasReviewed: boolean;
  canReview: boolean;
}

export type AvailabilitySlotKey =
  | 'WEEKDAY_MORNING'
  | 'WEEKDAY_AFTERNOON'
  | 'WEEKDAY_EVENING'
  | 'WEEKEND_MORNING'
  | 'WEEKEND_AFTERNOON'
  | 'WEEKEND_EVENING';

export interface StudentSettingsData {
  account: {
    id: string;
    email: string;
    role: UserRole;
    isActive: boolean;
    emailVerified: boolean;
    lastLoginAt?: string | null;
    createdAt: string;
  };
  preferences: {
    timezone: string;
    availabilitySlots: AvailabilitySlotKey[];
  };
}

export interface PendingReviewOpportunity {
  exchangeId: string;
  completedAt?: string | null;
  partner: {
    userId: string;
    fullName: string;
    avatarUrl?: string | null;
    college: string;
  };
  youTaught: string;
  youLearned: string;
}

export interface DashboardSummaryData {
  counts: {
    receivedRequestsTotal: number;
    receivedRequestsPending: number;
    sentRequestsTotal: number;
    sentRequestsPending: number;
    activeExchanges: number;
    completedExchanges: number;
    reviewsReceived: number;
    averageRating: number | null;
    unreadNotifications: number;
  };
  pendingReviews: PendingReviewOpportunity[];
  recentExchanges: Array<{
    id: string;
    status: ExchangeStatus;
    startedAt: string;
    completedAt?: string | null;
    updatedAt: string;
    partner: {
      userId: string;
      fullName: string;
      avatarUrl?: string | null;
    };
    youTeach: string;
    youLearn: string;
  }>;
  recentNotifications: Array<{
    id: string;
    type: NotificationType;
    title: string;
    body: string;
    linkUrl: string | null;
    isRead: boolean;
    createdAt: string;
  }>;
}
