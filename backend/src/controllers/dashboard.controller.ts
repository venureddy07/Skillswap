import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { getDashboardSummary } from '../services/dashboard.service';

export const getDashboardHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const dashboard = await getDashboardSummary(req.user.id);

  res.status(200).json({
    success: true,
    data: dashboard,
  });
});
