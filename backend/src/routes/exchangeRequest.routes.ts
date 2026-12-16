import { Router } from 'express';
import {
  acceptRequestHandler,
  cancelRequestHandler,
  createRequestHandler,
  getReceivedRequestsHandler,
  getRequestByIdHandler,
  getSentRequestsHandler,
  rejectRequestHandler,
} from '../controllers/exchange.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import {
  createExchangeRequestSchema,
  requestIdParamSchema,
  requestListQuerySchema,
} from '../validators/exchange.validator';

const router = Router();

router.use(authenticate);

router.post('/', validateBody(createExchangeRequestSchema), createRequestHandler);
router.get('/sent', validateQuery(requestListQuerySchema), getSentRequestsHandler);
router.get('/received', validateQuery(requestListQuerySchema), getReceivedRequestsHandler);
router.get('/:requestId', validateParams(requestIdParamSchema), getRequestByIdHandler);
router.patch('/:requestId/accept', validateParams(requestIdParamSchema), acceptRequestHandler);
router.patch('/:requestId/reject', validateParams(requestIdParamSchema), rejectRequestHandler);
router.patch('/:requestId/cancel', validateParams(requestIdParamSchema), cancelRequestHandler);

export default router;
