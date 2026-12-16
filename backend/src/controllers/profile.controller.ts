import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  getMyProfile,
  getPublicProfileByUserId,
  updateMyProfile,
} from '../services/profile.service';
import { UpdateProfileInput } from '../validators/profile.validator';

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const profile = await getMyProfile(req.user.id);

  res.status(200).json({
    success: true,
    data: { profile },
  });
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const profile = await updateMyProfile(req.user.id, req.body as UpdateProfileInput);

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { profile },
  });
});

export const getPublicProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = String(req.params.userId);
  const profile = await getPublicProfileByUserId(userId);

  res.status(200).json({
    success: true,
    data: { profile },
  });
});
