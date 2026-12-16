import { Router } from 'express';
import {
  getCandidateMatchDetails,
  listRecommendedMatches,
} from '../controllers/matching.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateParams, validateQuery } from '../middleware/validate';
import { matchesQuerySchema } from '../validators/matching.validator';
import { userIdParamSchema } from '../validators/profile.validator';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(matchesQuerySchema), listRecommendedMatches);
router.get('/:userId', validateParams(userIdParamSchema), getCandidateMatchDetails);

export default router;
