import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, GoogleAuthProvider, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, type User as FirebaseUser } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyC73sDb-f8ecXphDay25LPCndrapbdlz-I',
  authDomain: 'petluvia.firebaseapp.com',
  projectId: 'petluvia',
  storageBucket: 'petluvia.firebasestorage.app',
  messagingSenderId: '474655884166',
  appId: '1:474655884166:web:7bd53b00df95fee05e2207',
  measurementId: 'G-92H6K5REB0'
};

export const firebaseAuth = getAuth(getApps()[0] ?? initializeApp(firebaseConfig));
const ADMIN_EMAIL = 'souvikbasuroy1@gmail.com';

export interface AppUser {
  uid: string;
  email: string;
  name: string;
  location: string;
  role: 'admin' | 'user';
  avatarUrl?: string;
  providerIds: string[];
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, location: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  updateAccountProfile: (name: string, location: string, avatarUrl?: string) => Promise<void>;
  sendPasswordReset: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function profileFor(firebaseUser: FirebaseUser): AppUser {
  const email = firebaseUser.email ?? '';
  const isAdmin = firebaseUser.emailVerified && email.toLowerCase() === ADMIN_EMAIL;
  const stored = localStorage.getItem(`petluvia-profile-${firebaseUser.uid}`);
  let location = '';
  try { location = stored ? (JSON.parse(stored) as Partial<AppUser>).location ?? '' : ''; } catch { location = ''; }
  return {
    uid: firebaseUser.uid,
    email,
    name: isAdmin ? 'Souvik Basu Roy' : firebaseUser.displayName || email.split('@')[0],
    location: isAdmin ? 'Kolkata, West Bengal' : location,
    role: isAdmin ? 'admin' : 'user',
    avatarUrl: firebaseUser.photoURL ?? undefined,
    providerIds: firebaseUser.providerData.map(provider => provider.providerId)
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileVersion, setProfileVersion] = useState(0);
  useEffect(() => onAuthStateChanged(firebaseAuth, current => { setFirebaseUser(current); setLoading(false); }), []);

  const user = useMemo(() => firebaseUser ? profileFor(firebaseUser) : null, [firebaseUser, profileVersion]);
  const value: AuthContextValue = {
    user,
    loading,
    async login(email, password) {
      const credential = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      setFirebaseUser(credential.user);
    },
    async register(name, email, password, location) {
      const credential = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
      await updateProfile(credential.user, { displayName: name.trim() });
      await credential.user.getIdToken(true);
      const resolved = profileFor(credential.user);
      const saved = { ...resolved, location: resolved.role === 'admin' ? resolved.location : location.trim() };
      localStorage.setItem(`petluvia-profile-${credential.user.uid}`, JSON.stringify(saved));
      setFirebaseUser(credential.user);
    },
    async loginWithGoogle() {
      const result = await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
      setFirebaseUser(result.user);
    },
    async updateAccountProfile(name, location, avatarUrl) {
      const current = firebaseAuth.currentUser;
      if (!current) throw new Error('Sign in to update your profile');
      const isAdmin = current.emailVerified && current.email?.toLowerCase() === ADMIN_EMAIL;
      await updateProfile(current, {
        displayName: isAdmin ? 'Souvik Basu Roy' : name.trim(),
        ...(avatarUrl ? { photoURL: avatarUrl } : {})
      });
      const resolved = profileFor(current);
      const saved = { ...resolved, location: isAdmin ? 'Kolkata, West Bengal' : location.trim() };
      localStorage.setItem(`petluvia-profile-${current.uid}`, JSON.stringify(saved));
      setFirebaseUser(current);
      setProfileVersion(version => version + 1);
    },
    async sendPasswordReset() {
      const email = firebaseAuth.currentUser?.email;
      if (!email) throw new Error('No email address is available for this account');
      await sendPasswordResetEmail(firebaseAuth, email);
    },
    async logout() { await signOut(firebaseAuth); setFirebaseUser(null); }
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
