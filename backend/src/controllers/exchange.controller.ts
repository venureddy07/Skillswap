import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  acceptExchangeRequest,
  cancelExchangeRequest,
  createExchangeRequest,
  getExchangeById,
  getExchangeRequestById,
  listMyExchanges,
  listReceivedRequests,
  listSentRequests,
  rejectExchangeRequest,
  updateExchangeStatus,
} from '../services/exchange.service';
import {
  CreateExchangeRequestInput,
  ExchangeListQuery,
  RequestListQuery,
  UpdateExchangeStatusInput,
} from '../validators/exchange.validator';

export const createRequestHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await createExchangeRequest(
    req.user.id,
    req.body as CreateExchangeRequestInput
  );

  res.status(201).json({
    success: true,
    message: 'Exchange request sent successfully.',
    data: result,
  });
});

export const getSentRequestsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const requests = await listSentRequests(
    req.user.id,
    req.query as unknown as RequestListQuery
  );

  res.status(200).json({
    success: true,
    data: { requests },
  });
});

export const getReceivedRequestsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const requests = await listReceivedRequests(
    req.user.id,
    req.query as unknown as RequestListQuery
  );

  res.status(200).json({
    success: true,
    data: { requests },
  });
});

export const getRequestByIdHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const request = await getExchangeRequestById(req.user.id, String(req.params.requestId));

  res.status(200).json({
    success: true,
    data: { request },
  });
});

export const acceptRequestHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await acceptExchangeRequest(req.user.id, String(req.params.requestId));

  res.status(200).json({
    success: true,
    message: 'Exchange request accepted. Exchange is now active.',
    data: result,
  });
});

export const rejectRequestHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const request = await rejectExchangeRequest(req.user.id, String(req.params.requestId));

  res.status(200).json({
    success: true,
    message: 'Exchange request rejected.',
    data: { request },
  });
});

export const cancelRequestHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const request = await cancelExchangeRequest(req.user.id, String(req.params.requestId));

  res.status(200).json({
    success:true,
    message: 'Exchange request cancelled.',
    data: { request },
  });
});

export const listExchangesHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const exchanges = await listMyExchanges(
    req.user.id,
    req.query as unknown as ExchangeListQuery
  );

  res.status(200).json({
    success: true,
    data: { exchanges },
  });
});

export const getExchangeByIdHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const exchange = await getExchangeById(req.user.id, String(req.params.exchangeId));

  res.status(200).json({
    success: true,
    data: { exchange },
  });
});

export const updateExchangeStatusHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const exchange = await updateExchangeStatus(
    req.user.id,
    String(req.params.exchangeId),
    req.body as UpdateExchangeStatusInput
  );

  res.status(200).json({
    success: true,
    message: `Exchange marked as ${exchange.status.toLowerCase()}.`,
    data: { exchange },
  });
});
