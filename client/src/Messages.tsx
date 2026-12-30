import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Download, ImagePlus, LockKeyhole, MapPin, MessageCircle, Send, ShieldCheck, Smile, X } from 'lucide-react';
import { API_BASE, api, type Pet } from './lib/api';
import { firebaseAuth, useAuth } from './lib/auth';
import { optimizePetImage } from './lib/image-optimization';

interface Conversation {
  id: string; petId: string; petName: string; petImageUrl: string; participantIds: string[];
  participants: Record<string, { name: string }>; updatedAt: number;
  lastMessage?: { text: string; senderId: string; createdAt: number };
}
interface ChatMessage {
  id: string; senderId: string; senderName: string; text: string; createdAt: number;
  readBy?: string[]; media?: { mimeType: string; fileName: string };
}

const EMOJIS = ['\u{1F600}', '\u{1F604}', '\u{1F602}', '\u{1F970}', '\u{1F60D}', '\u{1F60A}', '\u{1F609}', '\u{1F979}', '\u{1F60E}', '\u{1F917}', '\u{1F914}', '\u{1F622}', '\u2764\uFE0F', '\u{1F49B}', '\u{1F49A}', '\u{1F499}', '\u{1F436}', '\u{1F431}', '\u{1F43E}', '\u{1F9B4}', '\u{1F3E1}', '\u{1F389}', '\u{1F64F}', '\u{1F44D}', '\u{1F44B}', '\u2728', '\u{1F31F}', '\u2600\uFE0F', '\u{1F308}', '\u{1F48C}', '\u{1F495}', '\u{1F63B}'];

function chatDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function chatDateLabel(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const dateDay = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const todayDay = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const offset = Math.round((dateDay - todayDay) / 86_400_000);
  if (offset === 0) return 'Today';
  if (offset === -1) return 'Yesterday';
  if (offset === 1) return 'Tomorrow';
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', ...(date.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }) });
}

