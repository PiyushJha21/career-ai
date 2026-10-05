import { Router } from 'express';
import {
  getAllSkills,
  getSkillGraph,
  getUserSkills,
  addUserSkill,
  removeUserSkill,
} from '../controllers/skillsController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', getAllSkills);
router.get('/graph', (req, res, next) => {
  if (req.headers.authorization) {
    authMiddleware(req as any, res, next);
  } else {
    next();
  }
}, getSkillGraph);

router.get('/user', authMiddleware, getUserSkills);
router.post('/user', authMiddleware, addUserSkill);
router.delete('/user/:skillId', authMiddleware, removeUserSkill);

export default router;
