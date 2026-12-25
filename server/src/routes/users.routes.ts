import { Router } from 'express';
import multer from 'multer';
import { uploadMyAvatar } from '../controllers/users.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, done) => done(null, file.mimetype.startsWith('image/')),
});

router.post('/me/avatar', authenticate, avatarUpload.single('image'), uploadMyAvatar);

export default router;
