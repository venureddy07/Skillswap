import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import profileRoutes from './profile.routes';
import skillRoutes from './skill.routes';
import matchingRoutes from './matching.routes';
import exchangeRequestRoutes from './exchangeRequest.routes';
import exchangeRoutes from './exchange.routes';
import conversationRoutes from './conversation.routes';
import notificationRoutes from './notification.routes';
import reviewRoutes from './review.routes';
import settingsRoutes from './settings.routes';
import dashboardRoutes from './dashboard.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/profiles', profileRoutes);
router.use('/skills', skillRoutes);
router.use('/matches', matchingRoutes);
router.use('/exchange-requests', exchangeRequestRoutes);
router.use('/exchanges', exchangeRoutes);
router.use('/conversations', conversationRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reviews', reviewRoutes);
router.use('/settings', settingsRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
