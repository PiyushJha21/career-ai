import { Router } from 'express';
import { analyzeProfile, getStoredGitHubProfile } from '../controllers/githubController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/analyze', authMiddleware, analyzeProfile);
router.get('/', authMiddleware, getStoredGitHubProfile);

export default router;
