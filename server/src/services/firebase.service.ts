import admin from 'firebase-admin';
import { getStorage } from 'firebase-admin/storage';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { nanoid } from 'nanoid';
import type { PetAnimal } from '../models/pet.model';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  GOOGLE_APPLICATION_CREDENTIALS,
  FIREBASE_STORAGE_BUCKET,
} from '../config/config';

const MIME_TO_EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
  'image/bmp': 'bmp',
  'image/tiff': 'tiff',
};

export function getExtensionForMimeType(mimeType: string): string {
  const normalized = mimeType.toLowerCase().split(';')[0].trim();
  if (normalized in MIME_TO_EXTENSION) {
    return MIME_TO_EXTENSION[normalized];
  }

  if (normalized.startsWith('image/')) {
    const subtype = normalized.slice('image/'.length).split('+')[0];
    const sanitized = subtype.replace(/[^a-z0-9]/g, '');
    if (sanitized.length > 0) {
      return sanitized;
    }
  }

  return 'png';
}

class FirebaseService {
  private static instance: FirebaseService;
  private initialized = false;
  private firestore: Firestore | undefined;

  private constructor() {
    try {
      if (!FIREBASE_STORAGE_BUCKET) {
        throw new Error(
          'FIREBASE_STORAGE_BUCKET environment variable is not set'
        );
      }

      // Prefer an explicitly supplied local key; use the platform identity in production.
      const credential = GOOGLE_APPLICATION_CREDENTIALS
        ? admin.credential.cert(JSON.parse(readFileSync(
          GOOGLE_APPLICATION_CREDENTIALS.startsWith('/')
            ? GOOGLE_APPLICATION_CREDENTIALS
            : join(process.cwd(), GOOGLE_APPLICATION_CREDENTIALS),
          'utf-8'
        )))
        : admin.credential.applicationDefault();

      admin.initializeApp({
        storageBucket: FIREBASE_STORAGE_BUCKET,
        credential,
      });

      this.firestore = getFirestore(admin.app(), 'default');
      this.firestore.settings({ ignoreUndefinedProperties: true });

      this.initialized = true;
      console.log(
        `[FirebaseService] Firebase initialized for storage bucket: ${FIREBASE_STORAGE_BUCKET}`
      );
    } catch (error) {
      console.error('[FirebaseService] Failed to initialize Firebase:', error);
      throw new Error(
        'Could not initialize Firebase Admin SDK. Make sure GOOGLE_APPLICATION_CREDENTIALS is set correctly.'
      );
    }
  }

  public async uploadImageToStorage(
    imageBuffer: Buffer,
      animalType: PetAnimal,
    mimeType = 'image/png'
  ): Promise<string> {
    if (!this.initialized) {
      throw new Error('Firebase Service is not initialized');
    }

    try {
      const bucket = getStorage().bucket();
      const nanoidValue = nanoid(10);
      const normalizedMimeType = mimeType.toLowerCase().split(';')[0].trim() || 'image/png';
      const extension = getExtensionForMimeType(normalizedMimeType);
      const fileName = `images/${animalType}-${nanoidValue}.${extension}`;
      const file = bucket.file(fileName);

      await file.save(imageBuffer, {
        metadata: {
          contentType: normalizedMimeType,
          cacheControl: 'public, max-age=31536000, immutable',
        },
      });

      await file.makePublic();
      return file.publicUrl();
    } catch (error) {
      console.error('[FirebaseService] Failed to upload image:', error);
      throw new Error('Failed to upload image to Firebase Storage');
    }
  }

  public async uploadProfileImage(uid: string, imageBuffer: Buffer, mimeType: string): Promise<string> {
    if (!this.initialized) throw new Error('Firebase Service is not initialized');
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new Error('Invalid user ID');
    if (!mimeType.startsWith('image/')) throw new Error('Profile photo must be an image');
    const extension = getExtensionForMimeType(mimeType.toLowerCase().split(';')[0].trim());
    const file = getStorage().bucket().file(`profiles/${uid}/avatar.${extension}`);
    await file.save(imageBuffer, { metadata: { contentType: mimeType, cacheControl: 'public, max-age=31536000, immutable' }, resumable: false });
    await file.makePublic();
    return `${file.publicUrl()}?v=${Date.now()}`;
  }

  public getFirestore(): Firestore {
    if (!this.initialized) throw new Error('Firebase Service is not initialized');
    if (!this.firestore) throw new Error('Firestore is not initialized');
    return this.firestore;
  }
  public async uploadConversationMedia(buffer: Buffer, conversationId: string, mimeType: string, fileName: string): Promise<string> {
    if (!this.initialized) throw new Error('Firebase Service is not initialized');
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100) || 'attachment';
    const path = `conversations/${conversationId}/${nanoid(18)}-${safeName}`;
    const file = getStorage().bucket().file(path);
    await file.save(buffer, { metadata: { contentType: mimeType, cacheControl: 'private, no-store' }, resumable: false });
    return path;
  }
  public async deleteConversationMedia(path: string): Promise<void> {
    if (!this.initialized) return;
    await getStorage().bucket().file(path).delete({ ignoreNotFound: true });
  }
  public createConversationMediaReadStream(path: string) {
    if (!this.initialized) throw new Error('Firebase Service is not initialized');
    return getStorage().bucket().file(path).createReadStream();
  }
  public async verifyIdToken(token: string): Promise<{ uid: string; email?: string; emailVerified: boolean; name?: string }> {
    if (!this.initialized) throw new Error('Firebase Service is not initialized');
    const decoded = await admin.auth().verifyIdToken(token);
    return { uid: decoded.uid, email: decoded.email, emailVerified: decoded.email_verified === true, name: typeof decoded.name === 'string' ? decoded.name : undefined };
  }

  public static getInstance(): FirebaseService {
    if (!FirebaseService.instance) {
      FirebaseService.instance = new FirebaseService();
    }
    return FirebaseService.instance;
  }
}

export default FirebaseService;

