import { Router } from 'express';
import {
  changePasswordHandler,
  getSettingsHandler,
  updateSettingsHandler,
} from '../controllers/settings.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import { changePasswordSchema, updateSettingsSchema } from '../validators/settings.validator';

const router = Router();

router.use(authenticate);

router.get('/', getSettingsHandler);
router.patch('/', validateBody(updateSettingsSchema), updateSettingsHandler);
router.patch(
  '/password',
  authLimiter,
  validateBody(changePasswordSchema),
  changePasswordHandler
);

export default router;
