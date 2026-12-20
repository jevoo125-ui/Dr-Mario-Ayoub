/// <reference types="node" />
import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  initializeApp as initializeAdminApp,
  getApps as getAdminApps,
  getApp as getAdminApp,
  type App as AdminApp,
} from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const CONFIG_PATH = path.resolve(process.cwd(), '.clinic-team-config.json');
const FIREBASE_CONFIG_PATH = path.resolve(process.cwd(), 'firebase-applet-config.json');

interface TeamAuthConfig {
  authorizedEmails: string[];
  passwordHash: string | null;
}

interface ChallengePayload {
  email: string;
  exp: number;
  nonce: string;
}

interface ActiveSession {
  email: string;
  expiresAt: number;
}

const revokedTokens = new Set<string>();
let cachedSigningKey: Buffer | null = null;

function getFirstEnvSecret(...keys: string[]): string | null {
  for (const key of keys) {
    const val = process.env[key]?.trim();
    if (
      val &&
      val !== 'MY_TEAM_PASSWORD' &&
      val !== 'MY_SESSION_SECRET' &&
      val !== 'MY_CLINIC_EMAIL'
    ) {
      return val;
    }
  }
  return null;
}

function getTeamPasswordSecret(): string | null {
  return getFirstEnvSecret(
    'CLINIC_TEAM_PASSWORD',
    'CLINIC_PASSWORD',
    'TEAM_PASSWORD',
    'ADMIN_PASSWORD',
    'LOGIN_PASSWORD',
    'AUTH_PASSWORD',
    'PORTAL_PASSWORD',
    'PASSWORD',
    'Password',
    'password',
    'PASS',
    'Pass',
    'pass'
  );
}

function getSigningKey(): Buffer {
  if (cachedSigningKey) return cachedSigningKey;
  const envSecret = getFirstEnvSecret('SESSION_SECRET');
  if (envSecret && envSecret.length >= 16) {
    cachedSigningKey = crypto.createHash('sha256').update(envSecret).digest();
    return cachedSigningKey;
  }
  const teamPass = getTeamPasswordSecret();
  if (teamPass) {
    const projectId = getFirebaseProjectId() || 'clinic-portal';
    cachedSigningKey = crypto
      .createHash('sha256')
      .update(`clinic-session:${projectId}:${teamPass}`)
      .digest();
    return cachedSigningKey;
  }
  // In-memory random key fallback (never written to disk)
  cachedSigningKey = crypto.randomBytes(32);
  return cachedSigningKey;
}

function signTokenPayload(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyTokenPayload<T>(token: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', getSigningKey()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as T;
  } catch {
    return null;
  }
}

function getFirebaseProjectId(): string | null {
  try {
    if (!fs.existsSync(FIREBASE_CONFIG_PATH)) return null;
    const raw = fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    const projectId = parsed.projectId?.trim();
    if (!projectId || projectId === 'remixed-project-id') return null;
    return projectId;
  } catch {
    return null;
  }
}

function getFirebaseAdminApp(): AdminApp | null {
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  if (getAdminApps().length > 0) return getAdminApp();
  return initializeAdminApp({ projectId });
}

