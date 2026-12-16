import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notification.service';
import { NotificationListQuery } from '../validators/notification.validator';

export const listNotificationsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await listNotifications(
    req.user.id,
    req.query as unknown as NotificationListQuery
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const markNotificationReadHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await markNotificationRead(
    req.user.id,
    String(req.params.notificationId)
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const markAllNotificationsReadHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await markAllNotificationsRead(req.user.id);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const deleteNotificationHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const result = await deleteNotification(
    req.user.id,
    String(req.params.notificationId)
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});
