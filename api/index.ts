import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import firebaseConfig from '../firebase-applet-config.json';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[]>;
}

interface JwkCache {
  keys: Record<string, crypto.JsonWebKey>;
  expiresAt: number;
}

interface FirebaseJwtHeader {
  alg?: string;
  kid?: string;
}

interface FirebaseJwtPayload {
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
}

interface SessionPayload {
  email: string;
  exp: number;
  nonce?: string;
}

const ASSIGNED_TEAM_EMAIL = 'drmarioayoub@gmail.com';
const OWNER_ADMIN_EMAIL = 'saqqaratoursllc@gmail.com';
const DEFAULT_AUTHORIZED_EMAILS = [ASSIGNED_TEAM_EMAIL, OWNER_ADMIN_EMAIL];

let jwkCache: JwkCache | null = null;

function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    if (chunks.reduce((sum, b) => sum + b.length, 0) > 32 * 1024) {
      break;
    }
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf-8')) as Record<string, unknown>;
  } catch {
    return {};
  }
}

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

function getAuthorizedEmails(): string[] {
  const single = getFirstEnvSecret(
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
  );
  const multi = getFirstEnvSecret('CLINIC_TEAM_EMAILS');
  const combined = [single, multi].filter(Boolean).join(',');
  if (!combined) return DEFAULT_AUTHORIZED_EMAILS;
  const parsed = combined
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  return parsed.length > 0 ? Array.from(new Set(parsed)) : DEFAULT_AUTHORIZED_EMAILS;
}

function getTeamPassword(): string | null {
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

function getDeterministicSigningKey(): Buffer | null {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret !== 'MY_SESSION_SECRET' && envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  const teamPass = getTeamPassword();
  if (teamPass) {
    const projectId = firebaseConfig.projectId?.trim() || 'clinic-portal';
    return crypto
      .createHash('sha256')
      .update(`clinic-session:${projectId}:${teamPass}`)
      .digest();
  }
  return null;
}

function signHmacToken(payload: SessionPayload): string | null {
  const key = getDeterministicSigningKey();
  if (!key) return null;
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', key).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyHmacToken(token: string): SessionPayload | null {
  const key = getDeterministicSigningKey();
  if (!key) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', key).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed || typeof parsed.email !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function extractBearerToken(req: VercelRequest): string | null {
  const header = req.headers.authorization;
  const authStr = Array.isArray(header) ? header[0] : header;
  if (!authStr || !authStr.startsWith('Bearer ')) return null;
  return authStr.slice(7).trim();
}

async function getGoogleJwks(): Promise<Record<string, crypto.JsonWebKey>> {
  if (jwkCache && Date.now() < jwkCache.expiresAt) {
    return jwkCache.keys;
  }
  const resp = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error(`Failed to fetch Google JWKs (${resp.status})`);
  }
  const body = (await resp.json()) as { keys?: Array<crypto.JsonWebKey & { kid?: string }> };
  const map: Record<string, crypto.JsonWebKey> = {};
  for (const key of body.keys || []) {
    if (key.kid) map[key.kid] = key;
  }
  jwkCache = { keys: map, expiresAt: Date.now() + 60 * 60 * 1000 };
  return map;
}

