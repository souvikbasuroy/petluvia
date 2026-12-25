import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { aiStatus, analyzePetImage, proofreadPetDescription, translatePetDescription, writePetDescription } from '../controllers/ai.controller';

const router = Router();
const aiLimiter = rateLimit({ windowMs: 60_000, limit: 12, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: 'AI request limit reached. Please wait a minute and try again.' } });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, callback) => callback(null, file.mimetype.startsWith('image/')) });

router.get('/status', aiStatus);
router.post('/analyze-image', aiLimiter, upload.single('image'), analyzePetImage);
router.post('/write', aiLimiter, writePetDescription);
router.post('/proofread', aiLimiter, proofreadPetDescription);
router.post('/translate', aiLimiter, translatePetDescription);
export default router;
