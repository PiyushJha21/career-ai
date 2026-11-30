import { Router } from 'express';
import { analyzeProfile, getStoredGitHubProfile, getRateLimitInfo } from '../controllers/githubController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/analyze', authMiddleware, analyzeProfile);
router.get('/', authMiddleware, getStoredGitHubProfile);
router.get('/rate-limit', authMiddleware, getRateLimitInfo);

export default router;