async function verifyFirebaseIdToken(idToken: string): Promise<FirebaseJwtPayload> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed JWT');
  const [headerB64, payloadB64, sigB64] = parts;

  const header = JSON.parse(
    Buffer.from(headerB64, 'base64url').toString('utf-8')
  ) as FirebaseJwtHeader;
  const payload = JSON.parse(
    Buffer.from(payloadB64, 'base64url').toString('utf-8')
  ) as FirebaseJwtPayload;

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid JWT algorithm or key id');
  }

  const projectId = firebaseConfig.projectId?.trim();
  const nowSec = Math.floor(Date.now() / 1000);

  if (
    !projectId ||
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

  const jwks = await getGoogleJwks();
  const jwk = jwks[header.kid];
  if (!jwk) {
    throw new Error('Unknown signing key');
  }

  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const valid = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${headerB64}.${payloadB64}`),
    publicKey,
    Buffer.from(sigB64, 'base64url')
  );
  if (!valid) {
    throw new Error('Invalid JWT signature');
  }

  return payload;
}

async function verifyAuthorizedBearer(token: string | null): Promise<SessionPayload | null> {
  if (!token) return null;

  const hmacPayload = verifyHmacToken(token);
  if (hmacPayload) return hmacPayload;

  if (token.split('.').length === 3) {
    try {
      const fbPayload = await verifyFirebaseIdToken(token);
      const email = (fbPayload.email || '').trim().toLowerCase();
      const authorizedEmails = getAuthorizedEmails();
      const isPasswordProvider = fbPayload.firebase?.sign_in_provider === 'password';
      if (
        email &&
        (fbPayload.email_verified === true || isPasswordProvider) &&
        (authorizedEmails.includes(email) || DEFAULT_AUTHORIZED_EMAILS.includes(email))
      ) {
        return {
          email,
          exp: (fbPayload.exp || Math.floor(Date.now() / 1000) + 3600) * 1000,
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  const host = req.headers.host || 'localhost';
  const reqUrl = new URL(req.url || '/', `https://${host}`);
  const routeParam = reqUrl.searchParams.get('route') || (typeof req.query?.route === 'string' ? req.query.route : '');
  const pathname = routeParam ? `/api/${routeParam.replace(/^\/+/, '')}` : reqUrl.pathname;
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'GET' && pathname === '/api/team-auth/status') {
    const passwordConfigured = Boolean(getTeamPassword());
    return sendJson(res, 200, {
      passwordConfigured,
      canClaimPassword: false,
      googleAuthConfigured: true,
    });
  }

  if (
    method === 'POST' &&
    (pathname === '/api/team-auth/verify-credentials' ||
      pathname === '/api/team-auth/login' ||
      pathname === '/api/team-auth/request-code')
  ) {
    const body = await readJsonBody(req);
    const emailInput = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const passwordInput = typeof body.password === 'string' ? body.password : '';
    const authorizedEmails = getAuthorizedEmails();

    const expectedPass = getTeamPassword();
    if (!expectedPass) {
      return sendJson(res, 503, {
        ok: false,
        needsSecretsConfig: true,
        needsFirebaseEmailFallback: true,
        errorEn:
          'Clinic credentials are not configured in server Secrets yet. Set CLINIC_TEAM_EMAIL and CLINIC_TEAM_PASSWORD in environment variables, or sign in with Google.',
        errorAr:
          'لم يتم ضبط البريد وكلمة المرور في إعدادات الأسرار بعد. أضفهما في إعدادات الخادم أو سجّل الدخول بحساب Google.',
      });
    }

    const emailAllowed = Boolean(emailInput && authorizedEmails.includes(emailInput));
    const matches =
      timingSafeCompareStrings(passwordInput, expectedPass) ||
      timingSafeCompareStrings(passwordInput.trim(), expectedPass);

    if (!emailAllowed || !matches) {
      return sendJson(res, 401, {
        ok: false,
        errorEn: 'Invalid clinic email or password.',
        errorAr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      });
    }

    const token = signHmacToken({
      email: emailInput,
      exp: Date.now() + 4 * 60 * 60 * 1000,
      nonce: crypto.randomBytes(16).toString('hex'),
    });

    if (!token) {
      return sendJson(res, 500, {
        ok: false,
        errorEn: 'Session signing is not configured.',
        errorAr: 'إعدادات جلسة الدخول غير مكتملة.',
      });
    }

    return sendJson(res, 200, {
      ok: true,
      token,
      email: emailInput,
      authorizedEmails,
      maskedEmail: maskEmail(emailInput),
    });
  }

  if (method === 'POST' && (pathname === '/api/team-auth/google-login' || pathname === '/api/team-auth/verify-google')) {
    const body = await readJsonBody(req);
    const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';

    if (!idToken) {
      return sendJson(res, 400, {
        ok: false,
        errorEn: 'Missing Google sign-in token.',
        errorAr: 'بيانات تسجيل الدخول غير مكتملة.',
      });
    }

    try {
      const decoded = await verifyFirebaseIdToken(idToken);
      const authEmail = (decoded.email || '').trim().toLowerCase();
      const isPasswordProvider = decoded.firebase?.sign_in_provider === 'password';

      if (!authEmail || (decoded.email_verified !== true && !isPasswordProvider)) {
        return sendJson(res, 403, {
          ok: false,
          errorEn: 'Please use a verified Google account.',
          errorAr: 'يرجى استخدام حساب Google موثّق.',
        });
      }

      const authorizedEmails = getAuthorizedEmails();
      const isAuthorized =
        authorizedEmails.includes(authEmail) || DEFAULT_AUTHORIZED_EMAILS.includes(authEmail);

      if (!isAuthorized) {
        return sendJson(res, 403, {
          ok: false,
          errorEn: `Account ${authEmail} is not authorized for Dr. Mario’s clinic calendar.`,
          errorAr: `الحساب (${authEmail}) غير مصرح له بالدخول إلى جدول العيادة.`,
        });
      }

      const signedToken =
        signHmacToken({
          email: authEmail,
          exp: Date.now() + 4 * 60 * 60 * 1000,
          nonce: crypto.randomBytes(16).toString('hex'),
        }) || idToken;

      return sendJson(res, 200, {
        ok: true,
        token: signedToken,
        email: authEmail,
        authorizedEmails,
        smtpConfigured: true,
      });
    } catch {
      return sendJson(res, 401, {
        ok: false,
        errorEn: 'Could not verify your sign-in token. Please try again.',
        errorAr: 'تعذر التحقق من تسجيل الدخول. يرجى المحاولة مرة أخرى.',
      });
    }
  }

  if (method === 'GET' && pathname === '/api/team-auth/session') {
    const session = await verifyAuthorizedBearer(extractBearerToken(req));
    if (!session) {
      return sendJson(res, 401, { authenticated: false });
    }
    return sendJson(res, 200, {
      authenticated: true,
      email: session.email,
      authorizedEmails: getAuthorizedEmails(),
      smtpConfigured: true,
    });
  }

  if (method === 'POST' && pathname === '/api/team-auth/logout') {
    return sendJson(res, 200, { ok: true });
  }

  if (pathname.startsWith('/api/clinic/appointments')) {
    const session = await verifyAuthorizedBearer(extractBearerToken(req));
    if (!session) {
      return sendJson(res, 401, { ok: false, errorEn: 'Unauthorized' });
    }
    if (method === 'GET' && pathname === '/api/clinic/appointments') {
      return sendJson(res, 200, { ok: true, appointments: [], deletedIds: [], storage: 'cloud' });
    }
    if (method === 'POST' && pathname === '/api/clinic/appointments/upsert') {
      return sendJson(res, 200, { ok: true, storage: 'cloud' });
    }
    if (method === 'DELETE') {
      return sendJson(res, 200, { ok: true, storage: 'cloud' });
    }
  }

  if (method === 'GET' && pathname === '/api/bookings/whatsapp-status') {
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
    return sendJson(res, 200, { configured: hasCloudApi || hasCallMeBot });
  }

  if (method === 'POST' && pathname === '/api/bookings/notify-whatsapp') {
    const body = await readJsonBody(req);
    const apt = body.appointment as Record<string, unknown> | undefined;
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
      return sendJson(res, 400, { sent: false, error: 'Invalid appointment payload' });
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
        const resp = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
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
        });
        if (resp.ok) {
          return sendJson(res, 200, { sent: true, provider: 'whatsapp_cloud' });
        }
      } catch {
        // Fallback below
      }
    }

    const callMeBotKey = process.env.CALLMEBOT_API_KEY?.trim();
    if (callMeBotKey && callMeBotKey !== 'MY_CALLMEBOT_API_KEY') {
      try {
        const apiUrl = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
          '+' + clinicPhone
        )}&text=${encodeURIComponent(messageText)}&apikey=${encodeURIComponent(callMeBotKey)}`;
        const resp = await fetch(apiUrl);
        if (resp.ok) {
          return sendJson(res, 200, { sent: true, provider: 'callmebot' });
        }
      } catch {
        // Ignore error
      }
    }

    return sendJson(res, 200, { sent: false });
  }

  return sendJson(res, 404, { error: 'Not found' });
}
