import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUp, Bell, Camera, CheckCircle2, CircleUserRound, ExternalLink, FileText, Globe2, Heart, Home, KeyRound, LocateFixed, LogOut, MapPin, MessageCircle, PawPrint, Plus, Save, Search, Settings, ShieldCheck, Smile, Sparkles, SpellCheck, Stethoscope, Trash2, Upload, Wand2, X } from 'lucide-react';
import { divIcon } from 'leaflet';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { getCitiesOfState, getCountries, getStatesOfCountry, type ICity, type ICountry, type IState } from '@countrystatecity/countries-browser';
import 'leaflet/dist/leaflet.css';
import LandingPage from './LandingPage';
import { ConversationPage, InboxPage } from './Messages';
import { useAuth } from './lib/auth';
import { ageLabel, api, PET_ANIMAL_TYPES, normalizePetAnimal, petAnimalLabel, type Pet, type PetAnimal } from './lib/api';

function App() {
  return <>
    <NavigationLoadingOverlay />
    <Routes>
      <Route path="/" element={<LandingRoute />} />
      <Route path="/login" element={<AuthPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<SiteLayout />}>
          <Route path="/pet/list" element={<PetListPage />} />
          <Route path="/pet/add" element={<AddPetPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/messages" element={<InboxPage />} />
          <Route path="/messages/:conversationId" element={<ConversationPage />} />
        </Route>
      </Route>
      <Route element={<SiteLayout />}>
        <Route path="/map" element={<PetMapPage />} />
        <Route path="/pet/:id" element={<PetDetailPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </>;
}

function NavigationLoadingOverlay() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const locationRef = useRef(`${location.pathname}${location.search}`);
  const hideTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const showBriefly = () => {
      setVisible(true);
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = window.setTimeout(() => setVisible(false), 620);
    };

    const nextLocation = `${location.pathname}${location.search}`;
    if (locationRef.current !== nextLocation) {
      locationRef.current = nextLocation;
      showBriefly();
    }

    const handleNavigationClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;

      let destination: URL;
      try { destination = new URL(anchor.href, window.location.href); }
      catch { return; }
      if (destination.origin !== window.location.origin) return;
      if (`${destination.pathname}${destination.search}` === `${window.location.pathname}${window.location.search}`) return;
      showBriefly();
    };

    document.addEventListener('click', handleNavigationClick, true);
    return () => {
      document.removeEventListener('click', handleNavigationClick, true);
      window.clearTimeout(hideTimerRef.current);
    };
  }, [location.pathname, location.search]);

  return visible ? <PageLoading overlay /> : null;
}

function LandingRoute() {
  const { user } = useAuth();
  const navigate = useNavigate();
  return <LandingPage onAdopt={() => navigate(user ? '/pet/list' : '/login')} />;
}

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoading />;
  return user ? <Outlet /> : <Navigate to="/login" state={{ from: location }} replace />;
}

