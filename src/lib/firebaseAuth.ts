import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
  getRedirectResult,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);

export const PENDING_GOOGLE_REDIRECT_KEY = 'dr_mario_pending_google_redirect';
export const AUTHORIZED_CLINIC_EMAILS = ['drmarioayoub@gmail.com', 'saqqaratoursllc@gmail.com'];

export interface GoogleVerifyResult {
  idToken: string;
  email: string;
}

export type ClinicGoogleSignInOutcome =
  | { redirected: false; idToken: string; email: string }
  | { redirected: true };

export function isAuthorizedClinicEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return AUTHORIZED_CLINIC_EMAILS.includes(email.trim().toLowerCase());
}

/**
 * Triggers popup-based Google Sign-In first, falling back to redirect sign-in on
 * mobile browsers or environments that block popups.
 */
export async function signInWithClinicGoogle(
  loginHintEmail?: string
): Promise<ClinicGoogleSignInOutcome> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: 'select_account',
    ...(loginHintEmail ? { login_hint: loginHintEmail } : {}),
  });

  try {
    const result = await signInWithPopup(firebaseAuth, provider);
    const idToken = await result.user.getIdToken(true);
    const email = (result.user.email || '').trim().toLowerCase();
    return { redirected: false, idToken, email };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: string }).code)
        : '';

    const canTryRedirect =
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment';

    if (canTryRedirect) {
      let inTopWindow = true;
      try {
        inTopWindow = window.top === window.self;
      } catch {
        inTopWindow = false;
      }

      if (inTopWindow) {
        try {
          sessionStorage.setItem(PENDING_GOOGLE_REDIRECT_KEY, '1');
        } catch {
          // Ignore storage error
        }
        await signInWithRedirect(firebaseAuth, provider);
        return { redirected: true };
      }
    }

    throw err;
  }
}

/**
 * Email & Password authentication backed by Firebase Authentication (works from any domain,
 * including Vercel preview/production URLs without requiring Authorized Domains popup allowlisting).
 */
export async function signInWithClinicEmailPassword(
  email: string,
  password: string
): Promise<{ idToken: string; email: string; emailVerified: boolean }> {
  const credential = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  const idToken = await credential.user.getIdToken(true);
  const verifiedEmail = (credential.user.email || email).trim().toLowerCase();
  return {
    idToken,
    email: verifiedEmail,
    emailVerified: Boolean(credential.user.emailVerified),
  };
}

export async function getActiveClinicFirebaseSession(): Promise<{
  idToken: string;
  email: string;
  emailVerified: boolean;
} | null> {
  const user = firebaseAuth.currentUser;
  if (!user || !user.email) return null;
  const email = user.email.trim().toLowerCase();
  if (!isAuthorizedClinicEmail(email)) return null;
  try {
    const idToken = await user.getIdToken();
    return {
      idToken,
      email,
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

export async function consumeClinicGoogleRedirect(): Promise<GoogleVerifyResult | null> {
  try {
    sessionStorage.removeItem(PENDING_GOOGLE_REDIRECT_KEY);
  } catch {
    // Ignore storage error
  }

  try {
    const result = await getRedirectResult(firebaseAuth);
    if (!result || !result.user) return null;
    const idToken = await result.user.getIdToken(true);
    const email = (result.user.email || '').trim().toLowerCase();
    return { idToken, email };
  } catch {
    return null;
  }
}

export async function signOutClinicGoogle(): Promise<void> {
  try {
    await signOut(firebaseAuth);
  } catch {
    // Ignore cleanup errors
  }
}
