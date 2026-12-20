import firebaseConfig from '../../firebase-applet-config.json';

interface CloudflareEnv {
  SESSION_SECRET?: string;
  CLINIC_TEAM_EMAIL?: string;
  CLINIC_TEAM_EMAILS?: string;
  CLINIC_EMAIL?: string;
  TEAM_EMAIL?: string;
  ADMIN_EMAIL?: string;
  EMAIL?: string;
  Email?: string;
  email?: string;
  LOGIN_EMAIL?: string;
  AUTH_EMAIL?: string;
  PORTAL_EMAIL?: string;
  CLINIC_TEAM_PASSWORD?: string;
  CLINIC_PASSWORD?: string;
  TEAM_PASSWORD?: string;
  ADMIN_PASSWORD?: string;
  LOGIN_PASSWORD?: string;
  AUTH_PASSWORD?: string;
  PORTAL_PASSWORD?: string;
  PASSWORD?: string;
  Password?: string;
  password?: string;
  PASS?: string;
  Pass?: string;
  pass?: string;
  WHATSAPP_CLOUD_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  CALLMEBOT_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: CloudflareEnv;
  params: { path?: string | string[] };
}

interface JwkCache {
  keys: Record<string, JsonWebKey>;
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

const ASSIGNED_TEAM_EMAIL = 'drmarioayoub@gmail.com';
const OWNER_ADMIN_EMAIL = 'saqqaratoursllc@gmail.com';
const DEFAULT_AUTHORIZED_EMAILS = [ASSIGNED_TEAM_EMAIL, OWNER_ADMIN_EMAIL];

let jwkCache: JwkCache | null = null;
let runtimeFallbackKey: Uint8Array | null = null;

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  });
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return new Uint8Array(digest);
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

