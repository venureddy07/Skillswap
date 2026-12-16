import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { getMatchDetails, getRecommendedMatches } from '../services/matching.service';
import { MatchesQueryInput } from '../validators/matching.validator';

export const listRecommendedMatches = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const result = await getRecommendedMatches(req.user.id, req.query as unknown as MatchesQueryInput);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getCandidateMatchDetails = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const result = await getMatchDetails(req.user.id, String(req.params.userId));

  res.status(200).json({
    success: true,
    data: { match: result },
  });
});
