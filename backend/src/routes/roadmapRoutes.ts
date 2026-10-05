import { Router } from 'express';
import { generateRoadmap, getActiveRoadmap, updateRoadmapItemStatus } from '../controllers/roadmapController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/generate', authMiddleware, generateRoadmap);
router.get('/', authMiddleware, getActiveRoadmap);
router.patch('/items/:itemId', authMiddleware, updateRoadmapItemStatus);

export default router;
