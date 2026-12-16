import { Router } from 'express';
import {
  deleteNotificationHandler,
  listNotificationsHandler,
  markAllNotificationsReadHandler,
  markNotificationReadHandler,
} from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateParams, validateQuery } from '../middleware/validate';
import {
  notificationIdParamSchema,
  notificationListQuerySchema,
} from '../validators/notification.validator';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(notificationListQuerySchema), listNotificationsHandler);
router.patch('/read-all', markAllNotificationsReadHandler);
router.patch(
  '/:notificationId/read',
  validateParams(notificationIdParamSchema),
  markNotificationReadHandler
);
router.delete(
  '/:notificationId',
  validateParams(notificationIdParamSchema),
  deleteNotificationHandler
);

export default router;
