import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  getCurrentUser,
  loginStudent,
  registerStudent,
  revokeUserSessions,
} from '../services/auth.service';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerStudent(req.body as RegisterInput);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    data: result,
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginStudent(req.body as LoginInput);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: result,
  });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const user = await getCurrentUser(req.user.id);

  res.status(200).json({
    success: true,
    data: { user },
  });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  await revokeUserSessions(req.user.id);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully. Active session tokens revoked.',
  });
});
