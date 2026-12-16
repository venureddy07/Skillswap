import { Router } from 'express';
import {
  createReviewHandler,
  getExchangeReviewsHandler,
  getMyReceivedReviewsHandler,
  getMyWrittenReviewsHandler,
  getPublicStudentReviewsHandler,
} from '../controllers/review.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateBody, validateParams } from '../middleware/validate';
import { exchangeIdParamSchema } from '../validators/exchange.validator';
import { userIdParamSchema } from '../validators/profile.validator';
import { createReviewSchema } from '../validators/review.validator';

const router = Router();

router.use(authenticate);

router.post('/', validateBody(createReviewSchema), createReviewHandler);
router.get('/me', getMyWrittenReviewsHandler);
router.get('/received', getMyReceivedReviewsHandler);
router.get('/student/:userId', validateParams(userIdParamSchema), getPublicStudentReviewsHandler);
router.get(
  '/exchange/:exchangeId',
  validateParams(exchangeIdParamSchema),
  getExchangeReviewsHandler
);

export default router;
