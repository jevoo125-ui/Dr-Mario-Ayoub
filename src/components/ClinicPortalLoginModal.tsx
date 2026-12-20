import React, { useState, useEffect } from 'react';
import { Language } from '../types';
import {
  Lock,
  ShieldCheck,
  X,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';

interface ClinicPortalLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (token: string, email: string) => void;
  lang: Language;
}

const GoogleLogo: React.FC = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

export const ClinicPortalLoginModal: React.FC<ClinicPortalLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  lang,
}) => {
  const isAr = lang === 'ar';
  const [error, setError] = useState<string | null>(null);
  const [showNewTabAction, setShowNewTabAction] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setShowNewTabAction(false);
      setLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const formatFirebasePopupError = (err: unknown): { message: string; suggestNewTab: boolean } => {
    const firebaseCode =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: string }).code)
        : '';

    if (
      firebaseCode === 'auth/popup-closed-by-user' ||
      firebaseCode === 'auth/cancelled-popup-request'
    ) {
      return {
        suggestNewTab: false,
        message: isAr
          ? 'تم إغلاق نافذة تسجيل الدخول عبر Google قبل إتمام التحقق.'
          : 'Google sign-in popup was closed before finishing verification.',
      };
    }
    if (firebaseCode === 'auth/popup-blocked') {
      return {
        suggestNewTab: true,
        message: isAr
          ? 'المتصفح حظر النافذة المنبثقة. اسمح بالنوافذ المنبثقة أو افتح الصفحة في تبويب متصفح مستقل.'
          : 'Browser blocked the Google sign-in popup. Allow popups or open in a standalone browser tab.',
      };
    }
    if (firebaseCode === 'auth/unauthorized-domain') {
      return {
        suggestNewTab: true,
        message: isAr
          ? 'تسجيل الدخول عبر Google غير مفعل لهذا النطاق حالياً. جرّب فتح الموقع في تبويب مستقل أو التأكد من النطاقات المعتمدة.'
          : 'Google Sign-In is not enabled for this domain yet. Check authorized domains or open in a standalone tab.',
      };
    }
    if (firebaseCode === 'auth/operation-not-supported-in-this-environment') {
      return {
        suggestNewTab: true,
        message: isAr
          ? 'النافذة المدمجة تمنع نافذة تسجيل الدخول عبر Google. افتح الموقع في تبويب متصفح مستقل للمتابعة.'
          : 'Embedded preview restricts Google popups. Open the site in a standalone tab to continue.',
      };
    }
    if (firebaseCode) {
      return {
        suggestNewTab: false,
        message: isAr
          ? `تعذر التحقق عبر Google (${firebaseCode}). يرجى المحاولة مجدداً.`
          : `Google sign-in error (${firebaseCode}). Please try again.`,
      };
    }
    return {
      suggestNewTab: false,
      message: isAr
        ? 'تعذر التحقق عبر Google. يرجى التأكد من اختيار حساب العيادة المعتمد.'
        : 'Google verification failed. Please select an authorized clinic account.',
    };
  };

  const handleDirectGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    setShowNewTabAction(false);

    try {
      const {
        signInWithClinicGoogle,
        signOutClinicGoogle,
        isAuthorizedClinicEmail,
      } = await import('../lib/firebaseAuth');
      const outcome = await signInWithClinicGoogle();
      if (outcome.redirected) {
        return;
      }

      try {
        const res = await fetch('/api/team-auth/google-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: outcome.idToken }),
        });
        const isJson = (res.headers.get('content-type') || '').includes('application/json');
        const data = isJson ? await res.json().catch(() => null) : null;

        if (res.status === 404 || !data) {
          if (!isAuthorizedClinicEmail(outcome.email)) {
            await signOutClinicGoogle();
            setError(
              isAr
                ? 'هذا الحساب غير مصرح له بالدخول إلى جدول العيادة.'
                : 'This Google account is not authorized for Dr. Mario’s clinic calendar.'
            );
            setLoading(false);
            return;
          }
          setLoading(false);
          onLoginSuccess(outcome.idToken, outcome.email);
          return;
        }

        if (!res.ok || !data.ok || !data.token) {
          await signOutClinicGoogle();
          setError(
            isAr
              ? data.errorAr || data.errorEn
              : data.errorEn || 'Google sign-in is not authorized for this clinic.'
          );
          setLoading(false);
          return;
        }

        setLoading(false);
        onLoginSuccess(data.token, data.email);
      } catch {
        const {
          signOutClinicGoogle,
          isAuthorizedClinicEmail,
        } = await import('../lib/firebaseAuth');
        if (!isAuthorizedClinicEmail(outcome.email)) {
          await signOutClinicGoogle();
          setError(
            isAr
              ? 'هذا الحساب غير مصرح له بالدخول إلى جدول العيادة.'
              : 'This Google account is not authorized for this clinic.'
          );
          setLoading(false);
          return;
        }
        setLoading(false);
        onLoginSuccess(outcome.idToken, outcome.email);
      }
    } catch (err: unknown) {
      const formatted = formatFirebasePopupError(err);
      setError(formatted.message);
      setShowNewTabAction(formatted.suggestNewTab);
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#1a2d20] border border-[#d4af37]/45 rounded-3xl p-6 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.65)] overflow-hidden max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Gold Ambient Glow */}
        <div
          className="absolute -top-16 -right-16 w-48 h-48 bg-[#d4af37]/15 rounded-full blur-[80px] pointer-events-none"
          aria-hidden="true"
        />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-[#142319] hover:bg-[#203828] text-[#dce8df] hover:text-[#fae8b4] transition-colors"
          aria-label="Close login dialog"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Security Shield Lock Icon */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-[#142319] border border-[#d4af37]/50 flex items-center justify-center text-[#fae8b4] shadow-[0_0_20px_rgba(212,175,55,0.3)] mb-3">
            <Lock className="w-7 h-7 text-[#d4af37]" />
          </div>

          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-[#d4af37] font-semibold mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isAr ? 'مخصص لفريق د. ماريو أيوب فقط' : 'DR. MARIO TEAM ONLY'}</span>
          </div>

          <h3 className="font-serif text-2xl text-[#f4f8f5] font-semibold">
            {isAr ? 'تسجيل دخول فريق د. ماريو' : 'Dr. Mario Team Calendar'}
          </h3>
          <p className="text-xs text-[#9eb6a3] mt-1">
            {isAr
              ? 'سجّل الدخول بحساب Google المعتمد للوصول إلى لوحة وجدول العيادة'
              : 'Sign in with your authorized clinic Google account to access the portal'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="break-words">{error}</span>
            </div>
            {showNewTabAction && typeof window !== 'undefined' && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#fae8b4] hover:underline ps-6"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isAr ? 'فتح في تبويب متصفح مستقل' : 'Open in new browser tab'}</span>
              </a>
            )}
          </div>
        )}

        {/* Direct Google Sign-In */}
        <div className="space-y-3 text-xs">
          <button
            type="button"
            onClick={handleDirectGoogleLogin}
            disabled={loading}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white hover:bg-neutral-100 active:bg-neutral-200 text-[#1f1f1f] font-medium text-sm border border-neutral-300 shadow-md transition-all flex items-center justify-center gap-3 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#1f1f1f]" />
            ) : (
              <GoogleLogo />
            )}
            <span>
              {loading
                ? isAr
                  ? 'جاري تسجيل الدخول...'
                  : 'Signing in...'
                : isAr
                ? 'الدخول السريع بحساب Google المعتمد'
                : 'Sign in with Google'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
