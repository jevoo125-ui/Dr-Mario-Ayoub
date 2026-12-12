import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);

export const PENDING_GOOGLE_REDIRECT_KEY = 'dr_mario_pending_google_redirect';

export interface GoogleVerifyResult {
  idToken: string;
  email: string;
}

export type ClinicGoogleSignInOutcome =
  | { redirected: false; idToken: string; email: string }
  | { redirected: true };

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