function SiteLayout() {
  const { user } = useAuth();
  useEffect(() => {
    const currentUid = user?.uid;
    if (!currentUid) return;
    const seen = new Map<string, string>();
    let ready = false;
    let active = true;
    async function pollMessages() {
      try {
        const conversations = await api<Array<{ id: string; petName: string; lastMessage?: { text: string; senderId: string; createdAt: number } }>>('/conversations');
        for (const chat of conversations) {
          const latest = chat.lastMessage;
          if (ready && latest && latest.senderId !== currentUid && seen.get(chat.id) !== String(latest.createdAt) && document.hidden && Notification.permission === 'granted' && localStorage.getItem(`petluvia-message-notifications-${currentUid}`) === 'true') {
            new Notification(`New message about ${chat.petName}`, { body: latest.text || 'You received a new message.', tag: `petluvia-chat-${chat.id}` });
          }
          if (latest) seen.set(chat.id, String(latest.createdAt));
        }
        ready = true;
      } catch { /* Notifications stay quiet when the inbox is offline. */ }
    }
    if ('Notification' in window) void pollMessages();
    const timer = window.setInterval(() => { if (active && 'Notification' in window) void pollMessages(); }, 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, [user?.uid]);
  return <div className="app-page">
    <SiteHeader />
    <main className="app-content"><Outlet /></main>
    <SiteFooter />
  </div>;
}

export function SiteHeader() {
  const { user } = useAuth();
  return <header className="site-nav app-site-nav">
    <Link to="/" target="_blank" rel="noopener noreferrer" className="brand-link" aria-label="PETLUVIA Home (opens in a new tab)">
      <img
        src="/assets/images/PetLuvia__A_Little_Love_cd312681.png"
        alt="PETLUVIA logo"
        className="brand-logo"
        referrerPolicy="no-referrer"
      />
      <span className="brand-wordmark">
        <span className="brand-pet">PET</span>
        <span className="brand-luvia">LUVIA</span>
      </span>
    </Link>
    <nav className="nav-links" aria-label="Main navigation">
      <NavLink to="/" end target="_blank" rel="noopener noreferrer" className="nav-link"><Home size={15} aria-hidden="true" /><span>Home</span></NavLink>
      <NavLink to="/pet/list" target="_blank" rel="noopener noreferrer" className="nav-link"><PawPrint size={15} aria-hidden="true" /><span>Find a Pet</span></NavLink>
      <NavLink to="/pet/add" target="_blank" rel="noopener noreferrer" className="nav-link"><Plus size={15} aria-hidden="true" /><span>Add a Pet</span></NavLink>
      <NavLink to="/map" target="_blank" rel="noopener noreferrer" className="nav-link"><MapPin size={15} aria-hidden="true" /><span>Pet Map</span></NavLink>
      {user && <NavLink to="/messages" target="_blank" rel="noopener noreferrer" className="nav-link nav-messages-link"><MessageCircle size={15} aria-hidden="true" /><span>Messages</span></NavLink>}
    </nav>
    <div className="nav-right-cluster">
      {user && <NavLink to="/settings" target="_blank" rel="noopener noreferrer" className="nav-settings-button" aria-label="Settings" title="Settings"><Settings size={17} aria-hidden="true" /><span>Settings</span></NavLink>}
      <UserWidget />
    </div>
  </header>;
}

export function SiteFooter() {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  return <footer className="footer-3d app-shared-footer">
    <div className="footer-3d-inner relative z-10 mx-auto max-w-7xl px-6 pt-20 pb-12 md:px-12 lg:px-16 lg:pt-24 lg:pb-14">
      <div className="footer-3d-deck grid gap-10 p-7 sm:p-10 lg:grid-cols-12 lg:items-center lg:gap-10 lg:p-12">
        <div className="lg:col-span-5">
          <a href="/#top" target="_blank" rel="noopener noreferrer" className="footer-3d-logo-link inline-flex items-center gap-4 whitespace-nowrap" aria-label="PETLUVIA Home (opens in a new tab)">
            <span className="footer-3d-logo-tile grid h-16 w-16 shrink-0 place-items-center p-1.5">
              <img src="/assets/images/PetLuvia__A_Little_Love_cd312681.png" alt="PETLUVIA logo" className="h-full w-full object-contain mix-blend-multiply" />
            </span>
            <span>
              <span className="font-display block text-2xl font-black uppercase leading-none tracking-[-0.04em] sm:text-3xl"><span className="text-[#2ce0df]">PET</span><span className="text-[#ff335c]">LUVIA</span></span>
              <span className="mt-1.5 block text-xs font-semibold tracking-[0.04em] text-slate-700">A little love changes a life.</span>
            </span>
          </a>
          <p className="mt-6 max-w-sm text-sm leading-[1.7] text-slate-700 sm:text-[15px]">Bringing pet owners, adopters, rescuers, volunteers, and shelters together so every little life gets a chance at a loving home.</p>
        </div>
        <nav aria-label="Explore PETLUVIA" className="flex flex-col gap-3.5 lg:col-span-4 lg:border-l lg:border-white/12 lg:pl-10">
          <span className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#007f80]">Explore</span>
      <a href="/#top" target="_blank" rel="noopener noreferrer" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]"><ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" /><span>Home</span></a>
          <a href="/#why-it-matters" target="_blank" rel="noopener noreferrer" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]"><ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" /><span>Why It Matters</span></a>
          <a href="/#our-solution" target="_blank" rel="noopener noreferrer" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]"><ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" /><span>Our Solution</span></a>
          <Link to="/pet/list" target="_blank" rel="noopener noreferrer" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]"><ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" /><span>Find a Pet</span></Link>
          <Link to="/pet/add" target="_blank" rel="noopener noreferrer" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]"><ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" /><span>Add a Pet</span></Link>
          <Link to="/map" target="_blank" rel="noopener noreferrer" className="footer-3d-nav-link text-sm font-semibold sm:text-[15px]"><ArrowRight className="h-4 w-4 shrink-0 text-[#ff335c]" aria-hidden="true" /><span>Pet Map</span></Link>
        </nav>
        <div className="footer-3d-creator lg:col-span-3">
          <p className="footer-3d-eyebrow">Created by</p>
          <a href="https://www.linkedin.com/in/souvik-basu-roy" target="_blank" rel="noopener noreferrer" className="footer-3d-creator-link" aria-label="Souvik Basu Roy on LinkedIn (opens in a new tab)">
            <span>Souvik Basu Roy</span><ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
          <p className="footer-3d-creator-caption">PETLUVIA creator</p>
        </div>
      </div>
      <div className="footer-3d-bottom-bar flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-5">
        <p className="footer-3d-copyright m-0 text-sm font-semibold">© 2026 PETLUVIA · All rights reserved.</p>
        <button type="button" onClick={scrollToTop} className="footer-3d-top-btn px-5 py-2.5 text-sm whitespace-nowrap"><ArrowUp className="h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden="true" /><span>Back to Top</span></button>
      </div>
    </div>
    <div className="footer-3d-media" aria-hidden="true">
      <video className="footer-3d-video" autoPlay muted loop playsInline preload="metadata" tabIndex={-1}>
        <source src="/assets/videos/Animate_playing_and_going_images_061b8b3d.mp4" type="video/mp4" />
      </video>
    </div>
  </footer>;
}
function UserWidget() {
  const { user, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  if (!user) return <Link className="app-login-link" to="/login" target="_blank" rel="noopener noreferrer">Log in</Link>;
  async function handleConfirmLogout() {
    setLogoutBusy(true);
    try { await logout(); setConfirmLogout(false); }
    finally { setLogoutBusy(false); }
  }
  return <>
    <div className="user-widget">
      <span className="user-avatar">{user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user.name.slice(0, 1).toUpperCase()}</span>
      <span className="user-widget-info"><strong>{user.name}</strong><small>{user.location || user.email}</small></span>
      {user.role === 'admin' && <span className="role-badge"><ShieldCheck size={13} /> Admin</span>}
      <button className="icon-button" title="Log out" aria-label="Log out" onClick={() => setConfirmLogout(true)}><LogOut size={18} /></button>
    </div>
    <ConfirmLogoutModal open={confirmLogout} busy={logoutBusy} userName={user.name} userEmail={user.email} onCancel={() => { if (!logoutBusy) setConfirmLogout(false); }} onConfirm={() => void handleConfirmLogout()} />
  </>;
}

function SettingsPage() {
  const { user, updateAccountProfile, sendPasswordReset, logout } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [location, setLocation] = useState(user?.location ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [notifications, setNotifications] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const preview = useMemo(() => avatarFile ? URL.createObjectURL(avatarFile) : '', [avatarFile]);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    setName(user?.name ?? ''); setLocation(user?.location ?? ''); setAvatarUrl(user?.avatarUrl ?? '');
    setNotifications(localStorage.getItem(`petluvia-message-notifications-${user?.uid}`) === 'true');
  }, [user?.uid, user?.name, user?.location, user?.avatarUrl]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault(); if (!user) return; setBusy(true); setError(''); setMessage('');
    try {
      let nextAvatar = avatarUrl;
      if (avatarFile) {
        const body = new FormData(); body.append('image', avatarFile, avatarFile.name);
        const result = await api<{ avatarUrl: string }>('/users/me/avatar', { method: 'POST', body });
        nextAvatar = result.avatarUrl;
      }
      await updateAccountProfile(name, location, nextAvatar || undefined);
      setAvatarUrl(nextAvatar); setAvatarFile(null); setMessage('Your profile has been saved.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save your profile.'); }
    finally { setBusy(false); }
  }

  async function setMessageNotifications(enabled: boolean) {
    setError(''); setMessage('');
    if (enabled) {
      if (!('Notification' in window)) { setError('This browser does not support desktop notifications.'); return; }
      const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (permission !== 'granted') { setError('Allow browser notifications to receive new message alerts.'); return; }
    }
    setNotifications(enabled);
    localStorage.setItem(`petluvia-message-notifications-${user?.uid}`, String(enabled));
    setMessage(enabled ? 'Message notifications are on for this browser.' : 'Message notifications are off.');
  }

  async function resetPassword() {
    setError(''); setMessage('');
    try { await sendPasswordReset(); setMessage(`Password reset instructions were sent to ${user?.email}.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not send password reset email.'); }
  }

  return <main className="page-wrap settings-page">
    <header className="settings-heading"><span className="settings-heading-icon"><Settings size={21} /></span><div><p className="eyebrow">Your PETLUVIA account</p><h1>Settings</h1><p>Keep your profile and conversations the way you want them.</p></div></header>
    {error && <p className="form-error settings-notice" role="alert">{error}</p>}{message && <p className="settings-success" role="status">{message}</p>}
    <div className="settings-grid">
      <section className="settings-card settings-profile-card"><div className="settings-card-heading"><span><CircleUserRound size={19} /></span><div><h2>Profile</h2><p>Manage the details other PETLUVIA members see.</p></div></div>
        <form className="settings-profile-form" onSubmit={saveProfile}>
          <div className="settings-avatar-row"><div className="settings-avatar">{preview || avatarUrl ? <img src={preview || avatarUrl} alt="Profile preview" /> : <span>{name.trim().charAt(0).toUpperCase() || 'P'}</span>}</div><label className="settings-avatar-upload"><Camera size={16} /> Change photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) { setError('Profile photo must be 5 MB or smaller.'); return; } setAvatarFile(file); setError(''); }} /><small>{user?.providerIds.includes('google.com') ? 'Google photo is used automatically; you can replace it here. · up to 5 MB' : 'JPG, PNG, or WebP · up to 5 MB'}</small></label></div>
          <label>Full name<input value={name} onChange={event => setName(event.target.value)} required minLength={2} disabled={isAdmin} /></label>
          <label>Email address<input value={user?.email ?? ''} readOnly aria-readonly="true" /><small>Email is managed by your sign-in provider.</small></label>
          <label>Location<input value={location} onChange={event => setLocation(event.target.value)} placeholder="City, state" disabled={isAdmin} /></label>
          {isAdmin && <p className="settings-admin-note"><ShieldCheck size={15} /> Admin identity and location are fixed for account security.</p>}
          <button className="primary-button settings-save-button" disabled={busy}><Save size={16} /> {busy ? 'Saving…' : 'Save profile'}</button>
        </form>
      </section>
      <section className="settings-card"><div className="settings-card-heading"><span><Bell size={19} /></span><div><h2>Notifications</h2><p>Get a browser alert when a new private message arrives.</p></div></div><label className="settings-toggle-row"><span><strong>New message alerts</strong><small>Alerts appear while PETLUVIA is open in this browser.</small></span><input type="checkbox" checked={notifications} onChange={event => void setMessageNotifications(event.target.checked)} /></label><p className="settings-footnote">Your browser may ask for notification permission the first time you turn this on.</p></section>
      <section className="settings-card"><div className="settings-card-heading"><span><ShieldCheck size={19} /></span><div><h2>Privacy and safety</h2><p>Your account and conversations stay under your control.</p></div></div><ul className="settings-safety-list"><li><span>01</span><p>Private chats can only be opened by their participants.</p></li><li><span>02</span><p>Your email is not displayed on public pet listings.</p></li><li><span>03</span><p>Share personal contact details only when you feel comfortable.</p></li></ul><Link className="settings-secondary-link" to="/messages"><MessageCircle size={16} /> Review your conversations</Link></section>
      <section className="settings-card"><div className="settings-card-heading"><span><KeyRound size={19} /></span><div><h2>Account access</h2><p>Manage your sign-in and secure your account.</p></div></div>{user?.providerIds.includes('password') ? <div className="settings-account-actions"><div><strong>Password</strong><small>Send a reset link to {user.email}.</small></div><button className="outline-button" onClick={() => void resetPassword()}>Reset password</button></div> : <p className="settings-provider-note">This account uses Google sign-in. Manage its password through your Google Account.</p>}<button className="settings-logout-button" onClick={() => setConfirmLogout(true)}><LogOut size={16} /> Log out of PETLUVIA</button></section>
    </div>
    <ConfirmLogoutModal open={confirmLogout} busy={logoutBusy} userName={user?.name} userEmail={user?.email} onCancel={() => { if (!logoutBusy) setConfirmLogout(false); }} onConfirm={async () => { setLogoutBusy(true); try { await logout(); setConfirmLogout(false); } finally { setLogoutBusy(false); } }} />
  </main>;
}

function AuthPage() {
  const { user, login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const from = '/pet/list';
  if (user) return <Navigate to={from} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (registering) await register(name, email, password, city);
      else await login(email, password);
      navigate(from, { replace: true });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not sign in. Please try again.'); }
    finally { setBusy(false); }
  }
  async function google() {
    setBusy(true); setError('');
    try { await loginWithGoogle(); navigate(from, { replace: true }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Google sign-in failed.'); }
    finally { setBusy(false); }
  }

  return <main className="auth-page">
    <section className="auth-visual" aria-label="PETLUVIA welcome">
      <video
          className="auth-visual-video"
          src="/assets/videos/auth.mp4"
          autoPlay muted loop playsInline preload="auto" aria-hidden="true"
        />
      <div className="auth-visual-overlay" aria-hidden="true" />
    </section>
    <section className="auth-panel">
      <div className="auth-card">
        <Link to="/" className="auth-form-logo-link" aria-label="PETLUVIA home">
          <img className="auth-form-logo" src="/assets/images/PetLuvia__A_Little_Love_cd312681.png" alt="PETLUVIA logo" />
        </Link>
        <Link to="/" className="auth-back"><ArrowLeft size={18} /> Back to home</Link>
        <div className="auth-heading">
          <p className="eyebrow">A new friend is waiting</p>
          <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
          <p className="auth-intro">{registering ? 'Join PETLUVIA and help a pet find a loving home.' : 'Sign in to meet your next best friend.'}</p>
        </div>
        <form onSubmit={submit} className="form-stack">
          {registering && <><label>Full name<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} required minLength={2} /></label><label>City or location<input autoComplete="address-level2" value={city} onChange={e => setCity(e.target.value)} required /></label></>}
          <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@gmail.com" /></label>
          <label>Password<input type="password" autoComplete={registering ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} required minLength={6} pattern={registering ? '(?=.*\\d)(?=.*[^A-Za-z0-9]).{6,}' : undefined} title={registering ? 'Use at least 6 characters, including a number and a special symbol.' : 'Enter your password.'} />{registering && <small className="auth-password-hint">At least 6 characters, with a number and a special symbol.</small>}</label>
          {error && <p role="alert" className="form-error">{error}</p>}
          <button className="primary-button wide-button auth-submit" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Log in'}</button>
        </form>
        <div className="auth-divider"><span />or continue with<span /></div>
        <button className="outline-button wide-button auth-google" onClick={() => void google()} disabled={busy}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
            <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
            <path fill="#4A90E2" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z" />
            <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9A19.5 19.5 0 0 0 24 4 20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z" />
          </svg>
          <span>Continue with Google</span>
        </button>
        <p className="auth-switch">{registering ? 'Already have an account?' : 'New to PETLUVIA?'} <button onClick={() => { setRegistering(!registering); setError(''); }}>{registering ? 'Log in' : 'Create an account'}</button></p>
      </div>
      <small className="auth-page-footer">© 2026 PETLUVIA · All rights reserved.</small>
    </section>
  </main>;
}
type MapPoint = { lat: number; lng: number };
type LocatedPet = { pet: Pet; point: MapPoint };

const CITY_POINTS: Record<string, MapPoint> = {
  kolkata: { lat: 22.5726, lng: 88.3639 },
  howrah: { lat: 22.5958, lng: 88.2636 },
  saltlake: { lat: 22.5867, lng: 88.4171 },
  newtown: { lat: 22.58, lng: 88.47 },
  hooghly: { lat: 22.9, lng: 88.4 },
  asansol: { lat: 23.6739, lng: 86.9524 },
  siliguri: { lat: 26.7271, lng: 88.3953 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  delhi: { lat: 28.6139, lng: 77.209 },
  newdelhi: { lat: 28.6139, lng: 77.209 },
  noida: { lat: 28.5355, lng: 77.391 },
  gurgaon: { lat: 28.4595, lng: 77.0266 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  pune: { lat: 18.5204, lng: 73.8567 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  bhopal: { lat: 23.2599, lng: 77.4126 },
  patna: { lat: 25.5941, lng: 85.1376 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  guwahati: { lat: 26.1445, lng: 91.7362 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  indore: { lat: 22.7196, lng: 75.8577 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  surat: { lat: 21.1702, lng: 72.8311 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  burdwan: { lat: 23.2324, lng: 87.8615 },
  bardhaman: { lat: 23.2324, lng: 87.8615 },
  atlanta: { lat: 33.749, lng: -84.388 },
  dallas: { lat: 32.7767, lng: -96.797 },
  lasvegas: { lat: 36.1699, lng: -115.1398 },
  minneapolis: { lat: 44.9778, lng: -93.265 },
  nashville: { lat: 36.1627, lng: -86.7816 },
  philadelphia: { lat: 39.9526, lng: -75.1652 },
  phoenix: { lat: 33.4484, lng: -112.074 },
  raleigh: { lat: 35.7796, lng: -78.6382 },
  sacramento: { lat: 38.5816, lng: -121.4944 },
  sandiego: { lat: 32.7157, lng: -117.1611 },
  seattle: { lat: 47.6062, lng: -122.3321 },
  portland: { lat: 45.5152, lng: -122.6784 },
  sanfrancisco: { lat: 37.7749, lng: -122.4194 },
  losangeles: { lat: 34.0522, lng: -118.2437 },
  denver: { lat: 39.7392, lng: -104.9903 },
  austin: { lat: 30.2672, lng: -97.7431 },
  newyork: { lat: 40.7128, lng: -74.006 },
  chicago: { lat: 41.8781, lng: -87.6298 },
  boston: { lat: 42.3601, lng: -71.0589 },
  london: { lat: 51.5072, lng: -0.1276 },
  toronto: { lat: 43.6532, lng: -79.3832 },
  sydney: { lat: -33.8688, lng: 151.2093 },
  dhaka: { lat: 23.8103, lng: 90.4125 },
  cairo: { lat: 30.0444, lng: 31.2357 },
  brera: { lat: 45.4719, lng: 9.1881 },
  milan: { lat: 45.4642, lng: 9.1900 },
  hamburg: { lat: 53.5511, lng: 9.9937 },
  munich: { lat: 48.1351, lng: 11.5820 },
  moscow: { lat: 55.7558, lng: 37.6173 },
  athens: { lat: 37.9838, lng: 23.7275 },
  medinipur: { lat: 22.4252, lng: 87.3199 },
  darjeeling: { lat: 27.0410, lng: 88.2663 },
};

function cityKey(value: string): string {
  return value.normalize('NFKD').toLowerCase().replace(/[^a-z]/g, '');
}

function getPetMapPoint(pet: Pet): MapPoint | undefined {
  const cityName = pet.city?.trim() || pet.location?.split(',')[0]?.trim() || '';
  return CITY_POINTS[cityKey(cityName)];
}

function distanceKm(a: MapPoint, b: MapPoint): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);
  const value = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function escapeMapHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
}

function petGroupIcon(items: LocatedPet[], active: boolean) {
  const count = items.length;
  const cover = items[0]?.pet;
  const coverHtml = cover ? `<img class="pet-map-pin-photo" src="${escapeMapHtml(cover.imageUrl)}" alt="${escapeMapHtml(cover.name)}" />` : '';
  const extraHtml = count > 1 && items[1] ? `<img class="pet-map-pin-extra" src="${escapeMapHtml(items[1].pet.imageUrl)}" alt="" />` : '';
  return divIcon({
    className: 'pet-map-marker-wrap',
    html: `<span class="pet-map-photo-pin${active ? ' is-active' : ''}"><span class="pet-map-pin-frame">${coverHtml}</span>${extraHtml}${count > 1 ? `<b class="pet-map-photo-count">${count}</b>` : ''}<i class="pet-map-pin-tip"></i></span>`,
    iconSize: [64, 74],
    iconAnchor: [32, 70],
    popupAnchor: [0, -64],
  });
}

function MapCamera({ center, zoom }: { center: MapPoint; zoom: number }) {
  const map = useMap();
  useEffect(() => { map.flyTo([center.lat, center.lng], zoom, { duration: 0.8 }); }, [map, center, zoom]);
  return null;
}

function PetMapPage() {
  const navigate = useNavigate();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(true);
  const [nearby, setNearby] = useState<MapPoint | null>(null);
  const [radius, setRadius] = useState(100);
  const [mapCenter, setMapCenter] = useState<MapPoint>({ lat: 25, lng: 12 });
  const [mapZoom, setMapZoom] = useState(2);
  const [locationMessage, setLocationMessage] = useState('');
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    let active = true;
    const refreshPets = () => {
      api<Pet[]>('/pets', {}, false).then(data => { if (active) { setPets(data ?? []); setError(''); } })
        .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Pet listings could not be loaded.'); })
        .finally(() => { if (active) setLoading(false); });
    };
    refreshPets();
    const timer = window.setInterval(refreshPets, 30000);
    const onFocus = () => refreshPets();
    window.addEventListener('focus', onFocus);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', onFocus); };
  }, []);

  const located = useMemo<LocatedPet[]>(() => pets.flatMap(pet => {
    const point = getPetMapPoint(pet);
    return point ? [{ pet, point }] : [];
  }), [pets]);
  const visiblePets = useMemo(() => pets.filter(pet => {
    const status = pet.adoptionStatus || 'available';
    const place = [pet.city, pet.state, pet.country, pet.location].filter(Boolean).join(' ').toLowerCase();
    if (availableOnly && status !== 'available') return false;
    if (search.trim() && !`${pet.name} ${pet.breed} ${place} ${petAnimalLabel(pet.animalType)}`.toLowerCase().includes(search.trim().toLowerCase())) return false;
    const point = getPetMapPoint(pet);
    if (nearby && (!point || distanceKm(nearby, point) > radius)) return false;
    return true;
  }), [pets, availableOnly, search, nearby, radius]);
  const visibleLocated = useMemo(() => {
    const ids = new Set(visiblePets.map(pet => pet.id));
    return located.filter(item => ids.has(item.pet.id));
  }, [located, visiblePets]);
  const markerGroups = useMemo(() => {
    const groups = new Map<string, LocatedPet[]>();
    for (const item of visibleLocated) {
      const key = `${item.point.lat},${item.point.lng}`;
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [...groups.entries()].map(([key, items]) => ({ key, items, point: items[0].point }));
  }, [visibleLocated]);
  const focused = located.find(item => item.pet.id === selectedId);

  function findNearby() {
    setLocationMessage('');
    if (!navigator.geolocation) { setLocationMessage('This browser does not provide location access. Search by city instead.'); return; }
    navigator.geolocation.getCurrentPosition(position => {
      const point = { lat: position.coords.latitude, lng: position.coords.longitude };
      setNearby(point);
      setMapCenter(point);
      setMapZoom(9);
      setLocationMessage('Showing approximate distance from your device to each listed city. Your location stays in this browser.');
    }, () => setLocationMessage('Location access was not available. Search by city to explore nearby listings.'), { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }

  function clearNearby() {
    setNearby(null);
    setLocationMessage('');
    setMapCenter({ lat: 25, lng: 12 });
    setMapZoom(2);
  }

  function focusPet(item: LocatedPet) {
    setSelectedId(item.pet.id);
    setMapCenter(item.point);
    setMapZoom(11);
  }

  const unavailableCount = visiblePets.length - visibleLocated.length;
  return <div className="page-wrap pet-map-page">
    <section className="page-hero-card page-hero-map">
      <div className="pet-map-intro-copy">
        <p className="eyebrow"><MapPin size={14} aria-hidden="true" /> A little love, closer to home</p>
        <h1>Find a friend <span>near you.</span></h1>
        <p>Explore adoptable pets by location. Every pin is placed around a listing’s city, keeping personal addresses private.</p>
      </div>
    </section>

    <section className="pet-map-shell" aria-label="Map of pet listings">
      <div className="pet-map-shell-inner">
        <div className="pet-map-toolbar">
          <label className="pet-map-search"><Search size={18} aria-hidden="true" /><input aria-label="Search pets or locations" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search a pet, breed, city, or state…" /></label>
          <div className="pet-map-toolbar-actions">
            <label className="pet-map-availability"><input type="checkbox" checked={availableOnly} onChange={event => setAvailableOnly(event.target.checked)} /><span>Available only</span></label>
            <button type="button" className={`pet-map-near-button${nearby ? ' is-active' : ''}`} onClick={findNearby}><LocateFixed size={17} /><span>{nearby ? 'Update location' : 'Near me'}</span></button>
          </div>
        </div>
        {nearby && <div className="pet-map-radius-row"><span>Show within</span><select value={radius} onChange={event => setRadius(Number(event.target.value))} aria-label="Nearby search radius">{[10, 25, 50, 100, 250, 500].map(value => <option key={value} value={value}>{value} km</option>)}</select><button type="button" onClick={clearNearby}>Clear location</button></div>}
        {locationMessage && <p className="pet-map-location-note" role="status">{locationMessage}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="pet-map-main">
          <div className="pet-map-canvas">
            <MapContainer center={[mapCenter.lat, mapCenter.lng]} zoom={mapZoom} minZoom={2} maxZoom={17} scrollWheelZoom={false} worldCopyJump className="pet-map-leaflet" aria-label="Interactive world map showing pet listing cities">
              <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <MapCamera center={mapCenter} zoom={mapZoom} />
              {nearby && <Circle center={[nearby.lat, nearby.lng]} radius={radius * 1000} pathOptions={{ color: '#00a6a5', weight: 2, fillColor: '#42d6cb', fillOpacity: 0.08, dashArray: '7 8' }} />}
              {markerGroups.map(group => <Marker key={group.key} position={[group.point.lat, group.point.lng]} icon={petGroupIcon(group.items, group.items.some(item => item.pet.id === selectedId))}>
                <Popup className="pet-map-popup"><div className="pet-map-popup-list">{group.items.map(({ pet }) => <Link to={`/pet/${pet.id}`} className="pet-map-popup-pet" key={pet.id}>
                  <span className="pet-map-popup-thumb"><img src={pet.imageUrl} alt={pet.name} loading="lazy" /></span><span><strong>{pet.name}</strong><small className="pet-map-popup-type">{petAnimalLabel(pet.animalType)}{pet.breed ? ` · ${pet.breed}` : ''}</small><small><MapPin size={11} aria-hidden="true" /> {[pet.city, pet.state].filter(Boolean).join(', ') || pet.location}</small></span><span className="pet-map-popup-arrow"><ArrowRight size={15} /></span>
                </Link>)}</div></Popup>
              </Marker>)}
            </MapContainer>
            <div className="pet-map-overlay-label"><span className="pet-map-live-dot" />{visibleLocated.length} city {visibleLocated.length === 1 ? 'listing' : 'listings'} mapped</div>
            <button type="button" className="pet-map-reset" onClick={() => { setMapCenter({ lat: 25, lng: 12 }); setMapZoom(2); }} aria-label="Show the whole world map"><Globe2 size={16} /><span>World view</span></button>
          </div>
          <aside className="pet-map-results" aria-label="Pet listings">
            <div className="pet-map-results-head"><div><span className="eyebrow">Good things live nearby</span><h2>{nearby ? 'Around you' : search ? 'Matching friends' : 'Explore pets'}</h2></div><span className="pet-map-results-count">{visiblePets.length}</span></div>
            {loading ? <div className="pet-map-loading"><span />Finding lovely companions…</div> : visiblePets.length ? <div className="pet-map-pet-list">{visiblePets.map(pet => {
              const point = getPetMapPoint(pet);
              const distance = nearby && point ? distanceKm(nearby, point) : null;
              const isSelected = pet.id === selectedId;
              return <button type="button" className={`pet-map-pet${isSelected ? ' is-selected' : ''}`} key={pet.id} onClick={() => { const item = located.find(candidate => candidate.pet.id === pet.id); if (item) focusPet(item); else navigate(`/pet/${pet.id}`); }}>
                <span className="pet-map-pet-thumb"><img src={pet.imageUrl} alt={pet.name} loading="lazy" /></span>
                <span className="pet-map-pet-copy"><strong>{pet.name}</strong><small className="pet-map-pet-meta">{petAnimalLabel(pet.animalType)}{pet.breed ? ` · ${pet.breed}` : ''}</small><small className="pet-map-pet-place"><MapPin size={12} aria-hidden="true" /> {[pet.city, pet.state].filter(Boolean).join(', ') || pet.location || 'Location not provided'}</small></span>
                {distance !== null ? <span className="pet-map-distance">{distance < 1 ? '<1' : Math.round(distance)} km</span> : <span className="pet-map-row-arrow"><ArrowRight size={15} /></span>}
              </button>;
            })}</div> : <div className="pet-map-empty"><span><PawPrint size={29} /></span><h3>No pets found here yet</h3><p>Try another city, widen your search radius, or check back as new pets join.</p><Link to="/pet/list">Browse every listing <ArrowRight size={15} /></Link></div>}
            {unavailableCount > 0 && <p className="pet-map-unmapped-note">{unavailableCount} {unavailableCount === 1 ? 'listing is' : 'listings are'} shown here without a pin because {unavailableCount === 1 ? 'its city is' : 'their cities are'} not in the current map coverage.</p>}
            <Link to="/pet/list" className="pet-map-all-link"><span>See all pet listings</span> <ArrowRight size={16} /></Link>
          </aside>
        </div>
        <div className="pet-map-footnote"><ShieldCheck size={16} /><span>For privacy, map pins and distance are approximate city-level estimates. Exact home or shelter addresses are never displayed here.</span></div>
      </div>
    </section>
  </div>;
}

function PetListPage() {
  const { user } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const [animal, setAnimal] = useState('all');
  const [gender, setGender] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function refresh() {
    try { setPets(await api<Pet[]>('/pets', {}, false) ?? []); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load pets.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);
  const filtered = useMemo(() => [...pets].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)).filter(p => (animal === 'all' || p.animalType === animal) && (gender === 'all' || p.gender === gender)), [pets, animal, gender]);
  async function messageOwner(pet: Pet) {
    if (!user) { navigate('/login', { state: { from: { pathname: `/pet/${pet.id}` } } }); return; }
    try { const conversation = await api<{ id: string }>('/conversations', { method: 'POST', body: JSON.stringify({ petId: pet.id }) }); navigate(`/messages/${encodeURIComponent(conversation.id)}`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not open a conversation.'); }
  }

  return <div className="page-wrap">
    <div className="page-hero-card page-hero-pets"><div><p className="eyebrow"><Sparkles size={13} aria-hidden="true" /> Find your forever friend</p><h1>Meet the pets</h1><p>Every listing is a chance to make a life brighter.</p></div><Link className="primary-button" to="/pet/add"><Plus size={18} /> Add a pet</Link></div>
    <section className="filter-panel" aria-label="Pet filters"><label>Animal type<select value={animal} onChange={e => setAnimal(e.target.value)}><option value="all">All pets</option>{PET_ANIMAL_TYPES.map(type => <option key={type} value={type}>{type === 'fish' ? 'Fish' : `${petAnimalLabel(type)}s`}</option>)}</select></label><label>Gender<select value={gender} onChange={e => setGender(e.target.value)}><option value="all">Any</option><option value="female">Female</option><option value="male">Male</option></select></label><p className="filter-count-pill"><PawPrint size={15} aria-hidden="true" /> {filtered.length} {filtered.length === 1 ? 'pet' : 'pets'} found</p></section>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <PageLoading /> : filtered.length ? <div className="pet-grid">{filtered.map(pet => <PetCard key={pet.id} pet={pet} onView={() => navigate(`/pet/${pet.id}`)} onMessage={pet.ownerId !== user?.uid ? () => void messageOwner(pet) : undefined} isOwnPet={!!user && pet.ownerId === user.uid} />)}</div> : <div className="empty-state"><PawPrint size={38} /><h2>No pets match these filters</h2><p>Try another animal type or gender.</p></div>}
  </div>;
}

function PetCard({ pet, onView, onMessage, isOwnPet }: { pet: Pet; onView: () => void; onMessage?: () => void; isOwnPet: boolean }) {
  return <article className="pet-card">
    <div className="pet-card-inner">
      <button className="pet-card-image" onClick={onView} aria-label={`View ${pet.name}`}>
        <img src={pet.imageUrl} alt={pet.name} loading="lazy" />
        <span className="pet-card-type">{petAnimalLabel(pet.animalType)}</span>
        <span className="pet-card-image-hint">Meet {pet.name}</span>
      </button>
      <div className="pet-card-body">
        <div className="pet-card-title">
          <h2>{pet.name}</h2>
          <span className={`pet-card-gender pet-card-gender-${pet.gender.toLowerCase()}`}>{pet.gender}</span>
        </div>
        <p className="pet-card-breed">{pet.breed}</p>
        <div className="pet-card-summary"><span className={`availability-pill status-${pet.adoptionStatus ?? 'available'}`}>{pet.adoptionStatus ?? 'Available'}</span>{pet.size && <span>{pet.size}</span>}{pet.colour && <span>{pet.colour}</span>}</div>
        {!!pet.personalityTraits?.length && <p className="pet-card-traits">{pet.personalityTraits.slice(0, 3).join(' · ')}</p>}
        {pet.ownerName && <p className="pet-card-owner">Listed by <strong>{pet.ownerName}</strong></p>}
        <dl>
          <div><dt>Age</dt><dd>{ageLabel(pet.age)}</dd></div>
          <div><dt>Location</dt><dd>{[pet.city, pet.state].filter(Boolean).join(', ') || pet.location}</dd></div>
        </dl>
        <div className="pet-card-actions">
          <button className="outline-button" onClick={onView}>View details</button>
          <button className="pet-message-button" onClick={onMessage} disabled={!onMessage} aria-label={`Message to adopt ${pet.name}`} title={isOwnPet ? 'This is your pet listing' : !pet.ownerId ? 'Owner messaging is unavailable for this listing' : `Message the owner about adopting ${pet.name}`}>
            <Heart size={17} fill="currentColor" aria-hidden="true" />
            <span>{isOwnPet ? `Your listing · ${pet.name}` : `Message to adopt ${pet.name}`}</span>
            <MessageCircle size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  </article>;
}

function PetDetailPage() {
  const { id = '' } = useParams(); const { user } = useAuth(); const navigate = useNavigate(); const [pet, setPet] = useState<Pet | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [language, setLanguage] = useState('en'); const [description, setDescription] = useState(''); const [translating, setTranslating] = useState(false); const [editing, setEditing] = useState(false); const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false); const [deleteBusy, setDeleteBusy] = useState(false); const [editName, setEditName] = useState(''); const [editDescription, setEditDescription] = useState('');
  const [editExistingImages, setEditExistingImages] = useState<string[]>([]);
  const [editNewFiles, setEditNewFiles] = useState<File[]>([]);
  const [editError, setEditError] = useState('');
  const editNewPreviews = useMemo(() => editNewFiles.map(file => URL.createObjectURL(file)), [editNewFiles]);
  useEffect(() => () => editNewPreviews.forEach(url => URL.revokeObjectURL(url)), [editNewPreviews]);
  const [busy, setBusy] = useState(false); const [activePhoto, setActivePhoto] = useState(0);
  const canManage = !!user && !!pet && (user.role === 'admin' || user.uid === pet.ownerId);
  async function load() { try { const found = await api<Pet>(`/pets/${id}`, {}, false); setPet(found); setDescription(found.description); setEditName(found.name); setEditDescription(found.description); setEditExistingImages(found.images?.length ? found.images : [found.imageUrl]); setEditNewFiles([]); setEditError(''); setError(''); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Pet not found.'); } finally { setLoading(false); } }
  function openEditModal() {
    if (!pet) return;
    setEditName(pet.name);
    setEditDescription(pet.description);
    setEditExistingImages(pet.images?.length ? pet.images : [pet.imageUrl]);
    setEditNewFiles([]);
    setEditError('');
    setEditing(true);
  }
  function selectEditFiles(selected: FileList | null) {
    if (!selected?.length) return;
    const added = Array.from(selected);
    if (editExistingImages.length + editNewFiles.length + added.length > 8) {
      setEditError('You can have up to 8 pet photos.');
      return;
    }
    if (added.some(file => !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024)) {
      setEditError('Choose image files up to 5 MB each.');
      return;
    }
    setEditNewFiles(curr => [...curr, ...added]);
    setEditError('');
  }
  useEffect(() => { void load(); }, [id]);
  async function messageOwner() {
    if (!user) { navigate('/login', { state: { from: { pathname: `/pet/${id}` } } }); return; }
    try { const conversation = await api<{ id: string }>('/conversations', { method: 'POST', body: JSON.stringify({ petId: id }) }); navigate(`/messages/${encodeURIComponent(conversation.id)}`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not open a conversation.'); }
  }
  async function translate(target: string) { setLanguage(target); if (target === 'en' || !pet) { setDescription(pet?.description ?? ''); return; } setTranslating(true); try { const result = await api<{ translated: string }>('/ai/translate', { method: 'POST', body: JSON.stringify({ text: pet.description, sourceLanguage: 'en', targetLanguage: target }) }, false); setDescription(result.translated); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Translation failed.'); setDescription(pet.description); setLanguage('en'); } finally { setTranslating(false); } }
  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    if (!pet) return;
    const totalImages = editExistingImages.length + editNewFiles.length;
    if (totalImages < 1) { setEditError('Keep at least one pet photo.'); return; }
    if (totalImages > 8) { setEditError('You can have up to 8 pet photos.'); return; }
    setBusy(true); setEditError('');
    try {
      const originalImages = pet.images?.length ? pet.images : [pet.imageUrl];
      const imagesChanged = editNewFiles.length > 0
        || editExistingImages.length !== originalImages.length
        || editExistingImages.some((url, index) => url !== originalImages[index]);
      let updated: Pet;
      if (imagesChanged) {
        const body = new FormData();
        body.append('name', editName.trim());
        body.append('description', editDescription.trim());
        body.append('existingImages', JSON.stringify(editExistingImages));
        editNewFiles.forEach(file => body.append('images', file, file.name));
        updated = await api<Pet>(`/pets/${pet.id}`, { method: 'PUT', body });
      } else {
        updated = await api<Pet>(`/pets/${pet.id}`, { method: 'PUT', body: JSON.stringify({ name: editName.trim(), description: editDescription.trim() }) });
      }
      setPet(updated); setDescription(updated.description); setActivePhoto(0); setEditNewFiles([]); setEditing(false);
    } catch (cause) { setEditError(cause instanceof Error ? cause.message : 'Could not update listing.'); }
    finally { setBusy(false); }
  }
  function remove() { setDeleteConfirmOpen(true); }
  async function confirmRemove() { if (!pet || deleteBusy) return; setDeleteBusy(true); setError(''); try { await api(`/pets/${pet.id}`, { method: 'DELETE' }); navigate('/pet/list'); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not delete listing.'); setDeleteConfirmOpen(false); } finally { setDeleteBusy(false); } }
  useEffect(() => {
    if (!deleteConfirmOpen) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !deleteBusy) setDeleteConfirmOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteConfirmOpen, deleteBusy]);
  if (loading) return <PageLoading />;
  if (!pet) return <div className="page-wrap"><Link className="back-link" to="/pet/list"><ArrowLeft size={17} /> Back to pets</Link><div className="empty-state"><h1>Pet not found</h1><p>{error}</p></div></div>;
  const photos = pet.images?.length ? pet.images : [pet.imageUrl];
  return <div className="page-wrap"><Link className="back-link" to="/pet/list"><ArrowLeft size={17} /> Back to pets</Link>{error && <p role="alert" className="form-error">{error}</p>}<article className="pet-detail"><div className="pet-detail-gallery"><div className="pet-detail-image"><img src={photos[Math.min(activePhoto, photos.length - 1)]} alt={`${pet.name} photo ${activePhoto + 1}`} /></div>{photos.length > 1 && <div className="pet-photo-thumbs">{photos.map((photo, index) => <button type="button" className={index === activePhoto ? 'active' : ''} key={photo} onClick={() => setActivePhoto(index)} aria-label={`Show photo ${index + 1}`}><img src={photo} alt="" /></button>)}</div>}</div><div className="pet-detail-info"><p className="eyebrow">Meet your new best friend</p><h1>{pet.name}</h1>{pet.ownerName && <p className="pet-owner-line">Listed by <strong>{pet.ownerName}</strong></p>}<div className="detail-facts"><span>{petAnimalLabel(pet.animalType)}</span><span>{pet.breed}</span><span>{pet.gender}</span><span>{ageLabel(pet.age)}</span><span>{pet.adoptionStatus ?? 'Available'}</span></div><PetInformation pet={pet} /><section className="description-box"><div className="description-heading"><h2>About {pet.name}</h2><label className="language-select">Language<select value={language} onChange={e => void translate(e.target.value)} disabled={translating}><option value="en">English</option><option value="hi">Hindi</option><option value="bn">Bengali</option><option value="ur">Urdu</option></select></label></div><p dir={language === 'ur' ? 'rtl' : 'auto'}>{translating ? 'Translating with the PETLUVIA AI agent…' : description}</p></section>{(!user || user.uid !== pet.ownerId) && <button className="primary-button wide-button owner-message-cta" onClick={() => void messageOwner()} disabled={!pet.ownerId}><Heart size={17} fill="currentColor" /> Message to adopt {pet.name}</button>}{canManage && <div className="manage-actions"><button className="outline-button" onClick={openEditModal}>Edit listing</button><button className="danger-button" onClick={remove}><Trash2 size={16} /> Delete listing</button></div>}</div></article>{editing && <div className="modal-backdrop"><section className="modal-card" role="dialog" aria-modal="true"><button className="modal-close" onClick={() => setEditing(false)} aria-label="Close"><X /></button><h2>Edit {pet.name}</h2><form className="form-stack" onSubmit={saveEdit}><label>Name<input value={editName} onChange={e => setEditName(e.target.value)} required minLength={2} /></label><label>Description<textarea rows={5} value={editDescription} onChange={e => setEditDescription(e.target.value)} /></label><div><span className="field-label" style={{ display: 'block', marginBottom: 8 }}>Pet photos ({editExistingImages.length + editNewFiles.length}/8)</span>{(editExistingImages.length > 0 || editNewFiles.length > 0) && <div className="pet-photo-grid" style={{ marginBottom: 12 }}>{editExistingImages.map((url, index) => <div className="pet-photo-preview" key={`existing-${url}`}><img src={url} alt={`Current pet photo ${index + 1}`} /><button type="button" className="photo-remove" onClick={() => { setEditExistingImages(curr => curr.filter((_, i) => i !== index)); setEditError(''); }} aria-label={`Remove photo ${index + 1}`}><X size={15} /></button><span>{index === 0 ? '★ Cover photo' : `Photo ${index + 1}`}</span></div>)}{editNewFiles.map((file, index) => <div className="pet-photo-preview" key={`new-${file.name}-${index}`}><img src={editNewPreviews[index]} alt={`New pet photo ${index + 1}`} /><button type="button" className="photo-remove" onClick={() => { setEditNewFiles(curr => curr.filter((_, i) => i !== index)); setEditError(''); }} aria-label={`Remove new photo ${index + 1}`}><X size={15} /></button><span>{editExistingImages.length === 0 && index === 0 ? '★ Cover photo' : 'New photo'}</span></div>)}</div>}<label className="upload-box"><span className="upload-box-icon"><Upload size={22} aria-hidden="true" /></span><strong className="field-label">Add more pet photos</strong><small>Up to 8 photos total · JPG, PNG, WebP · max 5 MB each</small><input type="file" accept="image/*" multiple onChange={e => { selectEditFiles(e.target.files); e.target.value = ''; }} /></label></div>{editError && <p className="form-error" role="alert">{editError}</p>}<button className="primary-button wide-button" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></form></section></div>}{deleteConfirmOpen && <div className="delete-confirm-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !deleteBusy) setDeleteConfirmOpen(false); }}><section className="delete-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-confirm-title" aria-describedby="delete-confirm-copy"><button type="button" className="delete-confirm-close" onClick={() => setDeleteConfirmOpen(false)} disabled={deleteBusy} aria-label="Close confirmation"><X size={19} /></button><span className="delete-confirm-icon"><Trash2 size={23} /></span><p className="eyebrow">Listing management</p><h2 id="delete-confirm-title">Delete {pet.name}’s listing?</h2><p id="delete-confirm-copy">This will remove the listing from PETLUVIA. You can’t undo this action.</p><div className="delete-confirm-pet"><img src={pet.imageUrl} alt="" /><span><strong>{pet.name}</strong><small>{petAnimalLabel(pet.animalType)} · {pet.location}</small></span></div><div className="delete-confirm-actions"><button type="button" className="outline-button" onClick={() => setDeleteConfirmOpen(false)} disabled={deleteBusy}>Keep listing</button><button type="button" className="delete-confirm-submit" onClick={() => void confirmRemove()} disabled={deleteBusy}><Trash2 size={16} />{deleteBusy ? 'Deleting…' : 'Delete listing'}</button></div></section></div>}</div>;
}

function PetInformation({ pet }: { pet: Pet }) {
  const location = [pet.area, pet.city, pet.state, pet.pinCode, pet.country].filter(Boolean).join(', ') || pet.location;
  const fee = pet.adoptionFeeType === 'free' ? 'Free' : pet.adoptionFeeType === 'fee' ? `Adoption fee${pet.adoptionFeeAmount !== undefined ? ` · ₹${pet.adoptionFeeAmount}` : ''}` : pet.adoptionFeeType === 'contact' ? 'Contact for details' : '';
  return <div className="pet-information-grid">
    <section><h2>Pet details</h2><dl><InfoRow label="Size" value={pet.size} /><InfoRow label="Colour" value={pet.colour} /><InfoRow label="Weight" value={pet.weightKg !== undefined ? `${pet.weightKg} kg` : undefined} /><InfoRow label="Location" value={location} /><InfoRow label="Adoption location" value={pet.adoptionLocation} /></dl></section>
    <section><h2>Health</h2><dl><InfoRow label="Vaccination" value={pet.vaccination?.replaceAll('-', ' ')} /><InfoRow label="Deworming" value={pet.deworming} /><InfoRow label="Neutered / spayed" value={pet.neuteredSpayed?.replaceAll('-', ' ')} /><InfoRow label="Medical condition" value={pet.medicalCondition?.replaceAll('-', ' ')} /><InfoRow label="Disability" value={pet.hasDisability === undefined ? undefined : pet.hasDisability ? 'Yes' : 'No'} /></dl>{pet.medicalDetails && <p className="pet-extra-note">{pet.medicalDetails}</p>}</section>
    <section><h2>Personality</h2><PetTagList values={pet.personalityTraits} empty="Not specified" /></section>
    <section><h2>Adoption fit</h2><dl><InfoRow label="Status" value={pet.adoptionStatus} /><InfoRow label="Available from" value={pet.adoptionDate} /><InfoRow label="Home" value={pet.indoorOutdoor} /><InfoRow label="Fee" value={fee} /></dl><InfoRow label="Good with" value={pet.goodWith?.join(', ')} /><InfoRow label="Suitable for" value={pet.suitableFor?.join(', ')} />{pet.adoptionRequirements && <p className="pet-extra-note">Requirements: {pet.adoptionRequirements}</p>}</section>
  </div>;
}

function InfoRow({ label, value }: { label: string; value?: string }) { return value ? <div className="pet-info-row"><dt>{label}</dt><dd>{value}</dd></div> : null; }
function PetTagList({ values, empty }: { values?: string[]; empty: string }) { return <div className="pet-detail-tags">{values?.length ? values.map(value => <span key={value}>{value}</span>) : <small>{empty}</small>}</div>; }

interface NewPet { name: string; animalType: PetAnimal | ''; breed: string; gender: 'male' | 'female' | 'unknown' | ''; ageYears: string; ageMonths: string; size: string; colour: string; weightKg: string; country: string; state: string; city: string; area: string; pinCode: string; adoptionLocation: string; vaccination: string; deworming: string; neuteredSpayed: string; medicalCondition: string; hasDisability: boolean; medicalDetails: string; personalityTraits: string[]; adoptionStatus: string; adoptionDate: string; goodWith: string[]; suitableFor: string[]; indoorOutdoor: string; adoptionFeeType: string; adoptionFeeAmount: string; adoptionRequirements: string; description: string; }
const emptyPet: NewPet = { name: '', animalType: '', breed: '', gender: '', ageYears: '', ageMonths: '', size: '', colour: '', weightKg: '', country: 'India', state: '', city: '', area: '', pinCode: '', adoptionLocation: '', vaccination: 'unknown', deworming: 'unknown', neuteredSpayed: 'unknown', medicalCondition: 'unknown', hasDisability: false, medicalDetails: '', personalityTraits: [], adoptionStatus: '', adoptionDate: '', goodWith: [], suitableFor: [], indoorOutdoor: '', adoptionFeeType: '', adoptionFeeAmount: '', adoptionRequirements: '', description: '' };

function AddPetPage() {
  const [countries, setCountries] = useState<ICountry[]>([]); const [states, setStates] = useState<IState[]>([]); const [cities, setCities] = useState<ICity[]>([]); const [countryCode, setCountryCode] = useState(''); const [stateCode, setStateCode] = useState(''); const [countryLoading, setCountryLoading] = useState(true); const [statesLoading, setStatesLoading] = useState(false); const [citiesLoading, setCitiesLoading] = useState(false); const [locationDataError, setLocationDataError] = useState('');
  const navigate = useNavigate(); const { user } = useAuth(); const [form, setForm] = useState<NewPet>(emptyPet); const [files, setFiles] = useState<File[]>([]); const previews = useMemo(() => files.map(file => URL.createObjectURL(file)), [files]); const [busy, setBusy] = useState(false); const [aiBusy, setAiBusy] = useState(''); const [error, setError] = useState(''); const [aiMessage, setAiMessage] = useState(''); const [aiStatus, setAiStatus] = useState('Checking hosted CrewAI agents…');
  useEffect(() => () => previews.forEach(url => URL.revokeObjectURL(url)), [previews]);
  useEffect(() => {
    let active = true;
    getCountries().then(items => {
      if (!active) return;
      setCountries(items.sort((a, b) => a.name.localeCompare(b.name)));
      const india = items.find(country => country.iso2 === 'IN');
      if (india) { setCountryCode(india.iso2); setForm(current => ({ ...current, country: india.name })); }
    }).catch(() => { if (active) setLocationDataError('Country options could not load. Check your connection and try again.'); })
      .finally(() => { if (active) setCountryLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!countryCode) { setStates([]); setCities([]); return; }
    let active = true;
    setStatesLoading(true); setLocationDataError(''); setStates([]); setCities([]);
    getStatesOfCountry(countryCode).then(items => { if (active) setStates(items.sort((a, b) => a.name.localeCompare(b.name))); })
      .catch(() => { if (active) setLocationDataError('State or province options could not load. You can enter the region manually.'); })
      .finally(() => { if (active) setStatesLoading(false); });
    return () => { active = false; };
  }, [countryCode]);
  useEffect(() => {
    if (!countryCode || !stateCode) { setCities([]); return; }
    let active = true;
    setCitiesLoading(true); setLocationDataError(''); setCities([]);
    getCitiesOfState(countryCode, stateCode).then(items => { if (active) setCities(items.sort((a, b) => a.name.localeCompare(b.name))); })
      .catch(() => { if (active) setLocationDataError('City suggestions could not load. You can type the city name manually.'); })
      .finally(() => { if (active) setCitiesLoading(false); });
    return () => { active = false; };
  }, [countryCode, stateCode]);
  useEffect(() => { void api<Record<string, { model?: string; state?: string }>>('/ai/status', {}, false).then(status => setAiStatus(Object.values(status).map(item => `${item.model ?? 'CrewAI agent'} · ${item.state ?? 'ready'}`).join(' | '))).catch(() => setAiStatus('AI agents are unavailable. Manual pet entry is still available.')); }, []);
  function update<K extends keyof NewPet>(key: K, value: NewPet[K]) { setForm(curr => ({ ...curr, [key]: value })); }
  function selectFiles(selected: FileList | null) { if (!selected?.length) return; const added = Array.from(selected); if (files.length + added.length > 8) { setError('Add up to 8 pet photos.'); return; } if (added.some(file => !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024)) { setError('Choose image files up to 5 MB each.'); return; } setFiles(curr => [...curr, ...added]); setError(''); }
  function toggleChoice(key: 'personalityTraits' | 'goodWith' | 'suitableFor', value: string) { update(key, form[key].includes(value) ? form[key].filter(item => item !== value) : [...form[key], value]); }
  async function analyzeImage() { const file = files[0]; if (!file) return; setAiBusy('image'); setError(''); try { const body = new FormData(); body.append('image', file, file.name); const result = await api<Record<string, unknown>>('/ai/analyze-image', { method: 'POST', body }); const suggestedAge = result.age && typeof result.age === 'object' ? result.age as { years?: unknown; months?: unknown } : null; const personality = Array.isArray(result.personalityTraits) ? result.personalityTraits.filter((trait): trait is string => typeof trait === 'string' && ['Friendly', 'Playful', 'Calm', 'Shy', 'Energetic', 'Affectionate', 'Social', 'Independent', 'Gentle', 'Protective', 'Curious', 'Intelligent', 'Quiet', 'Active'].includes(trait)) : []; setForm(curr => ({ ...curr, animalType: curr.animalType || normalizePetAnimal(result.animal), breed: curr.breed || (typeof result.breed === 'string' && result.breed !== 'unknown' ? result.breed : ''), gender: curr.gender || (result.gender === 'male' || result.gender === 'female' || result.gender === 'unknown' ? result.gender : ''), ageYears: curr.ageYears === '0' && curr.ageMonths === '0' && typeof suggestedAge?.years === 'number' && suggestedAge.years >= 0 ? String(Math.floor(suggestedAge.years)) : curr.ageYears, ageMonths: curr.ageYears === '0' && curr.ageMonths === '0' && typeof suggestedAge?.months === 'number' && suggestedAge.months >= 0 && suggestedAge.months < 12 ? String(Math.floor(suggestedAge.months)) : curr.ageMonths, size: curr.size || (result.size === 'small' || result.size === 'medium' || result.size === 'large' ? result.size : ''), colour: curr.colour || (typeof result.colour === 'string' ? result.colour : ''), weightKg: curr.weightKg || (typeof result.weightKg === 'number' && result.weightKg > 0 ? String(result.weightKg) : ''), vaccination: curr.vaccination === 'unknown' && result.vaccination === 'unknown' ? 'unknown' : curr.vaccination, deworming: curr.deworming === 'unknown' && result.deworming === 'unknown' ? 'unknown' : curr.deworming, neuteredSpayed: curr.neuteredSpayed === 'unknown' && result.neuteredSpayed === 'unknown' ? 'unknown' : curr.neuteredSpayed, medicalCondition: curr.medicalCondition === 'unknown' && ['healthy', 'under-treatment', 'special-care-required', 'unknown'].includes(String(result.medicalCondition)) ? String(result.medicalCondition) : curr.medicalCondition, medicalDetails: curr.medicalDetails || (typeof result.medicalDetails === 'string' ? result.medicalDetails : ''), hasDisability: curr.hasDisability || result.hasDisability === true, personalityTraits: curr.personalityTraits.length ? curr.personalityTraits : personality, description: curr.description || (typeof result.description === 'string' ? result.description : '') })); setAiMessage('Image agent suggested visible pet details. It will not fill the name or location; review uncertain age, breed, size, and health before saving.'); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Image analysis failed.'); } finally { setAiBusy(''); } }
  async function writeDescription() { setAiBusy('writer'); setError(''); try { const current = form.description || `Write a warm adoption description for ${form.name || 'this pet'}.`; const result = await api<{ description: string }>('/ai/write', { method: 'POST', body: JSON.stringify({ current, context: `${form.name}; ${form.animalType}; ${form.breed}; ${form.city}, ${form.state}` }) }); update('description', result.description); setAiMessage('Writer agent created a description. Review it before saving.'); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Writer agent failed.'); } finally { setAiBusy(''); } }
  async function proofread() { if (!form.description.trim()) return; setAiBusy('proofreader'); setError(''); try { const result = await api<{ corrected: string }>('/ai/proofread', { method: 'POST', body: JSON.stringify({ text: form.description }) }); update('description', result.corrected); setAiMessage('Proofreader agent checked the description.'); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Proofreader agent failed.'); } finally { setAiBusy(''); } }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!files.length) { setError('Choose at least one pet photo.'); return; }
    if (countries.length > 0 && !countryCode) { setError('Choose a country from the suggestions so its state and city list can load.'); return; }
    const isIndia = countryCode === 'IN' || form.country.trim().toLowerCase() === 'india';
    if (form.pinCode.trim() && (isIndia ? !/^\d{6}$/.test(form.pinCode) : !/^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(form.pinCode))) { setError(isIndia ? 'Enter a valid 6-digit Indian PIN code.' : 'Enter a valid postal or ZIP code.'); return; }
    if (form.adoptionFeeType === 'fee' && (!form.adoptionFeeAmount || !Number.isFinite(Number(form.adoptionFeeAmount)) || Number(form.adoptionFeeAmount) < 0)) { setError('Enter a valid adoption fee amount.'); return; }
    setBusy(true); setError('');
    const body = new FormData();
    files.forEach(file => body.append('images', file, file.name));
    const location = [form.area, form.city, form.state, form.country, form.pinCode].filter(Boolean).join(', ');
    const values: Record<string, string> = { name: form.name.trim(), animalType: form.animalType, breed: form.breed.trim(), gender: form.gender, age: JSON.stringify({ years: Number(form.ageYears), months: Number(form.ageMonths) }), size: form.size, colour: form.colour.trim(), weightKg: form.weightKg, country: form.country, state: form.state, city: form.city, area: form.area.trim(), pinCode: form.pinCode.trim(), adoptionLocation: form.adoptionLocation.trim(), vaccination: form.vaccination, deworming: form.deworming, neuteredSpayed: form.neuteredSpayed, medicalCondition: form.medicalCondition, hasDisability: String(form.hasDisability), medicalDetails: form.medicalDetails.trim(), personalityTraits: JSON.stringify(form.personalityTraits), adoptionStatus: form.adoptionStatus, location, adoptionDate: form.adoptionDate, goodWith: JSON.stringify(form.goodWith), suitableFor: JSON.stringify(form.suitableFor), indoorOutdoor: form.indoorOutdoor, adoptionFeeType: form.adoptionFeeType, adoptionFeeAmount: form.adoptionFeeAmount, adoptionRequirements: form.adoptionRequirements.trim(), description: form.description.trim() };
    Object.entries(values).forEach(([key, value]) => body.append(key, value));
    try { const created = await api<Pet>('/pets', { method: 'POST', body }); navigate(`/pet/${created.id}`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save this listing.'); }
    finally { setBusy(false); }
  }
  return <div className="page-wrap add-page">
    <Link className="back-link" to="/pet/list"><ArrowLeft size={17} /> Back to all pets</Link>
    <div className="page-hero-card page-hero-add">
      <div>
        <p className="eyebrow"><Sparkles size={13} aria-hidden="true" /> Help a pet find a home</p>
        <h1>Add a pet</h1>
        <p>Share photos, health details, and personality so loving adopters can connect with your companion.</p>
      </div>
    </div>

    <section className="ai-banner" aria-label="AI assistant status">
      <span className="ai-banner-icon"><Sparkles size={20} aria-hidden="true" /></span>
      <div>
        <strong>AI Listing Assistants</strong>
        <p>{aiStatus}</p>
        <small>Optional smart tools for photo suggestions, description writing, and proofreading.</small>
      </div>
    </section>

    <form className="pet-form" onSubmit={submit}>
      <div className="add-form-intro">
        <div className="add-owner-card">
          <span className="add-owner-avatar" aria-hidden="true">{(user?.name || user?.email || 'P').slice(0, 1).toUpperCase()}</span>
          <div className="add-owner-copy">
            <span className="add-owner-label">Listing Owner <CheckCircle2 size={14} aria-hidden="true" /></span>
            <input value={user?.name || user?.email?.split('@')[0] || ''} required readOnly aria-readonly="true" aria-label="Owner account name" />
            <small>Verified account name displayed publicly on your listing.</small>
          </div>
        </div>
        <p className="required-fields-note">Fields marked <span className="required-star" aria-hidden="true">*</span> are required</p>
      </div>

      <section className="pet-form-section">
        <header className="form-section-head">
          <span className="form-section-icon"><Camera size={19} aria-hidden="true" /></span>
          <div>
            <h2>Pet photos <span className="form-section-step">01</span></h2>
            <p>Add bright, clear photos so adopters can fall in love right away.</p>
          </div>
        </header>
        <label className="upload-box required-field">
          <span className="upload-box-icon"><Upload size={26} aria-hidden="true" /></span>
          <strong className="field-label">{files.length ? `${files.length} photo${files.length === 1 ? '' : 's'} selected` : 'Click or drop pet photos here'} <span className="required-star" aria-hidden="true">*</span></strong>
          <small>At least 1 photo · up to 8 photos · JPG, PNG, WebP · max 5 MB each</small>
          <input type="file" accept="image/*" multiple required onChange={e => selectFiles(e.target.files)} />
        </label>
        {files.length > 0 && <div className="pet-photo-grid">{files.map((item, index) => <div className="pet-photo-preview" key={`${item.name}-${index}`}><img src={previews[index]} alt={`Selected pet photo ${index + 1}`} /><button type="button" className="photo-remove" onClick={() => setFiles(curr => curr.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove photo ${index + 1}`}><X size={15} /></button><span>{index === 0 ? '★ Cover photo' : `Photo ${index + 1}`}</span></div>)}</div>}
        {files.length > 0 && <div className="ai-actions"><button type="button" className="outline-button ai-pill-button" onClick={() => void analyzeImage()} disabled={!!aiBusy}><Sparkles size={16} aria-hidden="true" /><span>{aiBusy === 'image' ? 'Analyzing photo…' : 'Suggest fields from cover photo'}</span></button></div>}
      </section>

      {aiMessage && <p className="ai-result" aria-live="polite"><Sparkles size={16} aria-hidden="true" /><span>{aiMessage}</span></p>}

      <section className="pet-form-section">
        <header className="form-section-head">
          <span className="form-section-icon"><PawPrint size={19} aria-hidden="true" /></span>
          <div>
            <h2>Basic information <span className="form-section-step">02</span></h2>
            <p>Tell us who this lovely companion is.</p>
          </div>
        </header>
        <div className="fields-grid">
          <TextField label="Pet name" value={form.name} onChange={value => update('name', value)} required placeholder="e.g. Bella, Milo" />
          <label className="required-field"><span className="field-label">Animal type<span className="required-star" aria-hidden="true">*</span></span><select required value={form.animalType} onChange={e => update('animalType', e.target.value as NewPet['animalType'])}><option value="">Choose one</option>{PET_ANIMAL_TYPES.map(type => <option key={type} value={type}>{petAnimalLabel(type)}</option>)}</select></label>
          <TextField label="Breed" value={form.breed} onChange={value => update('breed', value)} required placeholder="Breed or mixed breed" />
          <label className="required-field"><span className="field-label">Gender<span className="required-star" aria-hidden="true">*</span></span><select required value={form.gender} onChange={e => update('gender', e.target.value as NewPet['gender'])}><option value="">Choose one</option><option value="male">Male</option><option value="female">Female</option><option value="unknown">Unknown</option></select></label>
          <TextField label="Age in years" type="number" min="0" value={form.ageYears} onChange={value => update('ageYears', value)} required placeholder="0" />
          <TextField label="Age in months" type="number" min="0" max="11" value={form.ageMonths} onChange={value => update('ageMonths', value)} placeholder="0–11" />
          <label><span className="field-label">Size</span><select value={form.size} onChange={e => update('size', e.target.value)}><option value="">Optional</option><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></label>
          <TextField label="Colour" value={form.colour} onChange={value => update('colour', value)} placeholder="e.g. golden brown (optional)" />
          <TextField label="Weight (kg, optional)" type="number" min="0" step="0.1" value={form.weightKg} onChange={value => update('weightKg', value)} placeholder="e.g. 4.5" />
        </div>
      </section>

      <section className="pet-form-section">
        <header className="form-section-head">
          <span className="form-section-icon"><MapPin size={19} aria-hidden="true" /></span>
          <div>
            <h2>Location <span className="form-section-step">03</span></h2>
            <p>Only approximate city-level location is shown on the Pet Map.</p>
          </div>
        </header>
        <div className="fields-grid">
          <label className="required-field"><span className="field-label">Country<span className="required-star" aria-hidden="true">*</span></span><input required list="pet-country-options" value={form.country} disabled={countryLoading} onChange={event => { const value = event.target.value; const chosen = countries.find(country => country.name.toLowerCase() === value.trim().toLowerCase()); setCountryCode(chosen?.iso2 ?? ''); setStateCode(''); update('country', chosen?.name ?? value); update('state', ''); update('city', ''); }} placeholder={countryLoading ? 'Loading countries…' : 'Type to search countries'} /><datalist id="pet-country-options">{countries.map(country => <option key={country.iso2} value={country.name} />)}</datalist></label>
          {states.length > 0 ? <label className="required-field"><span className="field-label">State / province<span className="required-star" aria-hidden="true">*</span></span><select required value={stateCode} disabled={statesLoading || !countryCode} onChange={event => { const chosen = states.find(state => state.iso2 === event.target.value); setStateCode(chosen?.iso2 ?? ''); update('state', chosen?.name ?? ''); update('city', ''); }}><option value="">{statesLoading ? 'Loading states…' : 'Choose a state or province'}</option>{states.map(state => <option key={`${state.country_code}-${state.iso2}-${state.id}`} value={state.iso2}>{state.name}</option>)}</select></label> : <TextField label="State / province" value={form.state} onChange={value => { update('state', value); update('city', ''); }} required disabled={statesLoading || (!!countries.length && !countryCode)} placeholder={statesLoading ? 'Loading regions…' : 'Enter state or province'} />}
          <label className="required-field"><span className="field-label">City / town<span className="required-star" aria-hidden="true">*</span></span><input required list="pet-city-options" value={form.city} disabled={!form.state || citiesLoading} onChange={event => update('city', event.target.value)} placeholder={citiesLoading ? 'Loading cities…' : form.state ? 'Choose or type a city' : 'Choose a state first'} /><datalist id="pet-city-options">{cities.map(city => <option key={`${city.id}-${city.name}`} value={city.name} />)}</datalist><small>Choose a suggestion or type your city if it is not listed.</small></label>
          <TextField label="Area / locality" value={form.area} onChange={value => update('area', value)} required placeholder="e.g. Salt Lake, New Town" />
          <TextField label={countryCode === 'IN' || form.country.trim().toLowerCase() === 'india' ? 'PIN code (optional)' : 'Postal code (optional)'} value={form.pinCode} onChange={value => update('pinCode', value)} inputMode={countryCode === 'IN' || form.country.trim().toLowerCase() === 'india' ? 'numeric' : 'text'} maxLength={countryCode === 'IN' || form.country.trim().toLowerCase() === 'india' ? 6 : 12} pattern={countryCode === 'IN' || form.country.trim().toLowerCase() === 'india' ? '[0-9]{6}' : '[A-Za-z0-9][A-Za-z0-9 -]{1,11}'} placeholder={countryCode === 'IN' || form.country.trim().toLowerCase() === 'india' ? '6-digit PIN code' : 'Postal / ZIP code'} />
          <TextField label="Shelter or public meet-up location (optional)" value={form.adoptionLocation} onChange={value => update('adoptionLocation', value)} placeholder="Shelter name or public area" />
        </div>
        {locationDataError && <p className="location-data-error" role="status">{locationDataError}</p>}
      </section>

      <section className="pet-form-section">
        <header className="form-section-head">
          <span className="form-section-icon"><Stethoscope size={19} aria-hidden="true" /></span>
          <div>
            <h2>Health information <span className="form-section-step">04</span></h2>
            <p>Help adopters understand care, vaccination, and medical needs.</p>
          </div>
        </header>
        <div className="fields-grid">
          <label><span className="field-label">Vaccination</span><select value={form.vaccination} onChange={e => update('vaccination', e.target.value)}><option value="fully-vaccinated">Fully vaccinated</option><option value="partially-vaccinated">Partially vaccinated</option><option value="not-vaccinated">Not vaccinated</option><option value="unknown">Unknown</option></select></label>
          <label><span className="field-label">Deworming</span><select value={form.deworming} onChange={e => update('deworming', e.target.value)}><option value="yes">Yes</option><option value="no">No</option><option value="unknown">Unknown</option></select></label>
          <label><span className="field-label">Neutered / spayed</span><select value={form.neuteredSpayed} onChange={e => update('neuteredSpayed', e.target.value)}><option value="yes">Yes</option><option value="no">No</option><option value="not-applicable">Not applicable</option><option value="unknown">Unknown</option></select></label>
          <label><span className="field-label">Medical condition</span><select value={form.medicalCondition} onChange={e => update('medicalCondition', e.target.value)}><option value="healthy">Healthy</option><option value="under-treatment">Under treatment</option><option value="special-care-required">Special care required</option><option value="unknown">Unknown</option></select></label>
          <label className="checkbox-line fields-grid-span"><input type="checkbox" checked={form.hasDisability} onChange={e => update('hasDisability', e.target.checked)} /> <span>Disability or mobility support needed</span></label>
        </div>
        <label className="description-field"><span className="field-label">Medical details</span><textarea rows={3} value={form.medicalDetails} onChange={e => update('medicalDetails', e.target.value)} placeholder="Share care instructions or medical context (optional)" /></label>
      </section>

      <section className="pet-form-section">
        <header className="form-section-head">
          <span className="form-section-icon"><Smile size={19} aria-hidden="true" /></span>
          <div>
            <h2>Personality &amp; behaviour <span className="form-section-step">05</span></h2>
            <p>Pick the traits that best describe your pet.</p>
          </div>
        </header>
        <ChoiceGroup label="Select personality traits (optional)" options={['Friendly', 'Playful', 'Calm', 'Shy', 'Energetic', 'Affectionate', 'Social', 'Independent', 'Gentle', 'Protective', 'Curious', 'Intelligent', 'Quiet', 'Active']} selected={form.personalityTraits} onToggle={value => toggleChoice('personalityTraits', value)} />
      </section>

      <section className="pet-form-section">
        <header className="form-section-head">
          <span className="form-section-icon"><Heart size={19} aria-hidden="true" /></span>
          <div>
            <h2>Adoption information <span className="form-section-step">06</span></h2>
            <p>Share availability, fee details, and ideal home fit.</p>
          </div>
        </header>
        <div className="fields-grid">
          <label className="required-field"><span className="field-label">Adoption status<span className="required-star" aria-hidden="true">*</span></span><select required value={form.adoptionStatus} onChange={e => update('adoptionStatus', e.target.value)}><option value="">Choose status</option><option value="available">Available</option><option value="reserved">Reserved</option><option value="adopted">Adopted</option></select></label>
          <TextField label="Available from" type="date" value={form.adoptionDate} onChange={value => update('adoptionDate', value)} required />
          <label><span className="field-label">Indoor / outdoor</span><select value={form.indoorOutdoor} onChange={e => update('indoorOutdoor', e.target.value)}><option value="">Optional</option><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option><option value="both">Both</option></select></label>
          <label className="required-field"><span className="field-label">Adoption fee<span className="required-star" aria-hidden="true">*</span></span><select required value={form.adoptionFeeType} onChange={e => update('adoptionFeeType', e.target.value)}><option value="">Choose one</option><option value="free">Free</option><option value="fee">Adoption fee</option><option value="contact">Contact for details</option></select></label>
          {form.adoptionFeeType === 'fee' && <TextField label="Fee amount (₹)" type="number" min="0" step="1" value={form.adoptionFeeAmount} onChange={value => update('adoptionFeeAmount', value)} required placeholder="e.g. 500" />}
        </div>
        <ChoiceGroup label="Good with (optional)" options={['Children', 'Dogs', 'Cats', 'Other pets']} selected={form.goodWith} onToggle={value => toggleChoice('goodWith', value)} />
        <ChoiceGroup label="Suitable for (optional)" options={['Families', 'Singles', 'Experienced owners']} selected={form.suitableFor} onToggle={value => toggleChoice('suitableFor', value)} />
        <label className="description-field"><span className="field-label">Adoption requirements (optional)</span><textarea rows={3} value={form.adoptionRequirements} onChange={e => update('adoptionRequirements', e.target.value)} placeholder="Any home, introduction, or care requirements" /></label>
      </section>

      <section className="pet-form-section">
        <header className="form-section-head">
          <span className="form-section-icon"><FileText size={19} aria-hidden="true" /></span>
          <div>
            <h2>About this pet <span className="form-section-step">07</span></h2>
            <p>Write a warm story or let our AI agents help polish it.</p>
          </div>
        </header>
        <label className="description-field required-field"><span className="field-label">Description<span className="required-star" aria-hidden="true">*</span></span><textarea rows={5} required minLength={20} value={form.description} onChange={e => update('description', e.target.value)} placeholder="Describe this pet’s personality, care needs, and what kind of home suits them (at least 20 characters)" /></label>
        <div className="ai-actions">
          <button type="button" className="outline-button ai-pill-button" onClick={() => void writeDescription()} disabled={!!aiBusy}><Wand2 size={16} aria-hidden="true" /><span>{aiBusy === 'writer' ? 'Writing…' : 'Generate description'}</span></button>
          <button type="button" className="outline-button ai-pill-button" onClick={() => void proofread()} disabled={!form.description || !!aiBusy}><SpellCheck size={16} aria-hidden="true" /><span>{aiBusy === 'proofreader' ? 'Checking…' : 'Proofread description'}</span></button>
        </div>
      </section>

      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="add-form-submit-row">
        <Link to="/pet/list" className="outline-button">Cancel</Link>
        <button className="primary-button add-submit-button" disabled={busy}><PawPrint size={18} aria-hidden="true" /><span>{busy ? 'Saving listing…' : 'Save pet listing'}</span></button>
      </div>
    </form>
  </div>;
}

