import { Router } from 'express';
import {
  createMySkill,
  getSkillDetails,
  listMySkills,
  listSkills,
  patchMySkill,
  removeMySkill,
} from '../controllers/skill.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import {
  addUserSkillSchema,
  browseSkillsQuerySchema,
  skillIdParamSchema,
  updateUserSkillSchema,
  userSkillIdParamSchema,
} from '../validators/skill.validator';

const router = Router();

router.use(authenticate);

// Authenticated student's own skills (must precede /:skillId)
router.get('/me', listMySkills);
router.post('/me', validateBody(addUserSkillSchema), createMySkill);
router.patch(
  '/me/:userSkillId',
  validateParams(userSkillIdParamSchema),
  validateBody(updateUserSkillSchema),
  patchMySkill
);
router.delete('/me/:userSkillId', validateParams(userSkillIdParamSchema), removeMySkill);

// Canonical skill exploration
router.get('/', validateQuery(browseSkillsQuerySchema), listSkills);
router.get('/:skillId', validateParams(skillIdParamSchema), getSkillDetails);

export default router;