function hashPasswordScrypt(value: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(value, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPasswordHash(candidate: string, storedHash: string): boolean {
  if (storedHash.startsWith('scrypt:')) {
    const [, salt, expectedHex] = storedHash.split(':');
    if (!salt || !expectedHex) return false;
    const derived = crypto.scryptSync(candidate, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  // Legacy sha256 support for pre-existing local configs
  const candidateBuf = Buffer.from(crypto.createHash('sha256').update(candidate).digest('hex'));
  const storedBuf = Buffer.from(storedHash);
  if (candidateBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

const ASSIGNED_TEAM_EMAIL = 'drmarioayoub@gmail.com';
const OWNER_ADMIN_EMAIL = 'saqqaratoursllc@gmail.com';
const DEFAULT_AUTHORIZED_EMAILS = [ASSIGNED_TEAM_EMAIL, OWNER_ADMIN_EMAIL];

function getTeamConfig(): TeamAuthConfig {
  const combinedEnvEmails = [
    getFirstEnvSecret(
      'CLINIC_TEAM_EMAIL',
      'CLINIC_EMAIL',
      'TEAM_EMAIL',
      'ADMIN_EMAIL',
      'LOGIN_EMAIL',
      'AUTH_EMAIL',
      'PORTAL_EMAIL',
      'EMAIL',
      'Email',
      'email'
    ),
    getFirstEnvSecret('CLINIC_TEAM_EMAILS'),
  ]
    .filter(Boolean)
    .join(',');
  const envPassRaw = getTeamPasswordSecret();
  const envHasPassword = Boolean(envPassRaw);

  let fileEmails: string[] | null = null;
  let filePasswordHash: string | null = null;

  if (!combinedEnvEmails && fs.existsSync(CONFIG_PATH)) {
    try {
      const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<TeamAuthConfig>;
      if (Array.isArray(parsed.authorizedEmails) && parsed.authorizedEmails.length > 0) {
        fileEmails = parsed.authorizedEmails.map((e) => String(e).trim().toLowerCase());
      }
      if (typeof parsed.passwordHash === 'string' && parsed.passwordHash.trim()) {
        filePasswordHash = parsed.passwordHash.trim();
      }
    } catch {
      // Ignore malformed file and fall through
    }
  }

  const parsedEnvEmails = combinedEnvEmails
    ? Array.from(
        new Set(
          combinedEnvEmails
            .split(',')
            .map((e) => e.trim().toLowerCase())
            .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
        )
      )
    : [];

  const emails =
    parsedEnvEmails.length > 0
      ? parsedEnvEmails
      : fileEmails
      ? Array.from(new Set([...fileEmails.filter((e) => e.includes('@')), OWNER_ADMIN_EMAIL]))
      : DEFAULT_AUTHORIZED_EMAILS;

  const passwordHash = envHasPassword
    ? hashPasswordScrypt(envPassRaw as string)
    : filePasswordHash;

  return {
    authorizedEmails: emails.length > 0 ? emails : DEFAULT_AUTHORIZED_EMAILS,
    passwordHash,
  };
}

function saveTeamConfig(authorizedEmails: string[], newPassword?: string): TeamAuthConfig {
  const current = getTeamConfig();
  const nextEmails = Array.from(
    new Set([
      ...authorizedEmails.map((e) => e.trim().toLowerCase()).filter((e) => e.includes('@')),
      OWNER_ADMIN_EMAIL,
    ])
  );
  const next: TeamAuthConfig = {
    authorizedEmails: nextEmails,
    passwordHash:
      newPassword && newPassword.trim().length >= 6
        ? hashPasswordScrypt(newPassword.trim())
        : current.passwordHash,
  };
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), { encoding: 'utf-8', mode: 0o600 });
  return next;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

function extractToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim();
}

function createSessionToken(email: string): string {
  return signTokenPayload({
    email,
    iat: Date.now(),
    exp: Date.now() + 4 * 60 * 60 * 1000,
    nonce: crypto.randomBytes(16).toString('hex'),
  });
}

function getAuthenticatedSession(req: express.Request): ActiveSession | null {
  const token = extractToken(req);
  if (!token || revokedTokens.has(token)) return null;
  const payload = verifyTokenPayload<{ email?: string; exp?: number }>(token);
  if (!payload || typeof payload.email !== 'string' || typeof payload.exp !== 'number') {
    return null;
  }
  if (Date.now() > payload.exp) {
    return null;
  }
  return {
    email: payload.email,
    expiresAt: payload.exp,
  };
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, number[]>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (buckets.get(clientIp) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      return res.status(429).json({
        ok: false,
        errorEn: 'Too many requests. Please wait a few minutes and try again.',
        errorAr: 'تم إرسال طلبات كثيرة. يرجى الانتظار بضع دقائق والمحاولة مجدداً.',
      });
    }
    recent.push(now);
    buckets.set(clientIp, recent);
    if (buckets.size > 5000) {
      buckets.clear();
    }
    return next();
  };
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    next();
  });

  const authRateLimiter = createRateLimiter(25, 15 * 60 * 1000);
  const whatsappRateLimiter = createRateLimiter(8, 10 * 60 * 1000);

  // Check whether team credentials are configured in server secrets
  app.get('/api/team-auth/status', (_req, res) => {
    const config = getTeamConfig();
    const envHasPassword = Boolean(getTeamPasswordSecret());
    const passwordConfigured = envHasPassword || Boolean(config.passwordHash);
    return res.json({
      passwordConfigured,
      googleAuthConfigured: Boolean(getFirebaseProjectId()),
    });
  });

  // Brute-force lockout tracker per IP + normalized email (max 5 failures / 15 min)
  const failedLoginTracker = new Map<string, { count: number; lockedUntil: number }>();
  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

  // Direct email & password login (verifies strictly against server Secrets using constant-time checks)
  const handleVerifyCredentials = (req: express.Request, res: express.Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const emailInput =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const passwordInput =
      typeof req.body?.password === 'string' ? req.body.password : '';
    const lockKey = `${clientIp}:${emailInput}`;
    const now = Date.now();
    const attemptState = failedLoginTracker.get(lockKey);

    if (attemptState && attemptState.lockedUntil > now) {
      const waitSeconds = Math.ceil((attemptState.lockedUntil - now) / 1000);
      res.setHeader('Retry-After', String(waitSeconds));
      return res.status(429).json({
        ok: false,
        errorEn: 'Too many failed login attempts. Please wait 15 minutes and try again.',
        errorAr: 'محاولات دخول فاشلة متكررة. يرجى الانتظار 15 دقيقة ثم المحاولة مرة أخرى.',
      });
    }

    const config = getTeamConfig();
    const envPassRaw = getTeamPasswordSecret();
    const envHasPassword = Boolean(envPassRaw);

    if (!envHasPassword && !config.passwordHash) {
      return res.status(503).json({
        ok: false,
        needsSecretsConfig: true,
        errorEn: 'Clinic credentials are not configured in server Secrets yet. Set CLINIC_TEAM_EMAIL and CLINIC_TEAM_PASSWORD in Secrets, or sign in with Google.',
        errorAr: 'لم يتم ضبط البريد وكلمة المرور في إعدادات الأسرار (Secrets) بعد. أضفهما في Secrets أو سجّل الدخول بحساب Google.',
      });
    }

    const emailAllowed = Boolean(emailInput && config.authorizedEmails.includes(emailInput));
    let passwordMatches = false;

    if (envHasPassword && envPassRaw) {
      passwordMatches =
        timingSafeCompareStrings(passwordInput, envPassRaw) ||
        timingSafeCompareStrings(passwordInput.trim(), envPassRaw);
    } else if (config.passwordHash) {
      passwordMatches =
        verifyPasswordHash(passwordInput, config.passwordHash) ||
        verifyPasswordHash(passwordInput.trim(), config.passwordHash);
    }

    if (!emailAllowed || !passwordMatches) {
      const prevCount =
        attemptState && attemptState.lockedUntil <= now ? attemptState.count : 0;
      const nextCount = prevCount + 1;
      failedLoginTracker.set(lockKey, {
        count: nextCount,
        lockedUntil: nextCount >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_WINDOW_MS : 0,
      });
      if (failedLoginTracker.size > 5000) {
        failedLoginTracker.clear();
      }

      // Generic message prevents email/account enumeration
      return res.status(401).json({
        ok: false,
        errorEn: 'Invalid clinic email or password.',
        errorAr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      });
    }

    failedLoginTracker.delete(lockKey);

    const token = createSessionToken(emailInput);
    return res.json({
      ok: true,
      token,
      email: emailInput,
      authorizedEmails: config.authorizedEmails,
      maskedEmail: maskEmail(emailInput),
    });
  };

  app.post('/api/team-auth/verify-credentials', authRateLimiter, handleVerifyCredentials);
  app.post('/api/team-auth/login', authRateLimiter, handleVerifyCredentials);
  app.post('/api/team-auth/request-code', authRateLimiter, handleVerifyCredentials);

  async function verifyGoogleIdTokenWithFallback(
    idToken: string
  ): Promise<{ email?: string; email_verified?: boolean; signInProvider?: string }> {
    const adminApp = getFirebaseAdminApp();
    if (adminApp) {
      try {
        const decoded = await getAdminAuth(adminApp).verifyIdToken(idToken);
        return {
          email: decoded.email,
          email_verified: decoded.email_verified,
          signInProvider: decoded.firebase?.sign_in_provider,
        };
      } catch (adminErr) {
        // Fallback to public Google JWKS verification for environments without ADC credentials
        const parts = idToken.split('.');
        if (parts.length !== 3) throw adminErr;
      }
    }

    const projectId = getFirebaseProjectId();
    if (!projectId) throw new Error('Firebase project not configured');
    const parts = idToken.split('.');
    if (parts.length !== 3) throw new Error('Malformed JWT');
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      iss?: string;
      aud?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      firebase?: {
        sign_in_provider?: string;
      };
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      header.alg !== 'RS256' ||
      !header.kid ||
      payload.aud !== projectId ||
      payload.iss !== `https://securetoken.google.com/${projectId}` ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300
    ) {
      throw new Error('Invalid JWT claims');
    }

    const jwksResp = await fetch(
      'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
    );
    if (!jwksResp.ok) throw new Error('Unable to fetch Google JWKs');
    const jwksBody = (await jwksResp.json()) as { keys?: Array<crypto.JsonWebKey & { kid?: string }> };
    const jwk = (jwksBody.keys || []).find((k) => k.kid === header.kid);
    if (!jwk) throw new Error('Unknown JWT signing key');

    const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    const valid = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${headerB64}.${payloadB64}`),
      publicKey,
      Buffer.from(sigB64, 'base64url')
    );
    if (!valid) throw new Error('Invalid JWT signature');
    return {
      email: payload.email,
      email_verified: payload.email_verified,
      signInProvider: payload.firebase?.sign_in_provider,
    };
  }

  // Step 2 (optional challenge flow): Verify Firebase Google Sign-In ID token
  app.post('/api/team-auth/verify-google', authRateLimiter, async (req, res) => {
    const challengeToken =
      typeof req.body?.challengeToken === 'string' ? req.body.challengeToken.trim() : '';
    const idToken =
      typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';

    if (!challengeToken || !idToken) {
      return res.status(400).json({
        ok: false,
        errorEn: 'Missing verification token. Please sign in again.',
        errorAr: 'بيانات التحقق غير مكتملة. يرجى إعادة تسجيل الدخول.',
      });
    }

    const challenge = verifyTokenPayload<ChallengePayload>(challengeToken);
    if (!challenge || !challenge.email || !challenge.exp || Date.now() > challenge.exp) {
      return res.status(401).json({
        ok: false,
        errorEn: 'Verification session expired. Please sign in again.',
        errorAr: 'انتهت جلسة التحقق. يرجى إعادة تسجيل الدخول.',
      });
    }

    try {
      const decoded = await verifyGoogleIdTokenWithFallback(idToken);
      const googleEmail = (decoded.email || '').trim().toLowerCase();
      const isPasswordProvider = decoded.signInProvider === 'password';

      if (!googleEmail || (decoded.email_verified !== true && !isPasswordProvider)) {
        return res.status(403).json({
          ok: false,
          errorEn: 'Please use a verified Google account.',
          errorAr: 'يرجى استخدام حساب Google موثّق.',
        });
      }

      const config = getTeamConfig();
      const isAllowedGoogle =
        googleEmail === challenge.email ||
        config.authorizedEmails.includes(googleEmail) ||
        DEFAULT_AUTHORIZED_EMAILS.includes(googleEmail);

      if (!isAllowedGoogle) {
        return res.status(403).json({
          ok: false,
          errorEn: `Signed in as ${googleEmail}, which is not authorized for this clinic. Please select ${challenge.email}.`,
          errorAr: `تم تسجيل الدخول بحساب ${googleEmail} وهو غير مصرح له للعيادة. يرجى اختيار ${challenge.email}.`,
        });
      }

      const token = createSessionToken(googleEmail);
      return res.json({
        ok: true,
        token,
        email: googleEmail,
        authorizedEmails: config.authorizedEmails,
        smtpConfigured: true,
      });
    } catch (err) {
      console.error('Google ID token verification failed:', err instanceof Error ? err.message : 'error');
      return res.status(401).json({
        ok: false,
        errorEn: 'Could not verify your Google Sign-In token. Please try again.',
        errorAr: 'تعذر التحقق من تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.',
      });
    }
  });

  // Direct one-step Sign in with Google for authorized clinic accounts
  app.post('/api/team-auth/google-login', authRateLimiter, async (req, res) => {
    const idToken =
      typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';

    if (!idToken) {
      return res.status(400).json({
        ok: false,
        errorEn: 'Missing Google sign-in token.',
        errorAr: 'بيانات تسجيل الدخول عبر Google غير مكتملة.',
      });
    }

    try {
      const decoded = await verifyGoogleIdTokenWithFallback(idToken);
      const googleEmail = (decoded.email || '').trim().toLowerCase();
      const isPasswordProvider = decoded.signInProvider === 'password';

      if (!googleEmail || (decoded.email_verified !== true && !isPasswordProvider)) {
        return res.status(403).json({
          ok: false,
          errorEn: 'Please use a verified Google account.',
          errorAr: 'يرجى استخدام حساب Google موثّق.',
        });
      }

      const config = getTeamConfig();
      const isAuthorized =
        config.authorizedEmails.includes(googleEmail) ||
        DEFAULT_AUTHORIZED_EMAILS.includes(googleEmail);

      if (!isAuthorized) {
        return res.status(403).json({
          ok: false,
          errorEn: `Google account ${googleEmail} is not authorized for Dr. Mario’s clinic calendar.`,
          errorAr: `حساب Google (${googleEmail}) غير مصرح له بالدخول إلى جدول العيادة.`,
        });
      }

      const token = createSessionToken(googleEmail);
      return res.json({
        ok: true,
        token,
        email: googleEmail,
        authorizedEmails: config.authorizedEmails,
        smtpConfigured: true,
      });
    } catch (err) {
      console.error('Direct Google login failed:', err instanceof Error ? err.message : 'error');
      return res.status(401).json({
        ok: false,
        errorEn: 'Could not verify your Google Sign-In token. Please try again.',
        errorAr: 'تعذر التحقق من تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.',
      });
    }
  });

  async function getAuthenticatedSessionOrFirebase(req: express.Request): Promise<ActiveSession | null> {
    const syncSession = getAuthenticatedSession(req);
    if (syncSession) return syncSession;
    const token = extractToken(req);
    if (!token || revokedTokens.has(token) || token.split('.').length !== 3) return null;
    try {
      const decoded = await verifyGoogleIdTokenWithFallback(token);
      const email = (decoded.email || '').trim().toLowerCase();
      const isPasswordProvider = decoded.signInProvider === 'password';
      const config = getTeamConfig();
      if (
        email &&
        (decoded.email_verified === true || isPasswordProvider) &&
        (config.authorizedEmails.includes(email) || DEFAULT_AUTHORIZED_EMAILS.includes(email))
      ) {
        return { email, expiresAt: Date.now() + 60 * 60 * 1000 };
      }
    } catch {
      return null;
    }
    return null;
  }

  // Check active session & team settings
  app.get('/api/team-auth/session', async (req, res) => {
    const session = await getAuthenticatedSessionOrFirebase(req);
    if (!session) {
      return res.status(401).json({ authenticated: false });
    }
    const config = getTeamConfig();
    return res.json({
      authenticated: true,
      email: session.email,
      authorizedEmails: config.authorizedEmails,
      smtpConfigured: Boolean(getFirebaseProjectId()),
    });
  });

  // Assign / update authorized team emails & team password (authenticated team only)
  app.post('/api/team-auth/update-credentials', async (req, res) => {
    const session = await getAuthenticatedSessionOrFirebase(req);
    if (!session) {
      return res.status(401).json({ ok: false, errorEn: 'Unauthorized' });
    }

    const rawEmails: string[] = Array.isArray(req.body?.authorizedEmails)
      ? (req.body.authorizedEmails as unknown[]).map((item) => String(item))
      : typeof req.body?.authorizedEmails === 'string'
      ? req.body.authorizedEmails.split(',')
      : [];

    const validEmails = rawEmails
      .map((e: string) => e.trim().toLowerCase())
      .filter((e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));

    if (validEmails.length === 0) {
      return res.status(400).json({
        ok: false,
        errorEn: 'At least one valid team email address is required.',
        errorAr: 'يجب إدخال بريد إلكتروني واحد صحيح على الأقل للفريق.',
      });
    }

    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';
    if (newPassword && newPassword.length < 6) {
      return res.status(400).json({
        ok: false,
        errorEn: 'Password must be at least 6 characters.',
        errorAr: 'يجب أن تكون كلمة المرور 6 أحرف على الأقل.',
      });
    }

    const updated = saveTeamConfig(validEmails, newPassword || undefined);
    return res.json({
      ok: true,
      authorizedEmails: updated.authorizedEmails,
    });
  });

  app.post('/api/team-auth/logout', (req, res) => {
    const token = extractToken(req);
    if (token) revokedTokens.add(token);
    res.json({ ok: true });
  });

  // =========================================================================
  // Authenticated Clinic Calendar Appointments Persistence
  // =========================================================================
  const CLINIC_APPOINTMENTS_PATH = path.resolve(process.cwd(), '.clinic-appointments.json');
  const VALID_STATUSES = new Set(['confirmed', 'in-clinic', 'in-chair', 'completed', 'cancelled']);
  const VALID_PAYMENT_STATUSES = new Set(['unpaid', 'partial', 'paid']);

  interface ClinicStoreData {
    appointments: Record<string, unknown>[];
    deletedIds: string[];
  }

  function sanitizeClinicAppointment(raw: unknown): Record<string, unknown> | null {
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 128) : '';
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return null;

    const referenceCode = cleanText(obj.referenceCode, 24) || `MA-${id.slice(-4)}`;
    const patientName = cleanText(obj.patientName, 100);
    const patientPhone = cleanText(obj.patientPhone, 30);
    const serviceId = cleanText(obj.serviceId, 60) || 'hollywood-veneers';
    const serviceName = cleanText(obj.serviceName, 160) || 'Dental Consultation';
    const serviceNameAr = cleanText(obj.serviceNameAr, 160) || 'استشارة طبية';
    const dateRaw = cleanText(obj.date, 10);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw)
      ? dateRaw
      : new Date().toISOString().slice(0, 10);
    const timeSlot = cleanText(obj.timeSlot, 60) || '05:00 PM';
    const statusRaw = typeof obj.status === 'string' ? obj.status : 'confirmed';
    const status = VALID_STATUSES.has(statusRaw) ? statusRaw : 'confirmed';
    const preferredLanguage = obj.preferredLanguage === 'en' ? 'en' : 'ar';
    const createdAt = cleanText(obj.createdAt, 40) || new Date().toISOString();

    if (patientName.length < 2 || patientPhone.length < 4) return null;

    const totalCostNum = Number(obj.totalCost);
    const paidAmountNum = Number(obj.paidAmount);
    const totalCost =
      Number.isFinite(totalCostNum) ? Math.min(1000000, Math.max(0, totalCostNum)) : 1500;
    const paidAmount =
      Number.isFinite(paidAmountNum) ? Math.min(1000000, Math.max(0, paidAmountNum)) : 0;
    const payStatusRaw = typeof obj.paymentStatus === 'string' ? obj.paymentStatus : 'unpaid';
    const paymentStatus = VALID_PAYMENT_STATUSES.has(payStatusRaw) ? payStatusRaw : 'unpaid';

    const sanitized: Record<string, unknown> = {
      id,
      referenceCode,
      patientName,
      patientPhone,
      serviceId,
      serviceName,
      serviceNameAr,
      date,
      timeSlot,
      status,
      preferredLanguage,
      createdAt,
      isVip: Boolean(obj.isVip),
      totalCost,
      paidAmount,
      paymentStatus,
    };

    const patientEmail = cleanText(obj.patientEmail, 120);
    if (patientEmail) sanitized.patientEmail = patientEmail;
    const preferredDay = cleanText(obj.preferredDay, 120);
    if (preferredDay) sanitized.preferredDay = preferredDay;
    const notes = cleanText(obj.notes, 500);
    if (notes) sanitized.notes = notes;

    return sanitized;
  }

  function readClinicStore(): ClinicStoreData {
    try {
      if (!fs.existsSync(CLINIC_APPOINTMENTS_PATH)) {
        return { appointments: [], deletedIds: [] };
      }
      const raw = fs.readFileSync(CLINIC_APPOINTMENTS_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ClinicStoreData>;
      const appointments = Array.isArray(parsed.appointments)
        ? parsed.appointments
            .map(sanitizeClinicAppointment)
            .filter((item): item is Record<string, unknown> => item !== null)
        : [];
      const deletedIds = Array.isArray(parsed.deletedIds)
        ? parsed.deletedIds
            .map((id) => String(id).trim())
            .filter((id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id))
        : [];
      return { appointments, deletedIds };
    } catch {
      return { appointments: [], deletedIds: [] };
    }
  }

  function writeClinicStore(data: ClinicStoreData) {
    fs.writeFileSync(CLINIC_APPOINTMENTS_PATH, JSON.stringify(data, null, 2), {
      encoding: 'utf-8',
      mode: 0o600,
    });
  }

  app.get('/api/clinic/appointments', async (req, res) => {
    const session = await getAuthenticatedSessionOrFirebase(req);
    if (!session) {
      return res.status(401).json({ ok: false, errorEn: 'Unauthorized' });
    }
    const store = readClinicStore();
    return res.json({
      ok: true,
      appointments: store.appointments,
      deletedIds: store.deletedIds,
    });
  });

  app.post('/api/clinic/appointments/upsert', async (req, res) => {
    const session = await getAuthenticatedSessionOrFirebase(req);
    if (!session) {
      return res.status(401).json({ ok: false, errorEn: 'Unauthorized' });
    }
    const sanitized = sanitizeClinicAppointment(req.body?.appointment);
    if (!sanitized) {
      return res.status(400).json({ ok: false, errorEn: 'Invalid appointment payload' });
    }
    const store = readClinicStore();
    const aptId = String(sanitized.id);
    const nextAppointments = [
      sanitized,
      ...store.appointments.filter((item) => String(item.id) !== aptId),
    ];
    const nextDeletedIds = store.deletedIds.filter((id) => id !== aptId);
    writeClinicStore({ appointments: nextAppointments, deletedIds: nextDeletedIds });
    return res.json({ ok: true, appointment: sanitized });
  });

  app.delete('/api/clinic/appointments/:id', async (req, res) => {
    const session = await getAuthenticatedSessionOrFirebase(req);
    if (!session) {
      return res.status(401).json({ ok: false, errorEn: 'Unauthorized' });
    }
    const aptId = String(req.params.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(aptId)) {
      return res.status(400).json({ ok: false, errorEn: 'Invalid appointment id' });
    }
    const store = readClinicStore();
    const nextAppointments = store.appointments.filter((item) => String(item.id) !== aptId);
    const nextDeletedIds = Array.from(new Set([...store.deletedIds, aptId]));
    writeClinicStore({ appointments: nextAppointments, deletedIds: nextDeletedIds });
    return res.json({ ok: true });
  });

  // Check if automatic server-side WhatsApp notification API is configured
  app.get('/api/bookings/whatsapp-status', (_req, res) => {
    const cloudToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    const hasCloudApi = Boolean(
      cloudToken &&
        cloudToken !== 'MY_WHATSAPP_CLOUD_TOKEN' &&
        phoneNumberId &&
        /^\d+$/.test(phoneNumberId)
    );
    const callMeBotKey = process.env.CALLMEBOT_API_KEY?.trim();
    const hasCallMeBot = Boolean(callMeBotKey && callMeBotKey !== 'MY_CALLMEBOT_API_KEY');
    res.json({ configured: hasCloudApi || hasCallMeBot });
  });

  // Dispatch automatic WhatsApp notification to Dr. Mario (201118628855) when configured
  app.post('/api/bookings/notify-whatsapp', whatsappRateLimiter, async (req, res) => {
    const apt = req.body?.appointment as Record<string, unknown> | undefined;
    const referenceCode = cleanText(apt?.referenceCode, 24);
    const patientName = cleanText(apt?.patientName, 100);
    const patientPhone = cleanText(apt?.patientPhone, 30);
    const serviceName = cleanText(apt?.serviceName, 120);
    const date = cleanText(apt?.date, 20);
    const timeSlot = cleanText(apt?.timeSlot, 40);
    const preferredDay = cleanText(apt?.preferredDay, 80);

    if (
      !patientName ||
      patientName.length < 2 ||
      !patientPhone ||
      patientPhone.length < 6 ||
      !/^MA-\d{4,8}$/.test(referenceCode)
    ) {
      return res.status(400).json({ sent: false, error: 'Invalid appointment payload' });
    }

    const clinicPhone = '201118628855';
    const messageText = [
      `New Clinic Booking (${referenceCode})`,
      `Patient: ${patientName}`,
      `Phone: ${patientPhone}`,
      serviceName ? `Service: ${serviceName}` : '',
      date || timeSlot ? `Date: ${date} · ${timeSlot}` : '',
      preferredDay ? `Preferred: ${preferredDay}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const cloudToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    if (
      cloudToken &&
      cloudToken !== 'MY_WHATSAPP_CLOUD_TOKEN' &&
      phoneNumberId &&
      /^\d+$/.test(phoneNumberId)
    ) {
      try {
        const resp = await fetch(
          `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${cloudToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: clinicPhone,
              type: 'text',
              text: { body: messageText },
            }),
          }
        );
        if (resp.ok) {
          return res.json({ sent: true, provider: 'whatsapp_cloud' });
        }
      } catch (err) {
        console.error('WhatsApp Cloud API send failed:', err instanceof Error ? err.message : 'error');
      }
    }

    const callMeBotKey = process.env.CALLMEBOT_API_KEY?.trim();
    if (callMeBotKey && callMeBotKey !== 'MY_CALLMEBOT_API_KEY') {
      try {
        const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
          '+' + clinicPhone
        )}&text=${encodeURIComponent(messageText)}&apikey=${encodeURIComponent(callMeBotKey)}`;
        const resp = await fetch(url);
        if (resp.ok) {
          return res.json({ sent: true, provider: 'callmebot' });
        }
      } catch (err) {
        console.error('CallMeBot WhatsApp send failed:', err instanceof Error ? err.message : 'error');
      }
    }

    return res.json({ sent: false });
  });

  // Vite middleware in dev or static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      ['/Dr-Mario-Ayoub/assets', '/assets'],
      express.static(path.join(distDir, 'assets'), {
        maxAge: '7d',
        immutable: true,
      })
    );
    app.get(['/Dr-Mario-Ayoub/version.json', '/version.json'], (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'version.json'));
    });
    const staticMiddleware = express.static(distDir, {
      maxAge: 0,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('version.json')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      },
    });
    app.use('/Dr-Mario-Ayoub', staticMiddleware);
    app.use(staticMiddleware);
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dr. Mario Clinic server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
