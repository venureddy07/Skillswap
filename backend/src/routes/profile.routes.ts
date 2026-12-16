import { Router } from 'express';
import { getMe, getPublicProfile, updateMe } from '../controllers/profile.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateBody, validateParams } from '../middleware/validate';
import { updateProfileSchema, userIdParamSchema } from '../validators/profile.validator';

const router = Router();

router.use(authenticate);

router.get('/me', getMe);
router.patch('/me', validateBody(updateProfileSchema), updateMe);
router.get('/:userId', validateParams(userIdParamSchema), getPublicProfile);

export default router;
