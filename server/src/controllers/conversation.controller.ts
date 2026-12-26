import type { Request, Response } from 'express';
import { ConversationService } from '../services/conversation.service';
import FirebaseService from '../services/firebase.service';

let instance: ConversationService | undefined;
const service = () => instance ??= new ConversationService();
const userFor = (req: Request) => ({ uid: req.user!.uid, email: req.user!.email, name: req.user!.name });
const idFor = (req: Request) => String(req.params.conversationId ?? '');

export async function startConversation(req: Request, res: Response): Promise<void> {
  try {
    const petId = typeof req.body?.petId === 'string' ? req.body.petId.trim() : '';
    if (!petId) { res.status(400).json({ success: false, error: 'Pet ID is required' }); return; }
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    if (!text.trim()) { res.status(400).json({ success: false, error: 'Write a message before starting this conversation' }); return; }
    const data = await service().start(petId, userFor(req), text);
    res.status(200).json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not start conversation';
    if (/not found/i.test(message)) { res.status(404).json({ success: false, error: 'Pet or conversation was not found' }); return; }
    if (message.includes('does not have a contactable owner') || message.includes('cannot start a conversation') || message.includes('first message must contain')) {
      res.status(400).json({ success: false, error: message });
      return;
    }
    console.error('[Conversations] Failed to start conversation:', error);
    res.status(500).json({ success: false, error: 'Could not start the conversation. Please try again.' });
  }
}

export async function listConversations(req: Request, res: Response): Promise<void> {
  try { res.json({ success: true, data: await service().list(req.user!.uid) }); }
  catch { res.status(500).json({ success: false, error: 'Could not load inbox' }); }
}

export async function getConversation(req: Request, res: Response): Promise<void> {
  try {
    const data = await service().get(idFor(req), req.user!.uid);
    if (!data) { res.status(404).json({ success: false, error: 'Conversation not found' }); return; }
    res.json({ success: true, data });
  } catch { res.status(500).json({ success: false, error: 'Could not load conversation' }); }
}

export async function getMessages(req: Request, res: Response): Promise<void> {
  try {
    if (!await service().get(idFor(req), req.user!.uid)) { res.status(404).json({ success: false, error: 'Conversation not found' }); return; }
    res.json({ success: true, data: await service().messages(idFor(req)) });
  } catch { res.status(500).json({ success: false, error: 'Could not load messages' }); }
}

export async function sendMessage(req: Request, res: Response): Promise<void> {
  try {
    const id = idFor(req);
    if (!await service().get(id, req.user!.uid)) { res.status(404).json({ success: false, error: 'Conversation not found' }); return; }
    if (typeof req.body?.text !== 'string') { res.status(400).json({ success: false, error: 'Message text is required' }); return; }
    const sender = userFor(req);
    const message = await service().send(id, sender, req.body.text);
    res.status(201).json({ success: true, data: message });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not send message';
    if (/not found/i.test(message)) { res.status(404).json({ success: false, error: 'Conversation not found' }); return; }
    if (message.includes('Message must contain')) { res.status(400).json({ success: false, error: message }); return; }
    console.error('[Conversations] Failed to send message:', error);
    res.status(500).json({ success: false, error: 'Could not send the message. Please try again.' });
  }
}

export async function sendMediaMessage(req: Request, res: Response): Promise<void> {
  try {
    const id = idFor(req);
    if (!await service().get(id, req.user!.uid)) { res.status(404).json({ success: false, error: 'Conversation not found' }); return; }
    if (!req.file) { res.status(400).json({ success: false, error: 'Choose an image or video first' }); return; }
    const sender = userFor(req);
    const data = await service().sendMedia(id, sender, req.file.buffer, req.file.mimetype, req.file.originalname, typeof req.body?.text === 'string' ? req.body.text : '');
    res.status(201).json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not send attachment';
    if (/not found/i.test(message)) { res.status(404).json({ success: false, error: 'Conversation not found' }); return; }
    if (message.includes('supported') || message.includes('50 MB') || message.includes('2000 characters') || message.startsWith('Choose a ')) { res.status(400).json({ success: false, error: message }); return; }
    console.error('[Conversations] Failed to send attachment:', error);
    res.status(500).json({ success: false, error: 'Could not send the attachment. Please try again.' });
  }
}

export async function markConversationRead(req: Request, res: Response): Promise<void> {
  try {
    const id = idFor(req);
    if (!await service().get(id, req.user!.uid)) { res.status(404).json({ success: false, error: 'Conversation not found' }); return; }
    await service().markRead(id, req.user!.uid);
    res.json({ success: true });
  } catch (error) {
    console.error('[Conversations] Failed to mark messages read:', error);
    res.status(500).json({ success: false, error: 'Could not update read status' });
  }
}

export async function getConversationMedia(req: Request, res: Response): Promise<void> {
  try {
    const media = await service().media(idFor(req), String(req.params.messageId ?? ''), req.user!.uid);
    if (!media) { res.status(404).json({ success: false, error: 'Attachment record not found in this conversation' }); return; }
    res.set({ 'Content-Type': media.mimeType, 'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(media.fileName)}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    const stream = FirebaseService.getInstance().createConversationMediaReadStream(media.storagePath);
    stream.on('error', error => {
      const code = (error as NodeJS.ErrnoException).code;
      const missing = String(code) === '404' || code === 'ENOENT';
      console.error('[Conversations] Could not stream attachment:', error);
      if (!res.headersSent) res.status(missing ? 404 : 500).json({ success: false, error: missing ? 'Attachment file is missing from Storage' : 'Could not stream attachment' });
      else res.destroy(error);
    });
    stream.pipe(res);
  } catch (error) {
    console.error('[Conversations] Could not load attachment:', error);
    if (!res.headersSent) res.status(500).json({ success: false, error: 'Could not load attachment' });
  }
}

export async function streamMessages(req: Request, res: Response): Promise<void> {
  const id = idFor(req);
  try {
    if (!await service().get(id, req.user!.uid)) { res.status(404).json({ success: false, error: 'Conversation not found' }); return; }
    res.status(200);
    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.flushHeaders();
    res.write(`event: ready\ndata: {}\n\n`);
    const unsubscribe = service().watch(id, messages => res.write(`event: messages\ndata: ${JSON.stringify(messages)}\n\n`), () => res.write(`event: error\ndata: {}\n\n`));
    const keepAlive = setInterval(() => res.write(': keep-alive\n\n'), 25000);
    req.on('close', () => { clearInterval(keepAlive); unsubscribe(); });
  } catch { if (!res.headersSent) res.status(500).json({ success: false, error: 'Could not stream messages' }); else res.end(); }
}

