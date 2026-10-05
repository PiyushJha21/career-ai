import { Router } from 'express';
import multer from 'multer';
import { uploadAndParseResume, getLatestResume } from '../controllers/resumeController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

router.post('/upload', authMiddleware, upload.single('resume'), uploadAndParseResume);
router.get('/latest', authMiddleware, getLatestResume);

export default router;
