import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  changeStudentPassword,
  getStudentSettings,
  updateStudentSettings,
} from '../services/settings.service';
import { ChangePasswordInput, UpdateSettingsInput } from '../validators/settings.validator';

export const getSettingsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const settings = await getStudentSettings(req.user.id);

  res.status(200).json({
    success: true,
    data: settings,
  });
});

export const updateSettingsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const settings = await updateStudentSettings(
    req.user.id,
    req.body as UpdateSettingsInput
  );

  res.status(200).json({
    success: true,
    message: 'Settings updated successfully.',
    data: settings,
  });
});

export const changePasswordHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await changeStudentPassword(req.user.id, req.body as ChangePasswordInput);

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
    data: result,
  });
});