function ChoiceGroup({ label, options, selected, onToggle, required = false }: { label: string; options: string[]; selected: string[]; onToggle: (value: string) => void; required?: boolean }) {
  return <fieldset className={`choice-group${required ? ' required-choice-group' : ''}`} aria-required={required}><legend>{label} {required && <span className="required-star" aria-hidden="true">*</span>}<small>{selected.length} selected{required ? ' · choose at least one' : ''}</small></legend><div>{options.map(option => <label className={`choice-chip ${selected.includes(option) ? 'is-selected' : ''}`} key={option}><input type="checkbox" checked={selected.includes(option)} onChange={() => onToggle(option)} /><span>{option}</span></label>)}</div></fieldset>;
}

function TextField({ label, value, onChange, type = 'text', required = false, ...props }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; min?: string; max?: string; step?: string; placeholder?: string; inputMode?: 'text' | 'numeric' | 'decimal'; maxLength?: number; pattern?: string; disabled?: boolean }) {
  return <label className={required ? 'required-field' : undefined}><span className="field-label">{label}{required && <span className="required-star" aria-hidden="true">*</span>}</span><input type={type} value={value} onChange={e => onChange(e.target.value)} required={required} {...props} /></label>;
}

function ConfirmLogoutModal({ open, busy, userName, userEmail, onCancel, onConfirm }: { open: boolean; busy: boolean; userName?: string; userEmail?: string; onCancel: () => void; onConfirm: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onCancel(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;
  return createPortal(
    <div className="delete-confirm-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
      <section className="delete-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="logout-confirm-title" aria-describedby="logout-confirm-copy">
        <button type="button" className="delete-confirm-close" onClick={onCancel} disabled={busy} aria-label="Close confirmation"><X size={19} /></button>
        <span className="delete-confirm-icon"><LogOut size={23} /></span>
        <p className="eyebrow">Account session</p>
        <h2 id="logout-confirm-title">Log out of PETLUVIA?</h2>
        <p id="logout-confirm-copy">You can sign back in anytime to check your private messages and pet listings.</p>
        {(userName || userEmail) && (
          <div className="delete-confirm-pet">
            <img src="/assets/images/PetLuvia__A_Little_Love_cd312681.png" alt="PETLUVIA" />
            <span><strong>{userName || 'PETLUVIA Member'}</strong><small>{userEmail}</small></span>
          </div>
        )}
        <div className="delete-confirm-actions">
          <button type="button" className="outline-button" onClick={onCancel} disabled={busy}>Stay signed in</button>
          <button type="button" className="delete-confirm-submit" onClick={onConfirm} disabled={busy}><LogOut size={16} />{busy ? 'Logging out…' : 'Log out'}</button>
        </div>
      </section>
    </div>,
    document.body
  );
}

function PageLoading({ overlay = false }: { overlay?: boolean }) {
  return <div className={`page-loading petluvia-loading-screen${overlay ? ' petluvia-loading-overlay' : ''}`} role="status" aria-live="polite" aria-busy="true">
    <div className="petluvia-loader-card">
      <div className="petluvia-loader-orbit">
        <span className="petluvia-loader-ring" aria-hidden="true" />
        <img src="/assets/images/PetLuvia__A_Little_Love_cd312681.png" alt="PETLUVIA" className="petluvia-loader-logo" />
      </div>
      <div className="petluvia-loader-wordmark">
        <span className="brand-pet">PET</span>
        <span className="brand-luvia">LUVIA</span>
      </div>
      <p className="petluvia-loader-text">Loading PETLUVIA…</p>
      <div className="petluvia-loader-bar" aria-hidden="true"><span /></div>
    </div>
  </div>;
}

export default App;
