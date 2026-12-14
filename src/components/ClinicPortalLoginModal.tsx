import React, { useState, useEffect } from 'react';
import { Language } from '../types';
import { signInWithClinicGoogle, signOutClinicGoogle } from '../lib/firebaseAuth';
import {
  Lock,
  Mail,
  Key,
  ShieldCheck,
  X,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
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
  const [step, setStep] = useState<'credentials' | 'setup-password' | 'google-verify'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showNewTabAction, setShowNewTabAction] = useState(false);
  const [loading, setLoading] = useState(false);
  const [canClaimPassword, setCanClaimPassword] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStep('credentials');
      setEmail('');
      setPassword('');
      setChallengeToken(null);
      setVerifiedEmail('');
      setConfirmPassword('');
      setError(null);
      setShowNewTabAction(false);
      setLoading(false);
      setShowPassword(false);
      return;
    }

    let cancelled = false;
    fetch('/api/team-auth/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { passwordConfigured?: boolean; canClaimPassword?: boolean } | null) => {
        if (cancelled || !data) return;
        const canClaim = Boolean(!data.passwordConfigured && data.canClaimPassword);
        setCanClaimPassword(canClaim);
        if (canClaim) {
          setStep('setup-password');
        }
      })
      .catch(() => {
        // Ignore status check error; login form remains available
      });

    return () => {
      cancelled = true;
    };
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
          ? 'المتصفح حظر النافذة المنبثقة. يمكنك تسجيل الدخول بالبريد وكلمة المرور أدناه أو فتح الصفحة في نافذة متصفح مستقلة.'
          : 'Browser blocked the Google sign-in popup. Sign in with email & password below or open in a standalone browser tab.',
      };
    }
    if (firebaseCode === 'auth/unauthorized-domain') {
      return {
        suggestNewTab: false,
        message: isAr
          ? `النطاق (${window.location.hostname}) غير مضاف في إعدادات Google Sign-In. استخدم الدخول بالبريد الإلكتروني وكلمة المرور أدناه.`
          : `Domain ${window.location.hostname} is not added in Firebase Authorized Domains. Please sign in with your clinic email & password below.`,
      };
    }
    if (firebaseCode === 'auth/operation-not-supported-in-this-environment') {
      return {
        suggestNewTab: true,
        message: isAr
          ? 'النافذة المدمجة تمنع تسجيل الدخول عبر Google. استخدم البريد وكلمة المرور أدناه أو افتح الموقع في تبويب مستقل.'
          : 'Embedded preview restricts Google popups. Sign in with email & password below or open the site in a standalone tab.',
      };
    }
    if (firebaseCode) {
      return {
        suggestNewTab: false,
        message: isAr
          ? `تعذر التحقق عبر Google (${firebaseCode}). استخدم البريد وكلمة المرور أدناه أو حاول مجدداً.`
          : `Google sign-in error (${firebaseCode}). Use email & password below or try again.`,
      };
    }
    return {
      suggestNewTab: false,
      message: isAr
        ? 'تعذر التحقق عبر Google. يرجى التأكد من اختيار حساب العيادة أو استخدام البريد وكلمة المرور.'
        : 'Google verification failed. Select an authorized clinic account or sign in with email & password.',
    };
  };

  const handleClaimPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setShowNewTabAction(false);

    if (password.trim().length < 6) {
      setError(
        isAr
          ? 'يجب أن تكون كلمة المرور 6 أحرف على الأقل.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(
        isAr
          ? 'كلمتا المرور غير متطابقتين.'
          : 'Passwords do not match.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/team-auth/claim-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok || !data.token) {
        if (res.status === 409) {
          setCanClaimPassword(false);
          setStep('credentials');
        }
        setError(
          isAr
            ? data.errorAr || data.errorEn
            : data.errorEn || 'Unable to save team password.'
        );
        setLoading(false);
        return;
      }

      try {
        localStorage.setItem('dr_mario_admin_device', '1');
      } catch {
        // Ignore storage errors
      }
      setLoading(false);
      onLoginSuccess(data.token, data.email || email.trim().toLowerCase());
    } catch {
      setError(
        isAr
          ? 'تعذر الاتصال بخادم العيادة. يرجى المحاولة مرة أخرى.'
          : 'Unable to reach clinic server. Please try again.'
      );
      setLoading(false);
    }
  };

  const handleVerifyCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setShowNewTabAction(false);

    try {
      const res = await fetch('/api/team-auth/verify-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (data?.needsSetup) {
          setCanClaimPassword(true);
          setStep('setup-password');
        }
        setError(
          isAr
            ? data.errorAr || data.errorEn
            : data.errorEn || 'Authentication failed.'
        );
        setLoading(false);
        return;
      }

      if (data.token) {
        try {
          localStorage.setItem('dr_mario_admin_device', '1');
        } catch {
          // Ignore storage errors
        }
        setLoading(false);
        onLoginSuccess(data.token, data.email || email.trim().toLowerCase());
        return;
      }

      if (data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setVerifiedEmail(data.email || email.trim().toLowerCase());
        setStep('google-verify');
        setLoading(false);
        return;
      }

      setError(
        isAr
          ? 'استجابة تسجيل الدخول غير مكتملة. يرجى المحاولة مجدداً.'
          : 'Incomplete authentication response. Please try again.'
      );
    } catch {
      setError(
        isAr
          ? 'تعذر الاتصال بخادم العيادة. يرجى المحاولة مرة أخرى.'
          : 'Unable to reach clinic verification server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDirectGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    setShowNewTabAction(false);

    try {
      const outcome = await signInWithClinicGoogle(email.trim() || undefined);
      if (outcome.redirected) {
        return;
      }

      const res = await fetch('/api/team-auth/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: outcome.idToken }),
      });
      const data = await res.json();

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

      try {
        localStorage.setItem('dr_mario_admin_device', '1');
      } catch {
        // Ignore storage errors
      }
      setLoading(false);
      onLoginSuccess(data.token, data.email);
    } catch (err: unknown) {
      const formatted = formatFirebasePopupError(err);
      setError(formatted.message);
      setShowNewTabAction(formatted.suggestNewTab);
      setLoading(false);
    }
  };

  const handleGoogleVerification = async () => {
    if (!challengeToken) {
      setStep('credentials');
      return;
    }

    setLoading(true);
    setError(null);
    setShowNewTabAction(false);

    try {
      const outcome = await signInWithClinicGoogle(verifiedEmail || undefined);
      if (outcome.redirected) {
        return;
      }

      const res = await fetch('/api/team-auth/verify-google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeToken,
          idToken: outcome.idToken,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok || !data.token) {
        await signOutClinicGoogle();
        setError(
          isAr
            ? data.errorAr || data.errorEn
            : data.errorEn || 'Google verification failed.'
        );
        setLoading(false);
        return;
      }

      try {
        localStorage.setItem('dr_mario_admin_device', '1');
      } catch {
        // Ignore storage errors
      }
      setLoading(false);
      onLoginSuccess(data.token, data.email);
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
        className="relative w-full max-w-md bg-[#1C432C] border border-[#d4af37]/45 rounded-3xl p-6 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.65)] overflow-hidden max-h-[92dvh] overflow-y-auto"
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
          className="absolute top-5 right-5 p-2 rounded-full bg-[#163623] hover:bg-[#235236] text-[#dce8df] hover:text-[#fae8b4] transition-colors"
          aria-label="Close login dialog"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Security Shield Lock Icon */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-14 h-14 rounded-2xl bg-[#163623] border border-[#d4af37]/50 flex items-center justify-center text-[#fae8b4] shadow-[0_0_20px_rgba(212,175,55,0.3)] mb-3">
            {step === 'setup-password' ? (
              <KeyRound className="w-7 h-7 text-[#d4af37]" />
            ) : step === 'credentials' ? (
              <Lock className="w-7 h-7 text-[#d4af37]" />
            ) : (
              <ShieldCheck className="w-7 h-7 text-[#d4af37]" />
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-[#d4af37] font-semibold mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isAr ? 'مخصص لفريق د. ماريو أيوب فقط' : 'DR. MARIO TEAM ONLY'}</span>
          </div>

          <h3 className="font-serif text-2xl text-[#f4f8f5] font-semibold">
            {step === 'setup-password'
              ? isAr
                ? 'تعيين كلمة مرور الفريق'
                : 'Set Team Password'
              : step === 'credentials'
              ? isAr
                ? 'تسجيل دخول فريق د. ماريو'
                : 'Dr. Mario Team Calendar'
              : isAr
              ? 'التحقق عبر حساب Google'
              : 'Verify with Google'}
          </h3>
          <p className="text-xs text-[#9eb6a3] mt-1">
            {step === 'setup-password'
              ? isAr
                ? 'أنشئ كلمة مرور للعيادة لأول مرة أو سجّل الدخول مباشرة عبر Google'
                : 'Create your clinic portal password for first-time access, or sign in with Google'
              : step === 'credentials'
              ? isAr
                ? 'سجّل الدخول بحساب Google المعتمد أو بالبريد الإلكتروني وكلمة المرور'
                : 'Sign in with an authorized clinic Google account or team credentials'
              : isAr
              ? 'اضغط الزر أدناه لتأكيد الهوية عبر حساب Google'
              : 'Click below to confirm clinic access with Google'}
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

        {/* FIRST-RUN PASSWORD SETUP (OR GOOGLE SIGN-IN) */}
        {step === 'setup-password' && (
          <div className="space-y-4 text-xs">
            <button
              type="button"
              onClick={handleDirectGoogleLogin}
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-neutral-100 active:bg-neutral-200 text-[#1f1f1f] font-medium text-sm border border-neutral-300 shadow-md transition-all flex items-center justify-center gap-3 disabled:opacity-60"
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

            <div className="flex items-center gap-3 text-[11px] text-[#6d8a74]">
              <div className="h-px flex-1 bg-[#2B6442]" />
              <span>{isAr ? 'أو تعيين كلمة مرور لأول مرة' : 'OR CREATE TEAM PASSWORD'}</span>
              <div className="h-px flex-1 bg-[#2B6442]" />
            </div>

            <form onSubmit={handleClaimPassword} className="space-y-3">
              <div>
                <label className="block text-[#fae8b4] font-semibold mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>{isAr ? 'البريد الإلكتروني المعتمد:' : 'Authorized Clinic Email:'}</span>
                </label>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  placeholder={isAr ? 'أدخل بريد العيادة المعتمد' : 'Enter authorized clinic email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#163623] border border-[#d4af37]/35 rounded-xl text-sm text-[#f5f8f5] placeholder-[#b9ccb9] focus:outline-none focus:border-[#d4af37]"
                />
              </div>

              <div>
                <label className="block text-[#fae8b4] font-semibold mb-1 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>{isAr ? 'كلمة المرور الجديدة (6 أحرف+):' : 'New Team Password (6+ chars):'}</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="new-password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 pr-11 bg-[#163623] border border-[#d4af37]/35 rounded-xl text-sm text-[#f5f8f5] placeholder-[#b9ccb9] focus:outline-none focus:border-[#d4af37]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 px-3 flex items-center text-[#8fa794] hover:text-[#fae8b4]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[#fae8b4] font-semibold mb-1 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>{isAr ? 'تأكيد كلمة المرور:' : 'Confirm Password:'}</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirm-password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#163623] border border-[#d4af37]/35 rounded-xl text-sm text-[#f5f8f5] placeholder-[#b9ccb9] focus:outline-none focus:border-[#d4af37]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl text-xs uppercase tracking-wider font-semibold text-[#09180F] bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] hover:from-[#fff0c8] hover:via-[#ebd074] hover:to-[#d4af37] transition-all shadow-[0_4px_16px_rgba(212,175,55,0.25)] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>
                  {loading
                    ? isAr
                      ? 'جاري الحفظ والدخول...'
                      : 'Saving & Signing In...'
                    : isAr
                    ? 'حفظ كلمة المرور والدخول للوحة'
                    : 'Save Password & Enter Portal'}
                </span>
                <ArrowRight className="w-4 h-4 text-[#09180F]" />
              </button>
            </form>

            <div className="flex items-center justify-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setError(null);
                }}
                className="text-[11px] text-[#9eb6a3] hover:text-[#fae8b4]"
              >
                {isAr ? 'لدي كلمة مرور بالفعل' : 'I already have a team password'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 1: Direct Authorized Google Sign-In OR Assigned Email & Password */}
        {step === 'credentials' && (
          <div className="space-y-4 text-xs">
            <button
              type="button"
              onClick={handleDirectGoogleLogin}
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-neutral-100 active:bg-neutral-200 text-[#1f1f1f] font-medium text-sm border border-neutral-300 shadow-md transition-all flex items-center justify-center gap-3 disabled:opacity-60"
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

            <div className="flex items-center gap-3 text-[11px] text-[#6d8a74]">
              <div className="h-px flex-1 bg-[#2B6442]" />
              <span>{isAr ? 'أو بالبريد وكلمة المرور' : 'OR USE TEAM CREDENTIALS'}</span>
              <div className="h-px flex-1 bg-[#2B6442]" />
            </div>

            <form onSubmit={handleVerifyCredentials} className="space-y-3.5">
              <div>
                <label className="block text-[#fae8b4] font-semibold mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>{isAr ? 'البريد الإلكتروني المعتمد:' : 'Assigned Team Email:'}</span>
                </label>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  placeholder={isAr ? 'أدخل البريد الإلكتروني المعتمد' : 'Enter assigned clinic email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#163623] border border-[#d4af37]/35 rounded-xl text-sm text-[#f5f8f5] placeholder-[#b9ccb9] focus:outline-none focus:border-[#d4af37]"
                />
              </div>

              <div>
                <label className="block text-[#fae8b4] font-semibold mb-1 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>{isAr ? 'كلمة المرور المعينة:' : 'Assigned Password:'}</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 pr-11 bg-[#163623] border border-[#d4af37]/35 rounded-xl text-sm text-[#f5f8f5] placeholder-[#b9ccb9] focus:outline-none focus:border-[#d4af37]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 px-3 flex items-center text-[#8fa794] hover:text-[#fae8b4]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl text-xs uppercase tracking-wider font-semibold text-[#09180F] bg-gradient-to-r from-[#fae8b4] via-[#d4af37] to-[#c59b27] hover:from-[#fff0c8] hover:via-[#ebd074] hover:to-[#d4af37] transition-all shadow-[0_4px_16px_rgba(212,175,55,0.25)] flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <span>
                    {loading
                      ? isAr
                        ? 'جاري تسجيل الدخول...'
                        : 'Signing In...'
                      : isAr
                      ? 'تسجيل الدخول للوحة العيادة'
                      : 'Sign In to Clinic Portal'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#09180F]" />
                </button>
              </div>
            </form>

            {canClaimPassword && (
              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('setup-password');
                    setError(null);
                  }}
                  className="text-[11px] text-[#d4af37] hover:underline"
                >
                  {isAr ? 'إعداد كلمة مرور جديدة لأول مرة' : 'First time? Create team password'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2 (Fallback if challengeToken returned): Official Sign in with Google Identity Verification */}
        {step === 'google-verify' && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/35 text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                {isAr
                  ? `تم التحقق من كلمة مرور ${verifiedEmail}. أكمل الخطوة الأخيرة عبر حساب Google المعتمد.`
                  : `Password accepted for ${verifiedEmail}. Complete verification using Sign in with Google.`}
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoogleVerification}
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-neutral-100 active:bg-neutral-200 text-[#1f1f1f] font-medium text-sm border border-neutral-300 shadow-md transition-all flex items-center justify-center gap-3 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#1f1f1f]" />
              ) : (
                <GoogleLogo />
              )}
              <span>
                {loading
                  ? isAr
                    ? 'جاري فتح نافذة Google...'
                    : 'Verifying Google Account...'
                  : isAr
                  ? 'المتابعة بحساب Google'
                  : 'Sign in with Google'}
              </span>
            </button>

            <p className="text-[11px] text-center text-[#8fa794]">
              {isAr
                ? 'اختر حساب Google المعتمد للعيادة لفتح جدول المواعيد.'
                : 'Select your authorized clinic Google account to unlock the calendar.'}
            </p>

            <div className="flex items-center justify-start pt-2 border-t border-[#2B6442]">
              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setChallengeToken(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[#9eb6a3] hover:text-[#fae8b4]"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>{isAr ? 'العودة لتعديل البيانات' : 'Back to Credentials'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
