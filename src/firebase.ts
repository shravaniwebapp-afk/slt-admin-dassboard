import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyB6OIQjpnijK5oSMXNRpCYioRtBAWI2wMo',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'shravaniladiestailor-4aad6.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'shravaniladiestailor-4aad6',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'shravaniladiestailor-4aad6.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '613044913278',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:613044913278:web:04b4add3141173b29b042f',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-Q3FFGBYHMY',
};

export const DATABASE_ID = import.meta.env.VITE_FIRESTORE_DATABASE_ID || '(default)';
export const OWNER_EMAIL = 'spgangamma6@gmail.com';
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db =
  DATABASE_ID === '(default)' ? getFirestore(app) : getFirestore(app, DATABASE_ID);

export let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // Ignore analytics errors in offline or ad-blocked browsers
    });
}

// Simple account picker with owner Gmail hint — no extra OAuth scope prompts
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account', login_hint: OWNER_EMAIL });

export function listenAuth(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export async function testFirestoreConnection(): Promise<'ok' | 'offline' | 'error'> {
  try {
    await getDocFromServer(doc(db, 'garments', 'healthcheck_nonexistent'));
    return 'ok';
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('offline')) return 'offline';
    // Permission denied still proves Firestore responded live
    if (msg.toLowerCase().includes('permission')) return 'ok';
    return 'error';
  }
}

export async function signInGoogle(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  // Force a fresh token so Firestore security rules immediately see email_verified: true
  await res.user.getIdToken(true).catch(() => {});
  return res.user;
}

export async function signInEmail(email: string, password: string): Promise<User> {
  const res = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (res.user.emailVerified) {
    await res.user.getIdToken(true).catch(() => {});
  }
  return res.user;
}

export async function resetOwnerPassword(email: string): Promise<void> {
  const target = (email || OWNER_EMAIL).trim();
  await sendPasswordResetEmail(auth, target);
}

export async function logout(): Promise<void> {
  await signOut(auth);
}

export async function verifyOwnerAdmin(user: User): Promise<boolean> {
  try {
    await user.reload();
    if (user.emailVerified) {
      // Refresh JWT so Firestore rules see the updated email_verified claim immediately
      await user.getIdToken(true);
    }
  } catch {
    // Continue with current token state if reload fails offline
  }
  const emailLower = (user.email || '').toLowerCase();
  const isOwnerEmail = emailLower === OWNER_EMAIL.toLowerCase();
  if (!user.emailVerified) return false;
  try {
    const adminRef = doc(db, 'admins', user.uid);
    const snap = await getDoc(adminRef);
    if (snap.exists()) return true;
    if (isOwnerEmail) {
      await setDoc(adminRef, {
        uid: user.uid,
        grantedAt: serverTimestamp(),
      });
      return true;
    }
    return false;
  } catch {
    // Still allow the verified owner Gmail directly into the dashboard shell if rules sync is pending
    return isOwnerEmail;
  }
}

export async function sendOwnerVerification(user: User): Promise<void> {
  await user.reload().catch(() => {});
  if (!user.emailVerified) {
    await sendEmailVerification(user, {
      url: typeof window !== 'undefined' ? window.location.origin : undefined,
    });
  }
}

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  switch (code) {
    case 'auth/unauthorized-domain':
      return `Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains, then retry.`;
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups or sign in with your owner password.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in popup was closed. Please try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute before resending, or use Continue with Google for direct access.';
    case 'auth/missing-password':
      return `Enter your password for ${OWNER_EMAIL}, send a password reset link, or click Continue with Google for direct access.`;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return `Password did not match ${OWNER_EMAIL}. Click "Send password reset link" below, or use Continue with Google for direct access.`;
    case 'auth/operation-not-allowed':
      return 'Enable Email/Password and Google in Firebase Console → Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase. Check your internet connection and try again.';
    default:
      return error instanceof Error ? error.message : 'Sign-in failed. Please try again.';
  }
}
