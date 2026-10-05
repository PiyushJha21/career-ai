import { Router } from 'express';
import { getRecommendations, getAllCareers } from '../controllers/careerController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/recommendations', authMiddleware, getRecommendations);
router.get('/', getAllCareers);

export default router;
