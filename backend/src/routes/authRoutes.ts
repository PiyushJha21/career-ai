import { Router } from 'express';
import { register, login, demoLogin, getProfile, updateEducation } from '../controllers/authController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/demo-login', demoLogin);
router.get('/profile', authMiddleware, getProfile);
router.put('/education', authMiddleware, updateEducation);

export default router;
