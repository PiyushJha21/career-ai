import { Router } from 'express';
import { analyzeJobDescription, getAllJobs, getJobById } from '../controllers/jobController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Optional auth so guests can explore, while logged-in users get live scores
router.post('/analyze', (req, res, next) => {
  if (req.headers.authorization) {
    authMiddleware(req as any, res, next);
  } else {
    next();
  }
}, analyzeJobDescription);

router.get('/', (req, res, next) => {
  if (req.headers.authorization) {
    authMiddleware(req as any, res, next);
  } else {
    next();
  }
}, getAllJobs);

router.get('/:id', (req, res, next) => {
  if (req.headers.authorization) {
    authMiddleware(req as any, res, next);
  } else {
    next();
  }
}, getJobById);

export default router;
