import { Router } from 'express';
import { analyzeWhatIf, getSimulationHistory } from '../controllers/simulatorController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/analyze', authMiddleware, analyzeWhatIf);
router.get('/history', authMiddleware, getSimulationHistory);

export default router;