async function getHmacKey(env: CloudflareEnv): Promise<CryptoKey> {
  let secretBytes: Uint8Array;
  const envSecret = env.SESSION_SECRET?.trim();
  const teamPass = env.CLINIC_TEAM_PASSWORD?.trim();
  const hasTeamPass = Boolean(teamPass && teamPass !== 'MY_TEAM_PASSWORD');
  if (envSecret && envSecret !== 'MY_SESSION_SECRET' && envSecret.length >= 16) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(envSecret));
    secretBytes = new Uint8Array(hash);
  } else if (hasTeamPass && teamPass) {
    const projectId = firebaseConfig.projectId?.trim() || 'clinic-portal';
    const hash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(`clinic-session:${projectId}:${teamPass}`)
    );
    secretBytes = new Uint8Array(hash);
  } else {
    if (!runtimeFallbackKey) {
      runtimeFallbackKey = crypto.getRandomValues(new Uint8Array(32));
    }
    secretBytes = runtimeFallbackKey;
  }
  return crypto.subtle.importKey(
    'raw',
    secretBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function signTokenPayload(payload: object, env: CloudflareEnv): Promise<string> {
  const encoded = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await getHmacKey(env);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encoded));
  return `${encoded}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifyTokenPayload<T>(token: string, env: CloudflareEnv): Promise<T | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const key = await getHmacKey(env);
    const sigBytes = base64UrlDecode(sig);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      new TextEncoder().encode(encoded)
    );
    if (!valid) return null;
    const json = new TextDecoder().decode(base64UrlDecode(encoded));
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

function getFirstCfSecret(env: CloudflareEnv, ...keys: (keyof CloudflareEnv)[]): string | null {
  for (const key of keys) {
    const val = env[key]?.trim();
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

function getCfPasswordSecret(env: CloudflareEnv): string | null {
  return getFirstCfSecret(
    env,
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

function getAuthorizedEmails(env: CloudflareEnv): string[] {
  const combined = [
    getFirstCfSecret(
      env,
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
    env.CLINIC_TEAM_EMAILS?.trim(),
  ]
    .filter(Boolean)
    .join(',');
  if (!combined) return DEFAULT_AUTHORIZED_EMAILS;
  const parsed = combined
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  return parsed.length > 0 ? Array.from(new Set(parsed)) : DEFAULT_AUTHORIZED_EMAILS;
}

async function getGoogleJwks(): Promise<Record<string, JsonWebKey>> {
  if (jwkCache && Date.now() < jwkCache.expiresAt) {
    return jwkCache.keys;
  }
  const resp = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error(`Failed to fetch Google JWKs (${resp.status})`);
  }
  const body = (await resp.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
  const map: Record<string, JsonWebKey> = {};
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
    new TextDecoder().decode(base64UrlDecode(headerB64))
  ) as FirebaseJwtHeader;
  const payload = JSON.parse(
    new TextDecoder().decode(base64UrlDecode(payloadB64))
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

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const sigBytes = base64UrlDecode(sigB64);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    sigBytes.buffer as ArrayBuffer,
    signingInput
  );

  if (!valid) {
    throw new Error('Invalid JWT signature');
  }

  return payload;
}

function extractBearerToken(request: Request): string | null {
  const header = request.headers.get('Authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (request.method === 'GET' && pathname === '/api/team-auth/status') {
    const expectedPass = getCfPasswordSecret(env);
    const passwordConfigured = Boolean(expectedPass);
    return jsonResponse({
      passwordConfigured,
      canClaimPassword: false,
      googleAuthConfigured: true,
    });
  }

  if (
    request.method === 'POST' &&
    (pathname === '/api/team-auth/verify-credentials' ||
      pathname === '/api/team-auth/login' ||
      pathname === '/api/team-auth/request-code')
  ) {
    const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
    const emailInput = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const passwordInput = typeof body.password === 'string' ? body.password : '';
    const authorizedEmails = getAuthorizedEmails(env);

    const expectedPass = getCfPasswordSecret(env);
    if (!expectedPass) {
      return jsonResponse(
        {
          ok: false,
          needsSecretsConfig: true,
          needsFirebaseEmailFallback: true,
          errorEn: 'Use Sign in with Google or set CLINIC_TEAM_EMAIL & CLINIC_TEAM_PASSWORD in environment secrets.',
          errorAr: 'استخدم الدخول عبر Google أو قم بضبط CLINIC_TEAM_EMAIL و CLINIC_TEAM_PASSWORD في إعدادات الأسرار.',
        },
        503
      );
    }

    const emailAllowed = Boolean(emailInput && authorizedEmails.includes(emailInput));
    const expectedHash = await sha256Bytes(expectedPass);
    const inputHash = await sha256Bytes(passwordInput);
    const trimmedHash = await sha256Bytes(passwordInput.trim());

    if (
      !emailAllowed ||
      (!timingSafeEqualBytes(inputHash, expectedHash) && !timingSafeEqualBytes(trimmedHash, expectedHash))
    ) {
      return jsonResponse(
        {
          ok: false,
          errorEn: 'Invalid clinic email or password.',
          errorAr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
        },
        401
      );
    }

    const token = await signTokenPayload(
      {
        email: emailInput,
        exp: Date.now() + 4 * 60 * 60 * 1000,
        nonce: base64UrlEncode(crypto.getRandomValues(new Uint8Array(16))),
      },
      env
    );

    return jsonResponse({
      ok: true,
      token,
      email: emailInput,
      authorizedEmails,
      maskedEmail: maskEmail(emailInput),
    });
  }

  if (request.method === 'POST' && pathname === '/api/team-auth/verify-google') {
    const body = (await request.json().catch(() => ({}))) as {
      challengeToken?: string;
      idToken?: string;
    };
    const challengeToken = typeof body.challengeToken === 'string' ? body.challengeToken.trim() : '';
    const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';

    if (!challengeToken || !idToken) {
      return jsonResponse(
        {
          ok: false,
          errorEn: 'Missing verification token. Please sign in again.',
          errorAr: 'بيانات التحقق غير مكتملة. يرجى إعادة تسجيل الدخول.',
        },
        400
      );
    }

    const challenge = await verifyTokenPayload<{ email?: string; exp?: number }>(challengeToken, env);
    if (!challenge || !challenge.email || !challenge.exp || Date.now() > challenge.exp) {
      return jsonResponse(
        {
          ok: false,
          errorEn: 'Verification session expired. Please sign in again.',
          errorAr: 'انتهت جلسة التحقق. يرجى إعادة تسجيل الدخول.',
        },
        401
      );
    }

    try {
      const decoded = await verifyFirebaseIdToken(idToken);
      const googleEmail = (decoded.email || '').trim().toLowerCase();
      const isPasswordProvider = decoded.firebase?.sign_in_provider === 'password';

      if (!googleEmail || (decoded.email_verified !== true && !isPasswordProvider)) {
        return jsonResponse(
          {
            ok: false,
            errorEn: 'Please use a verified Google account.',
            errorAr: 'يرجى استخدام حساب Google موثّق.',
          },
          403
        );
      }

      const authorizedEmails = getAuthorizedEmails(env);
      const isAllowed =
        googleEmail === challenge.email ||
        authorizedEmails.includes(googleEmail) ||
        DEFAULT_AUTHORIZED_EMAILS.includes(googleEmail);

      if (!isAllowed) {
        return jsonResponse(
          {
            ok: false,
            errorEn: `Signed in as ${googleEmail}, which is not authorized for this clinic.`,
            errorAr: `تم تسجيل الدخول بحساب ${googleEmail} وهو غير مصرح له للعيادة.`,
          },
          403
        );
      }

      const token = await signTokenPayload(
        {
          email: googleEmail,
          exp: Date.now() + 12 * 60 * 60 * 1000,
          nonce: base64UrlEncode(crypto.getRandomValues(new Uint8Array(12))),
        },
        env
      );

      return jsonResponse({
        ok: true,
        token,
        email: googleEmail,
        authorizedEmails,
        smtpConfigured: true,
      });
    } catch {
      return jsonResponse(
        {
          ok: false,
          errorEn: 'Could not verify your Google Sign-In token. Please try again.',
          errorAr: 'تعذر التحقق من تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.',
        },
        401
      );
    }
  }

  if (request.method === 'POST' && pathname === '/api/team-auth/google-login') {
    const body = (await request.json().catch(() => ({}))) as { idToken?: string };
    const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';

    if (!idToken) {
      return jsonResponse(
        {
          ok: false,
          errorEn: 'Missing Google sign-in token.',
          errorAr: 'بيانات تسجيل الدخول عبر Google غير مكتملة.',
        },
        400
      );
    }

    try {
      const decoded = await verifyFirebaseIdToken(idToken);
      const googleEmail = (decoded.email || '').trim().toLowerCase();
      const isPasswordProvider = decoded.firebase?.sign_in_provider === 'password';

      if (!googleEmail || (decoded.email_verified !== true && !isPasswordProvider)) {
        return jsonResponse(
          {
            ok: false,
            errorEn: 'Please use a verified Google account.',
            errorAr: 'يرجى استخدام حساب Google موثّق.',
          },
          403
        );
      }

      const authorizedEmails = getAuthorizedEmails(env);
      const isAuthorized =
        authorizedEmails.includes(googleEmail) || DEFAULT_AUTHORIZED_EMAILS.includes(googleEmail);

      if (!isAuthorized) {
        return jsonResponse(
          {
            ok: false,
            errorEn: `Google account ${googleEmail} is not authorized for Dr. Mario’s clinic calendar.`,
            errorAr: `حساب Google (${googleEmail}) غير مصرح له بالدخول إلى جدول العيادة.`,
          },
          403
        );
      }

      const token = await signTokenPayload(
        {
          email: googleEmail,
          exp: Date.now() + 12 * 60 * 60 * 1000,
          nonce: base64UrlEncode(crypto.getRandomValues(new Uint8Array(12))),
        },
        env
      );

      return jsonResponse({
        ok: true,
        token,
        email: googleEmail,
        authorizedEmails,
        smtpConfigured: true,
      });
    } catch {
      return jsonResponse(
        {
          ok: false,
          errorEn: 'Could not verify your Google Sign-In token. Please try again.',
          errorAr: 'تعذر التحقق من تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.',
        },
        401
      );
    }
  }

  async function verifyBearerSession(token: string | null): Promise<{ email: string; exp: number } | null> {
    if (!token) return null;
    const payload = await verifyTokenPayload<{ email?: string; exp?: number }>(token, env);
    if (payload && payload.email && payload.exp && Date.now() <= payload.exp) {
      return { email: payload.email, exp: payload.exp };
    }
    if (token.split('.').length === 3) {
      try {
        const fb = await verifyFirebaseIdToken(token);
        const email = (fb.email || '').trim().toLowerCase();
        const isPasswordProvider = fb.firebase?.sign_in_provider === 'password';
        const authorizedEmails = getAuthorizedEmails(env);
        if (
          email &&
          (fb.email_verified === true || isPasswordProvider) &&
          (authorizedEmails.includes(email) || DEFAULT_AUTHORIZED_EMAILS.includes(email))
        ) {
          return { email, exp: (fb.exp || Math.floor(Date.now() / 1000) + 3600) * 1000 };
        }
      } catch {
        return null;
      }
    }
    return null;
  }

  if (request.method === 'GET' && pathname === '/api/team-auth/session') {
    const payload = await verifyBearerSession(extractBearerToken(request));
    if (!payload) {
      return jsonResponse({ authenticated: false }, 401);
    }
    return jsonResponse({
      authenticated: true,
      email: payload.email,
      authorizedEmails: getAuthorizedEmails(env),
      smtpConfigured: true,
    });
  }

  if (request.method === 'POST' && pathname === '/api/team-auth/logout') {
    return jsonResponse({ ok: true });
  }

  if (pathname.startsWith('/api/clinic/appointments')) {
    const payload = await verifyBearerSession(extractBearerToken(request));
    if (!payload) {
      return jsonResponse({ ok: false, errorEn: 'Unauthorized' }, 401);
    }
    if (request.method === 'GET' && pathname === '/api/clinic/appointments') {
      return jsonResponse({ ok: true, appointments: [], deletedIds: [], storage: 'cloud' });
    }
    if (request.method === 'POST' && pathname === '/api/clinic/appointments/upsert') {
      return jsonResponse({ ok: true, storage: 'cloud' });
    }
    if (request.method === 'DELETE') {
      return jsonResponse({ ok: true, storage: 'cloud' });
    }
  }

  if (request.method === 'GET' && pathname === '/api/bookings/whatsapp-status') {
    const cloudToken = env.WHATSAPP_CLOUD_TOKEN?.trim();
    const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    const hasCloudApi = Boolean(
      cloudToken &&
        cloudToken !== 'MY_WHATSAPP_CLOUD_TOKEN' &&
        phoneNumberId &&
        /^\d+$/.test(phoneNumberId)
    );
    const callMeBotKey = env.CALLMEBOT_API_KEY?.trim();
    const hasCallMeBot = Boolean(callMeBotKey && callMeBotKey !== 'MY_CALLMEBOT_API_KEY');
    return jsonResponse({ configured: hasCloudApi || hasCallMeBot });
  }

  if (request.method === 'POST' && pathname === '/api/bookings/notify-whatsapp') {
    const body = (await request.json().catch(() => ({}))) as {
      appointment?: Record<string, unknown>;
    };
    const apt = body.appointment;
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
      return jsonResponse({ sent: false, error: 'Invalid appointment payload' }, 400);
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

    const cloudToken = env.WHATSAPP_CLOUD_TOKEN?.trim();
    const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();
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
          return jsonResponse({ sent: true, provider: 'whatsapp_cloud' });
        }
      } catch {
        // Fallback below
      }
    }

    const callMeBotKey = env.CALLMEBOT_API_KEY?.trim();
    if (callMeBotKey && callMeBotKey !== 'MY_CALLMEBOT_API_KEY') {
      try {
        const apiUrl = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
          '+' + clinicPhone
        )}&text=${encodeURIComponent(messageText)}&apikey=${encodeURIComponent(callMeBotKey)}`;
        const resp = await fetch(apiUrl);
        if (resp.ok) {
          return jsonResponse({ sent: true, provider: 'callmebot' });
        }
      } catch {
        // Ignore error
      }
    }

    return jsonResponse({ sent: false });
  }

  return jsonResponse({ error: 'Not found' }, 404);
}
