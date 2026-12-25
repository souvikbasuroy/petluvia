import type { Request, Response, NextFunction } from 'express';
import FirebaseService from '../services/firebase.service';

// eslint-disable-next-line @typescript-eslint/no-namespace
declare global { namespace Express { interface Request { user?: { uid: string; email: string; name: string; role: 'admin' | 'user' } } } }
export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const match = req.header('authorization')?.match(/^Bearer\s+(.+)$/i);
  if (!match) { res.status(401).json({ success: false, error: 'Authentication required' }); return; }
  try {
    const decoded = await FirebaseService.getInstance().verifyIdToken(match[1]);
    const email = decoded.email ?? '';
    req.user = { uid: decoded.uid, email, name: decoded.name?.trim() || email.split('@')[0] || 'PETLUVIA member', role: decoded.emailVerified && email.toLowerCase() === 'souvikbasuroy1@gmail.com' ? 'admin' : 'user' };
    next();
  } catch { res.status(401).json({ success: false, error: 'Invalid or expired authentication token' }); }
}
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'admin') { res.status(403).json({ success: false, error: 'Admin access required' }); return; }
  next();
}
