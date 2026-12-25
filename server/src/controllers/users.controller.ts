import type { Request, Response } from 'express';
import FirebaseService from '../services/firebase.service';

export async function uploadMyAvatar(req: Request, res: Response): Promise<void> {
  if (!req.user) { res.status(401).json({ success: false, error: 'Authentication required' }); return; }
  if (!req.file || !req.file.mimetype.startsWith('image/')) { res.status(400).json({ success: false, error: 'Choose an image for your profile photo' }); return; }
  try {
    const avatarUrl = await FirebaseService.getInstance().uploadProfileImage(req.user.uid, req.file.buffer, req.file.mimetype);
    res.json({ success: true, data: { avatarUrl } });
  } catch (error) {
    console.error('[Users] Could not upload profile photo:', error);
    res.status(500).json({ success: false, error: 'Could not save your profile photo. Please try again.' });
  }
}
