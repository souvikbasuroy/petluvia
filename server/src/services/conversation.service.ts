import { FieldValue, type QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { createHash } from 'node:crypto';
import FirebaseService from './firebase.service';
import { PetService } from './pet.service';

export interface ChatUser { uid: string; name: string; email: string }
export interface ChatMedia { mimeType: string; fileName: string }
export interface ChatMessage { id: string; senderId: string; senderName: string; text: string; createdAt: number; readBy?: string[]; media?: ChatMedia; storagePath?: string }
export interface Conversation {
  id: string; petId: string; petName: string; petImageUrl: string; participantIds: string[];
  participants: Record<string, { name: string }>; updatedAt: number;
  lastMessage?: { text: string; senderId: string; createdAt: number };
}
export interface StartedConversation { conversation: Conversation; message: ChatMessage }

const mapConversation = (doc: QueryDocumentSnapshot): Conversation => ({ id: doc.id, ...doc.data() } as Conversation);
const publicMessage = (doc: QueryDocumentSnapshot): ChatMessage => {
  const safe = { ...doc.data() } as ChatMessage;
  delete safe.storagePath;
  safe.id = doc.id;
  return safe;
};

export class ConversationService {
  private readonly firestore = FirebaseService.getInstance().getFirestore();
  private readonly collection = this.firestore.collection('conversations');
  private readonly pets = new PetService();

  async start(petId: string, requester: ChatUser, text: string): Promise<StartedConversation> {
    const clean = text.trim();
    if (!clean || clean.length > 2000) throw new Error('Your first message must contain 1 to 2000 characters');
    const pet = await this.pets.getPetById(petId);
    if (!pet.ownerId) throw new Error('This listing does not have a contactable owner yet');
    if (pet.ownerId === requester.uid) throw new Error('You cannot start a conversation with yourself');
    const ownerId = pet.ownerId;
    const participantIds = [ownerId, requester.uid].sort();
    const id = createHash('sha256').update(`${petId}:${participantIds.join(':')}`).digest('hex');
    const ref = this.collection.doc(id);
    const message: ChatMessage = { id: this.firestore.collection('_messageIds').doc().id, senderId: requester.uid, senderName: requester.name, text: clean, createdAt: Date.now(), readBy: [requester.uid] };
    await this.firestore.runTransaction(async transaction => {
      const existing = await transaction.get(ref);
      if (!existing.exists) {
        transaction.create(ref, {
          petId, petName: pet.name, petImageUrl: pet.imageUrl, participantIds,
          participants: {
            [ownerId]: { name: pet.ownerName || 'Pet owner' },
            [requester.uid]: { name: requester.name },
          },
          updatedAt: message.createdAt,
          lastMessage: { text: clean, senderId: requester.uid, createdAt: message.createdAt },
        });
      } else {
        transaction.update(ref, { updatedAt: message.createdAt, lastMessage: { text: clean, senderId: requester.uid, createdAt: message.createdAt } });
      }
      transaction.create(ref.collection('messages').doc(message.id), message);
    });
    const snapshot = await ref.get();
    return { conversation: { id: snapshot.id, ...snapshot.data() } as Conversation, message };
  }

  async list(uid: string): Promise<Conversation[]> {
    const snapshot = await this.collection.where('participantIds', 'array-contains', uid).get();
    // Hide legacy empty threads created before conversations were started by the first message.
    return snapshot.docs.map(mapConversation).filter(conversation => !!conversation.lastMessage).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async get(id: string, uid: string): Promise<Conversation | null> {
    const snapshot = await this.collection.doc(id).get();
    if (!snapshot.exists) return null;
    const conversation = { id: snapshot.id, ...snapshot.data() } as Conversation;
    return conversation.participantIds.includes(uid) ? conversation : null;
  }

  async messages(id: string): Promise<ChatMessage[]> {
    const snapshot = await this.collection.doc(id).collection('messages').orderBy('createdAt', 'desc').limit(100).get();
    return snapshot.docs.map(publicMessage).reverse();
  }

  async send(id: string, sender: ChatUser, text: string): Promise<ChatMessage> {
    const clean = text.trim();
    if (!clean || clean.length > 2000) throw new Error('Message must contain 1 to 2000 characters');
    const conversation = this.collection.doc(id);
    const message: ChatMessage = { id: this.firestore.collection('_messageIds').doc().id, senderId: sender.uid, senderName: sender.name, text: clean, createdAt: Date.now(), readBy: [sender.uid] };
    await this.firestore.runTransaction(async transaction => {
      const current = await transaction.get(conversation);
      if (!current.exists || !(current.data()?.participantIds as string[] | undefined)?.includes(sender.uid)) throw new Error('Conversation not found');
      transaction.create(conversation.collection('messages').doc(message.id), message);
      transaction.update(conversation, { updatedAt: message.createdAt, lastMessage: { text: clean, senderId: sender.uid, createdAt: message.createdAt } });
    });
    return message;
  }

  async sendMedia(id: string, sender: ChatUser, buffer: Buffer, mimeType: string, fileName: string, text: string): Promise<ChatMessage> {
    const clean = text.trim();
    if (!buffer.length || buffer.length > 50 * 1024 * 1024) throw new Error('Attachment must be 50 MB or smaller');
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'].includes(mimeType)) throw new Error('Choose a JPG, PNG, WebP, GIF, MP4, or WebM file');
    if (clean.length > 2000) throw new Error('Message text must be 2000 characters or fewer');
    const existing = await this.get(id, sender.uid);
    if (!existing) throw new Error('Conversation not found');
    const firebase = FirebaseService.getInstance();
    const path = await firebase.uploadConversationMedia(buffer, id, mimeType, fileName);
    const message: ChatMessage = {
      id: this.firestore.collection('_messageIds').doc().id, senderId: sender.uid, senderName: sender.name,
      text: clean, createdAt: Date.now(), readBy: [sender.uid], storagePath: path,
      media: { mimeType, fileName: fileName.slice(0, 160) },
    };
    try {
      const conversation = this.collection.doc(id);
      await this.firestore.runTransaction(async transaction => {
        const current = await transaction.get(conversation);
        if (!current.exists || !(current.data()?.participantIds as string[] | undefined)?.includes(sender.uid)) throw new Error('Conversation not found');
        transaction.create(conversation.collection('messages').doc(message.id), message);
        transaction.update(conversation, { updatedAt: message.createdAt, lastMessage: { text: clean || (mimeType.startsWith('video/') ? 'Video attachment' : 'Image attachment'), senderId: sender.uid, createdAt: message.createdAt } });
      });
    } catch (error) {
      await firebase.deleteConversationMedia(path).catch(() => undefined);
      throw error;
    }
    const safe = { ...message };
    delete safe.storagePath;
    return safe;
  }

  async markRead(id: string, uid: string): Promise<void> {
    const snapshot = await this.collection.doc(id).collection('messages').orderBy('createdAt', 'desc').limit(100).get();
    const batch = this.firestore.batch();
    let changed = false;
    for (const doc of snapshot.docs) {
      const message = doc.data() as ChatMessage;
      if (message.senderId !== uid && !message.readBy?.includes(uid)) { batch.update(doc.ref, { readBy: FieldValue.arrayUnion(uid) }); changed = true; }
    }
    if (changed) await batch.commit();
  }

  async media(id: string, messageId: string, uid: string): Promise<{ storagePath: string; mimeType: string; fileName: string } | null> {
    if (!await this.get(id, uid)) return null;
    const snapshot = await this.collection.doc(id).collection('messages').doc(messageId).get();
    if (!snapshot.exists) return null;
    const message = snapshot.data() as ChatMessage;
    if (!message.storagePath || !message.media) return null;
    return { storagePath: message.storagePath, ...message.media };
  }

  watch(id: string, onMessages: (messages: ChatMessage[]) => void, onError: (error: Error) => void): () => void {
    return this.collection.doc(id).collection('messages').orderBy('createdAt', 'desc').limit(100).onSnapshot(snapshot => {
      onMessages(snapshot.docs.map(publicMessage).reverse());
    }, error => onError(error));
  }
}

