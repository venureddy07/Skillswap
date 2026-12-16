import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { disconnectUserSockets } from '../realtime/emitter';
import { AppError } from '../utils/AppError';
import { signAuthToken } from '../utils/jwt';
import { ChangePasswordInput, UpdateSettingsInput } from '../validators/settings.validator';

const BCRYPT_ROUNDS = 12;

const settingsUserSelect = {
  id: true,
  email: true,
  role: true,
  isActive: true,
  emailVerified: true,
  lastLoginAt: true,
  createdAt: true,
  profile: {
    select: {
      timezone: true,
      availabilitySlots: true,
    },
  },
} satisfies Prisma.UserSelect;

function formatSettings(user: Prisma.UserGetPayload<{ select: typeof settingsUserSelect }>) {
  return {
    account: {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    },
    preferences: {
      timezone: user.profile?.timezone ?? 'UTC',
      availabilitySlots: user.profile?.availabilitySlots ?? [],
    },
  };
}

export async function getStudentSettings(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: settingsUserSelect,
  });

  if (!user || !user.isActive) {
    throw new AppError('Student account not found.', 404);
  }

  return formatSettings(user);
}

export async function updateStudentSettings(userId: string, input: UpdateSettingsInput) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      isActive: true,
      profile: { select: { id: true } },
    },
  });

  if (!existing || !existing.isActive || !existing.profile) {
    throw new AppError('Student profile not found.', 404);
  }

  const profileUpdate: Prisma.ProfileUpdateInput = {};
  if (input.timezone !== undefined) profileUpdate.timezone = input.timezone;
  if (input.availabilitySlots !== undefined) {
    profileUpdate.availabilitySlots = input.availabilitySlots;
  }

  await prisma.profile.update({
    where: { userId },
    data: profileUpdate,
  });

  const updatedUser = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: settingsUserSelect,
  });

  return formatSettings(updatedUser);
}

export async function changeStudentPassword(userId: string, input: ChangePasswordInput) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      isActive: true,
      passwordHash: true,
    },
  });

  if (!user || !user.isActive) {
    throw new AppError('Student account not found.', 404);
  }

  const currentMatches = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!currentMatches) {
    throw new AppError('Current password is incorrect.', 401);
  }

  if (input.currentPassword === input.newPassword) {
    throw new AppError('New password must be different from your current password.', 400);
  }

  const newPasswordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: newPasswordHash,
      tokenVersion: { increment: 1 },
    },
    select: {
      id: true,
      email: true,
      role: true,
      tokenVersion: true,
    },
  });

  // Terminate any active sockets bound to previous tokens
  disconnectUserSockets(userId);

  const token = signAuthToken({
    sub: updatedUser.id,
    email: updatedUser.email,
    role: updatedUser.role,
    tokenVersion: updatedUser.tokenVersion,
  });

  return { updated: true, token };
}