export function InboxPage() {
  const [items, setItems] = useState<Conversation[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  useEffect(() => { void api<Conversation[]>('/conversations').then(setItems).catch(cause => setError(cause instanceof Error ? cause.message : 'Could not load inbox')).finally(() => setLoading(false)); }, []);
  return <main className="page-wrap messages-page inbox-page">
    <header className="inbox-page-heading"><div><p className="inbox-eyebrow"><MessageCircle size={15} /> Your PETLUVIA inbox</p><h1>Good conversations start here.</h1><p>Keep every pet adoption conversation together, private, and easy to find.</p></div><Link className="inbox-find-link" to="/pet/list"><span>Explore pets</span><ArrowRight size={17} /></Link></header>
    <section className="inbox-shell">
      <aside className="inbox-rail"><span className="inbox-rail-icon"><LockKeyhole size={19} /></span><p className="inbox-rail-label">A little love,<br />one conversation<br />at a time.</p><span className="inbox-rail-rule" /><p className="inbox-rail-note">Your messages are private to you and the person you contact.</p><div className="inbox-rail-glow" aria-hidden="true" /></aside>
      <div className="inbox-main">
        <header className="inbox-main-heading"><div><span className="inbox-section-kicker">Messages</span><h2>Your conversations</h2></div><span className="inbox-count">{items.length} {items.length === 1 ? 'chat' : 'chats'}</span></header>
        {error && <p className="form-error inbox-error" role="alert">{error}</p>}
        {loading ? <div className="inbox-loading" role="status"><span className="inbox-loading-orbit"><MessageCircle size={22} /></span><strong>Gathering your conversations</strong><p>Your private inbox is on its way.</p></div> : items.length ? <div className="inbox-list">{items.map(item => {
          const otherId = item.participantIds.find(id => id !== user?.uid) ?? '';
          const otherName = item.participants?.[otherId]?.name || 'PETLUVIA member';
          const preview = item.lastMessage?.text || 'Conversation started';
          return <Link className="inbox-item" to={`/messages/${encodeURIComponent(item.id)}`} key={item.id}>
            <span className="inbox-pet-thumb"><img src={item.petImageUrl} alt="" /><i aria-hidden="true" /></span>
            <span className="inbox-item-main"><strong>{otherName}</strong><span className="inbox-item-about">Private chat about <b>{item.petName}</b></span><small>{preview}</small></span>
            <span className="inbox-item-tail"><time>{item.lastMessage?.createdAt ? new Date(item.lastMessage.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}</time><i><ArrowRight size={16} /></i></span>
          </Link>;
        })}</div> : <section className="inbox-empty" aria-labelledby="inbox-empty-title">
          <div className="inbox-empty-art" aria-hidden="true"><span className="inbox-empty-orbit inbox-empty-orbit-one" /><span className="inbox-empty-orbit inbox-empty-orbit-two" /><span className="inbox-empty-icon"><MessageCircle size={42} strokeWidth={1.7} /><i>♥</i></span><span className="inbox-empty-spark inbox-empty-spark-one">✦</span><span className="inbox-empty-spark inbox-empty-spark-two">✧</span></div>
          <p className="inbox-empty-kicker">A fresh start</p><h3 id="inbox-empty-title">Your next lovely<br className="inbox-empty-break" /> conversation is waiting.</h3><p className="inbox-empty-copy">When you message a pet’s owner, your private chat will appear here. Say hello and help a new friendship begin.</p>
          <Link className="inbox-empty-cta" to="/pet/list"><MessageCircle size={17} /><span>Find a pet to message</span><ArrowRight size={16} /></Link>
          <span className="inbox-empty-privacy"><LockKeyhole size={13} /> Only you and the other person can see your chat.</span>
        </section>}
      </div>
    </section>
  </main>;
}

function ChatAttachment({ conversationId, message }: { conversationId: string; message: ChatMessage }) {
  const [url, setUrl] = useState('');
  const [failure, setFailure] = useState('');
  useEffect(() => {
    let active = true;
    let objectUrl = '';
    const controller = new AbortController();
    void firebaseAuth.currentUser?.getIdToken().then(token => fetch(`${API_BASE}/conversations/${encodeURIComponent(conversationId)}/media/${encodeURIComponent(message.id)}`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })).then(async response => {
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(payload?.error || `Attachment request failed (${response.status})`);
      }
      const blob = await response.blob();
      objectUrl = URL.createObjectURL(blob);
      if (active) setUrl(objectUrl);
      else URL.revokeObjectURL(objectUrl);
    }).catch(cause => { if (active && !controller.signal.aborted) setFailure(cause instanceof Error ? cause.message : 'Attachment unavailable'); });
    return () => { active = false; controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [conversationId, message.id]);
  if (failure) return <p className="chat-media-error">{failure}</p>;
  if (!url) return <div className="chat-media-loading" role="status">Loading attachment…</div>;
  if (message.media?.mimeType.startsWith('video/')) return <video className="chat-attachment-video" src={url} controls playsInline preload="metadata" aria-label={message.media.fileName} />;
  const fileName = message.media?.fileName || 'petluvia-image';
  return <a className="chat-attachment-download-link" href={url} download={fileName} title={`Download ${fileName}`} aria-label={`Download ${fileName}`}>
    <img className="chat-attachment-image" src={url} alt={fileName} loading="lazy" />
    <span className="chat-attachment-download-pill"><Download size={14} aria-hidden="true" /><span>Download image</span></span>
  </a>;
}

export function ConversationPage() {
  const { conversationId = '', petId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [live, setLive] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const historyRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const prevMessageCountRef = useRef(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const id = conversationId;
    if (!id && petId) {
      setConversation(null); setMessages([]); setError(''); setLive(false);
      void api<Pet>(`/pets/${encodeURIComponent(petId)}`, {}, false).then(pet => {
        if (!active) return;
        if (!pet.ownerId) throw new Error('This listing does not have a contactable owner yet');
        if (pet.ownerId === user?.uid) throw new Error('You cannot start a conversation with yourself');
        setConversation({
          id: '', petId: pet.id, petName: pet.name, petImageUrl: pet.imageUrl,
          participantIds: [pet.ownerId, user?.uid ?? ''].filter(Boolean),
          participants: { [pet.ownerId]: { name: pet.ownerName || 'Pet owner' }, ...(user ? { [user.uid]: { name: user.name } } : {}) },
          updatedAt: Date.now(),
        });
      }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Could not prepare this conversation'); });
      return () => { active = false; controller.abort(); };
    }
    if (!id) { setError('Conversation not found'); return () => { active = false; controller.abort(); }; }
    const markRead = () => { void api(`/conversations/${encodeURIComponent(id)}/messages/read`, { method: 'POST' }).catch(() => undefined); };
    void Promise.all([api<Conversation>(`/conversations/${encodeURIComponent(id)}`), api<ChatMessage[]>(`/conversations/${encodeURIComponent(id)}/messages`)]).then(([info, history]) => {
      if (!active) return;
      setConversation(info); setMessages(history); markRead();
      void firebaseAuth.currentUser?.getIdToken().then(token => fetch(`${API_BASE}/conversations/${encodeURIComponent(id)}/stream`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })).then(async response => {
        if (!response.ok || !response.body) throw new Error('Live messages are unavailable');
        setLive(true);
        const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
        while (active) {
          const { value, done } = await reader.read(); if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n'); buffer = events.pop() ?? '';
          for (const event of events) {
            const data = event.split('\n').find(line => line.startsWith('data: '))?.slice(6);
            if (event.startsWith('event: messages') && data) {
              const incoming = JSON.parse(data) as ChatMessage[];
              setMessages(incoming);
              if (incoming.some(message => message.senderId !== user?.uid && !message.readBy?.includes(user?.uid ?? ''))) markRead();
            }
          }
        }
        if (active) setLive(false);
      }).catch(cause => { if (active && !controller.signal.aborted) { setLive(false); setError(cause instanceof Error ? cause.message : 'Live chat disconnected'); } });
    }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Conversation not found'); });
    return () => { active = false; controller.abort(); };
  }, [conversationId, petId, user?.uid]);

  useEffect(() => {
    shouldAutoScrollRef.current = true;
    prevMessageCountRef.current = 0;
  }, [conversationId]);

  useEffect(() => {
    const container = historyRef.current;
    if (!container) return;
    const isInitialLoad = prevMessageCountRef.current === 0 && messages.length > 0;
    const hasNewMessage = messages.length > prevMessageCountRef.current;
    prevMessageCountRef.current = messages.length;
    if (isInitialLoad || (hasNewMessage && shouldAutoScrollRef.current)) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages]);

  function handleHistoryScroll() {
    const container = historyRef.current;
    if (!container) return;
    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 120;
  }

  async function submit(event: FormEvent) {
    event.preventDefault(); const clean = text.trim(); if ((!clean && !attachment) || sending) return;
    if (!conversationId && !clean) { setError('Write a message before starting this conversation.'); return; }
    setSending(true); setError('');
    try {
      let activeConversationId = conversationId;
      if (!activeConversationId) {
        const started = await api<{ conversation: Conversation; message: ChatMessage }>('/conversations', {
          method: 'POST', body: JSON.stringify({ petId, text: clean }),
        });
        activeConversationId = started.conversation.id;
        setConversation(started.conversation);
        setMessages([started.message]);
        shouldAutoScrollRef.current = true;
        navigate(`/messages/${encodeURIComponent(activeConversationId)}`, { replace: true });
      }
      if (attachment) {
        const uploadFile = attachment.type.startsWith('image/') ? await optimizePetImage(attachment) : attachment;
        const body = new FormData(); body.append('file', uploadFile, uploadFile.name); body.append('text', conversationId ? clean : '');
        const sent = await api<ChatMessage>(`/conversations/${encodeURIComponent(activeConversationId)}/messages/media`, { method: 'POST', body });
        setMessages(current => current.some(message => message.id === sent.id) ? current : [...current, sent]);
      } else if (conversationId) {
        const sent = await api<ChatMessage>(`/conversations/${encodeURIComponent(activeConversationId)}/messages`, { method: 'POST', body: JSON.stringify({ text: clean }) });
        setMessages(current => current.some(message => message.id === sent.id) ? current : [...current, sent]);
      }
      shouldAutoScrollRef.current = true;
      setText(''); setAttachment(null); setEmojiOpen(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not send message'); }
    finally { setSending(false); }
  }

  function appendEmoji(emoji: string) { setText(current => `${current}${emoji}`); }
  const otherId = conversation?.participantIds.find(id => id !== user?.uid) ?? '';
  const otherName = conversation?.participants?.[otherId]?.name || 'PETLUVIA member';
  return <main className="page-wrap messages-page chat-page-bg">
    <Link className="back-link chat-back-link" to="/messages"><ArrowLeft size={16} /> Back to inbox</Link>
    <div className="chat-glow-shell">
      {!conversation && !error ? <div className="chat-glow-inner chat-loading"><div className="page-loading">Opening conversation…</div></div> : conversation ? <div className="chat-glow-inner chat-layout">
        <aside className="chat-sidebar" aria-label="Pet conversation details">
          <p className="chat-sidebar-kicker"><span /> Adoption chat</p>
          <Link className="chat-pet-card" to={`/pet/${conversation.petId}`}>
            <img className="chat-pet-photo" src={conversation.petImageUrl} alt={conversation.petName} />
            <div className="chat-pet-card-copy"><div className="chat-pet-title-row"><h2>{conversation.petName}</h2><span>Listed</span></div><p>Private conversation about this pet</p><span className="chat-pet-ready"><MapPin size={14} /> Open pet listing</span></div>
          </Link>
          <div className="chat-sidebar-spacer" />
          <div className="chat-sidebar-note"><ShieldCheck size={17} /><p>Direct messaging keeps personal contact details private until you choose to share them.</p></div>
        </aside>
        <section className="chat-panel" aria-label={`Private conversation with ${otherName}`}>
          <header className="chat-header">
            <Link className="chat-person-avatar chat-avatar-glow" to="/messages" aria-label="Back to inbox">{otherName.trim().charAt(0).toUpperCase() || 'P'}<span className={`chat-presence-dot ${live ? 'chat-presence-live' : ''}`} /></Link>
            <div className="chat-header-copy">
              <div className="chat-header-name-row"><strong>{otherName}</strong><span className={`chat-live-pill ${live ? 'chat-live-pill-on' : ''}`}><i />{live ? 'Live connection' : 'Connecting'}</span></div>
              <span className="chat-header-pet"><img src={conversation.petImageUrl} alt="" /> Private chat about <Link to={`/pet/${conversation.petId}`}>{conversation.petName}</Link></span>
            </div>
            <span className="chat-private-label"><LockKeyhole size={14} /> Direct &amp; Private</span>
          </header>
          <div className="chat-canvas-surface">
            <div ref={historyRef} onScroll={handleHistoryScroll} className="chat-history chat-scroll" aria-live="polite">{messages.map((message, index) => {
              const previousMessage = messages[index - 1];
              const showDay = !previousMessage || chatDateKey(previousMessage.createdAt) !== chatDateKey(message.createdAt);
              return <Fragment key={message.id}>
                {showDay && <div className="chat-day-divider" role="separator"><span>{chatDateLabel(message.createdAt)}</span></div>}
                <article className={`chat-message chat-msg-enter ${message.senderId === user?.uid ? 'chat-message-mine' : ''}`}>
                  <span>{message.senderId === user?.uid ? 'You' : message.senderName}</span>
                  {message.text && <p>{message.text}</p>}
                  {message.media && <ChatAttachment conversationId={conversationId} message={message} />}
                  <div className="chat-message-meta"><time>{new Date(message.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>{message.senderId === user?.uid && <span className={`chat-receipt ${message.readBy?.includes(otherId) ? 'chat-receipt-seen' : ''}`} aria-label={message.readBy?.includes(otherId) ? 'Seen' : 'Sent'}>{message.readBy?.includes(otherId) ? '\u2713\u2713 Seen' : '\u2713 Sent'}</span>}</div>
                </article>
              </Fragment>;
            })}</div>
            
          </div>
          <div className="chat-composer-region">
            {error && <p className="form-error chat-error" role="alert">{error}</p>}
            {emojiOpen && <div className="emoji-picker" role="group" aria-label="Choose an emoji">{EMOJIS.map((emoji, index) => <button type="button" key={`${emoji}-${index}`} onClick={() => appendEmoji(emoji)} aria-label={`Insert ${emoji}`}>{emoji}</button>)}</div>}
            {attachment && <div className="chat-attachment-pending"><span>{attachment.type.startsWith('video/') ? 'Video' : 'Image'} ready: {attachment.name}</span><button type="button" onClick={() => { setAttachment(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} aria-label="Remove attachment"><X size={17} /></button></div>}
            <form className="chat-compose chat-composer-row" onSubmit={submit}>
              <input ref={fileInputRef} className="chat-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" onChange={event => { const file = event.target.files?.[0]; if (file) { setAttachment(file); setError(''); } }} aria-label="Attach an image or video" />
              <div className="chat-compose-tools">
                <button type="button" className="chat-tool-button chat-icon-btn" onClick={() => fileInputRef.current?.click()} aria-label="Attach image or video"><ImagePlus size={20} strokeWidth={2.1} /></button>
                <button type="button" className={`chat-tool-button chat-icon-btn ${emojiOpen ? 'chat-tool-active' : ''}`} onClick={() => setEmojiOpen(value => !value)} aria-expanded={emojiOpen} aria-label="Choose emoji"><Smile size={20} strokeWidth={2.1} /></button>
              </div>
              <div className="chat-composer-dock">
                <label className="sr-only" htmlFor="chat-text">Your message</label>
                <textarea id="chat-text" rows={1} maxLength={2000} value={text} onChange={event => setText(event.target.value)} placeholder={`Message ${otherName} about ${conversation.petName}`} />
              </div>
              <button className="primary-button chat-send-btn" disabled={sending || (!text.trim() && (!attachment || !conversationId))} aria-label="Send message">{sending ? 'Sending…' : <><Send size={17} strokeWidth={2.4} /><span>Send</span></>}</button>
            </form>
            <p className="chat-privacy-hint"><LockKeyhole size={12} /> {!conversationId ? 'The owner will see this private chat only after you send your first message.' : 'Your conversation is visible only to its participants.'}</p>
          </div>
        </section>
      </div> : <section className="chat-glow-inner chat-unavailable"><h2>Conversation unavailable</h2><p>{error}</p><button className="outline-button" onClick={() => navigate('/messages')}>Return to inbox</button></section>}
    </div>
  </main>;
}

