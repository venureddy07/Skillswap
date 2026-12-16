import { Router } from 'express';
import {
  getExchangeByIdHandler,
  listExchangesHandler,
  updateExchangeStatusHandler,
} from '../controllers/exchange.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import {
  exchangeIdParamSchema,
  exchangeListQuerySchema,
  updateExchangeStatusSchema,
} from '../validators/exchange.validator';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(exchangeListQuerySchema), listExchangesHandler);
router.get('/:exchangeId', validateParams(exchangeIdParamSchema), getExchangeByIdHandler);
router.patch(
  '/:exchangeId/status',
  validateParams(exchangeIdParamSchema),
  validateBody(updateExchangeStatusSchema),
  updateExchangeStatusHandler
);

export default router;
