import { Router } from 'express';
import { getDashboardHandler } from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);
router.get('/', getDashboardHandler);

export default router;
