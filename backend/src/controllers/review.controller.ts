import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createReview,
  getExchangeReviews,
  getMyReceivedReviews,
  getMyWrittenReviews,
  getPublicStudentReviews,
} from '../services/review.service';
import { CreateReviewInput } from '../validators/review.validator';

export const createReviewHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await createReview(req.user.id, req.body as CreateReviewInput);

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully.',
    data: result,
  });
});

export const getMyWrittenReviewsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const reviews = await getMyWrittenReviews(req.user.id);

  res.status(200).json({
    success: true,
    data: { reviews },
  });
});

export const getMyReceivedReviewsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await getMyReceivedReviews(req.user.id);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getPublicStudentReviewsHandler = asyncHandler(async (req: Request, res: Response) => {
  const result = await getPublicStudentReviews(String(req.params.userId));

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getExchangeReviewsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await getExchangeReviews(req.user.id, String(req.params.exchangeId));

  res.status(200).json({
    success: true,
    data: result,
  });
});
