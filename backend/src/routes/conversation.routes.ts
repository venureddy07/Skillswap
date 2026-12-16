import { Router } from 'express';
import {
  createConversationHandler,
  getConversationHandler,
  getMessagesHandler,
  listConversationsHandler,
  markConversationReadHandler,
  sendMessageHandler,
} from '../controllers/message.controller';
import { authenticate } from '../middleware/auth.middleware';
import { messageLimiter } from '../middleware/rateLimiter';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import {
  conversationIdParamSchema,
  createConversationSchema,
  messageHistoryQuerySchema,
  sendMessageSchema,
} from '../validators/message.validator';

const router = Router();

router.use(authenticate);

router.get('/', listConversationsHandler);
router.post('/', validateBody(createConversationSchema), createConversationHandler);
router.get('/:conversationId', validateParams(conversationIdParamSchema), getConversationHandler);
router.get(
  '/:conversationId/messages',
  validateParams(conversationIdParamSchema),
  validateQuery(messageHistoryQuerySchema),
  getMessagesHandler
);
router.post(
  '/:conversationId/messages',
  messageLimiter,
  validateParams(conversationIdParamSchema),
  validateBody(sendMessageSchema),
  sendMessageHandler
);
router.patch(
  '/:conversationId/read',
  validateParams(conversationIdParamSchema),
  markConversationReadHandler
);

export default router;
