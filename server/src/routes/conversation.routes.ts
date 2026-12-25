import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.middleware';
import { getConversation, getConversationMedia, getMessages, listConversations, markConversationRead, sendMediaMessage, sendMessage, startConversation, streamMessages } from '../controllers/conversation.controller';
import type { Request, Response, NextFunction } from 'express';

const router = Router();
const mediaUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 }, fileFilter: (_req, file, done) => {
  if (['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'].includes(file.mimetype)) done(null, true);
  else done(null, false);
} });
const uploadConversationMedia = (req: Request, res: Response, next: NextFunction): void => {
  mediaUpload.single('file')(req, res, error => {
    if (!error) { next(); return; }
    const message = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
      ? 'Attachments must be 50 MB or smaller'
      : 'Could not upload this attachment';
    res.status(400).json({ success: false, error: message });
  });
};
router.use(authenticate);
router.post('/', startConversation);
router.get('/', listConversations);
router.get('/:conversationId', getConversation);
router.get('/:conversationId/messages', getMessages);
router.post('/:conversationId/messages/read', markConversationRead);
router.post('/:conversationId/messages/media', uploadConversationMedia, sendMediaMessage);
router.post('/:conversationId/messages', sendMessage);
router.get('/:conversationId/media/:messageId', getConversationMedia);
router.get('/:conversationId/stream', streamMessages);
export default router;

