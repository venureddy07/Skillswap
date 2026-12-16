import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { signAuthToken } from '../utils/jwt';
import { disconnectUserSockets } from '../realtime/emitter';
import { calculateProfileCompletion } from '../utils/profileCompletion';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

const BCRYPT_ROUNDS = 12;
const DUMMY_BCRYPT_HASH = '$2b$12$CwTycUXWue0Thq9StjUM0uJ8uW7k6Q2M2sY9n9q3V2r5z6X7y8z9a';

const safeUserSelect = {
  id: true,
  email: true,
  role: true,
  isActive: true,
  emailVerified: true,
  lastLoginAt: true,
  createdAt: true,
  profile: {
    select: {
      id: true,
      userId: true,
      fullName: true,
      avatarUrl: true,
      college: true,
      course: true,
      yearOfStudy: true,
      bio: true,
      availability: true,
      availabilitySlots: true,
      learningInterests: true,
      timezone: true,
      profileCompletion: true,
      createdAt: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.UserSelect;

export type SafeUserDto = Prisma.UserGetPayload<{ select: typeof safeUserSelect }>;

export interface AuthResult {
  user: SafeUserDto;
  token: string;
}

export async function registerStudent(input: RegisterInput): Promise<AuthResult> {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const now = new Date();
  const initialCompletion = calculateProfileCompletion({
    fullName: input.fullName,
    college: input.college,
    course: input.course,
    yearOfStudy: input.yearOfStudy,
  });

  const createdUser = await prisma.$transaction(async (tx) => {
    return tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        lastLoginAt: now,
        profile: {
          create: {
            fullName: input.fullName,
            college: input.college,
            course: input.course,
            yearOfStudy: input.yearOfStudy,
            profileCompletion: initialCompletion,
          },
        },
      },
      select: safeUserSelect,
    });
  });

  const token = signAuthToken({
    sub: createdUser.id,
    email: createdUser.email,
    role: createdUser.role,
    tokenVersion: 0,
  });

  return { user: createdUser, token };
}

export async function loginStudent(input: LoginInput): Promise<AuthResult> {
  const userRecord = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      tokenVersion: true,
      passwordHash: true,
    },
  });

  if (!userRecord) {
    // Perform a dummy comparison to avoid timing-based email enumeration
    await bcrypt.compare(input.password, DUMMY_BCRYPT_HASH);
    throw new AppError('Invalid email or password.', 401);
  }

  const passwordValid = await bcrypt.compare(input.password, userRecord.passwordHash);
  if (!passwordValid || !userRecord.isActive) {
    throw new AppError('Invalid email or password.', 401);
  }

  const safeUser = await prisma.user.update({
    where: { id: userRecord.id },
    data: { lastLoginAt: new Date() },
    select: safeUserSelect,
  });

  const token = signAuthToken({
    sub: safeUser.id,
    email: safeUser.email,
    role: safeUser.role,
    tokenVersion: userRecord.tokenVersion,
  });

  return { user: safeUser, token };
}

export async function revokeUserSessions(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
    select: { id: true },
  });
  disconnectUserSockets(userId);
}

export async function getCurrentUser(userId: string): Promise<SafeUserDto> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });

  if (!user || !user.isActive) {
    throw new AppError('Authenticated user not found.', 404);
  }

  return user;
}
