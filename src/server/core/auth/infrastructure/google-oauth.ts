import type { Env } from '../../../env';

const GOOGLE_AUTHORIZATION_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/certs';
const OAUTH_COOKIE_MAX_AGE = 600;
const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

type OAuthTransaction = {
  state: string;
  nonce: string;
  verifier: string;
  returnTo: string;
};

type GoogleProfile = {
  subject: string;
  email: string;
  name: string;
  image: string | null;
};

type AccountRow = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isActive: number;
};

type SessionRow = {
  id: string;
  createdAt: number;
  expiresAt: number;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  appRole: string;
  isActive: number;
  userAgent: string | null;
};

type GoogleJwk = JsonWebKey & {
  kid?: string;
  alg?: string;
  use?: string;
};

type GoogleJwksCache = {
  expiresAt: number;
  keys: GoogleJwk[];
};

let googleJwksCache: GoogleJwksCache | null = null;

const encoder = new TextEncoder();

function appOrigin(env: Env): URL {
  const url = new URL(env.APP_ORIGIN);
  if (url.pathname !== '/' || url.search || url.hash) {
    throw new Error('APP_ORIGIN must be an origin without a path');
  }
  return new URL(url.origin);
}

function isSecure(env: Env): boolean {
  return appOrigin(env).protocol === 'https:';
}

function cookieName(env: Env, purpose: 'oauth' | 'session'): string {
  const prefix = isSecure(env) ? '__Host-' : '';
  return purpose === 'oauth' ? `${prefix}baytna_oauth` : `${prefix}baytna_session`;
}

function cookieOptions(env: Env, maxAge: number): string {
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isSecure(env) ? '; Secure' : ''}`;
}

export function createOAuthStateCookie(env: Env, transaction: OAuthTransaction): string {
  const value = base64UrlEncode(encoder.encode(JSON.stringify(transaction)));
  return `${cookieName(env, 'oauth')}=${value}; ${cookieOptions(env, OAUTH_COOKIE_MAX_AGE)}`;
}

export function clearOAuthStateCookie(env: Env): string {
  return `${cookieName(env, 'oauth')}=; ${cookieOptions(env, 0)}`;
}

export function createSessionCookie(env: Env, token: string): string {
  return `${cookieName(env, 'session')}=${token}; ${cookieOptions(env, SESSION_MAX_AGE)}`;
}

export function clearSessionCookie(env: Env): string {
  return `${cookieName(env, 'session')}=; ${cookieOptions(env, 0)}`;
}

function base64UrlEncode(value: Uint8Array): string {
  let binary = '';
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

function randomToken(): string {
  return base64UrlEncode(crypto.getRandomValues(new Uint8Array(32)));
}

async function createCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(verifier));
  return base64UrlEncode(new Uint8Array(digest));
}

export function normalizeReturnTo(value: string | null, env: Env): string {
  if (
    !value ||
    value.length > 2048 ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return '/';
  }

  try {
    const origin = appOrigin(env);
    const target = new URL(value, origin);
    return target.origin === origin.origin
      ? `${target.pathname}${target.search}${target.hash}`
      : '/';
  } catch {
    return '/';
  }
}

export async function beginGoogleAuthorization(env: Env, returnTo: string) {
  const origin = appOrigin(env);
  const transaction: OAuthTransaction = {
    state: randomToken(),
    nonce: randomToken(),
    verifier: randomToken(),
    returnTo: normalizeReturnTo(returnTo, env),
  };
  const url = new URL(GOOGLE_AUTHORIZATION_ENDPOINT);
  url.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
  url.searchParams.set('redirect_uri', new URL('/api/auth/callback/google', origin).toString());
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', transaction.state);
  url.searchParams.set('nonce', transaction.nonce);
  url.searchParams.set('code_challenge', await createCodeChallenge(transaction.verifier));
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('prompt', 'select_account');
  return {
    authorizationUrl: url.toString(),
    stateCookie: createOAuthStateCookie(env, transaction),
  };
}

function readCookie(headers: Headers, name: string): string | null {
  const values = (headers.get('cookie') ?? '')
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(`${name}=`))
    .map((part) => part.slice(name.length + 1));
  return values.length === 1 ? values[0] : null;
}

export function readOAuthTransaction(env: Env, headers: Headers): OAuthTransaction | null {
  const value = readCookie(headers, cookieName(env, 'oauth'));
  if (!value) return null;

  try {
    const decoded: unknown = JSON.parse(new TextDecoder().decode(base64UrlDecode(value)));
    if (
      !decoded ||
      typeof decoded !== 'object' ||
      !('state' in decoded) ||
      !('nonce' in decoded) ||
      !('verifier' in decoded) ||
      !('returnTo' in decoded) ||
      typeof decoded.state !== 'string' ||
      typeof decoded.nonce !== 'string' ||
      typeof decoded.verifier !== 'string' ||
      typeof decoded.returnTo !== 'string'
    ) {
      return null;
    }

    return {
      state: decoded.state,
      nonce: decoded.nonce,
      verifier: decoded.verifier,
      returnTo: normalizeReturnTo(decoded.returnTo, env),
    };
  } catch {
    return null;
  }
}

function sessionTokenFromHeaders(env: Env, headers: Headers): string | null {
  return readCookie(headers, cookieName(env, 'session'));
}

async function hashSessionToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function fetchGoogleJwks(forceRefresh = false): Promise<GoogleJwk[]> {
  if (!forceRefresh && googleJwksCache && googleJwksCache.expiresAt > Date.now()) {
    return googleJwksCache.keys;
  }

  const response = await fetch(GOOGLE_JWKS_ENDPOINT, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('Google signing keys request failed');

  const payload: unknown = await response.json();
  if (
    !payload ||
    typeof payload !== 'object' ||
    !('keys' in payload) ||
    !Array.isArray(payload.keys)
  ) {
    throw new Error('Google signing keys response is invalid');
  }
  const keys = payload.keys.filter(
    (key): key is GoogleJwk =>
      !!key &&
      typeof key === 'object' &&
      'kid' in key &&
      typeof key.kid === 'string' &&
      'kty' in key &&
      key.kty === 'RSA',
  );
  if (keys.length === 0) throw new Error('Google signing keys response has no RSA keys');

  const maxAge = response.headers.get('cache-control')?.match(/max-age=(\d+)/i)?.[1];
  const cacheSeconds = maxAge ? Math.min(Math.max(Number(maxAge), 60), 86_400) : 3_600;
  googleJwksCache = { keys, expiresAt: Date.now() + cacheSeconds * 1000 };
  return keys;
}

function readJwtSegment(value: string): Record<string, unknown> {
  const decoded: unknown = JSON.parse(new TextDecoder().decode(base64UrlDecode(value)));
  if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
    throw new Error('Google ID token segment is invalid');
  }
  return decoded as Record<string, unknown>;
}

export async function verifyGoogleIdToken(
  token: string,
  expectedNonce: string,
  env: Env,
): Promise<GoogleProfile> {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Google ID token format is invalid');
  const [encodedHeader, encodedClaims, encodedSignature] = parts;
  const header = readJwtSegment(encodedHeader);
  const claims = readJwtSegment(encodedClaims);
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') {
    throw new Error('Google ID token signing algorithm is invalid');
  }

  let jwk = (await fetchGoogleJwks()).find((key) => key.kid === header.kid);
  if (!jwk) jwk = (await fetchGoogleJwks(true)).find((key) => key.kid === header.kid);
  if (!jwk || (jwk.alg && jwk.alg !== 'RS256') || (jwk.use && jwk.use !== 'sig')) {
    throw new Error('Google ID token signing key is unknown');
  }

  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const signatureValid = await crypto.subtle.verify(
    { name: 'RSASSA-PKCS1-v1_5' },
    key,
    base64UrlDecode(encodedSignature),
    encoder.encode(`${encodedHeader}.${encodedClaims}`),
  );
  if (!signatureValid) throw new Error('Google ID token signature is invalid');

  const audiences =
    typeof claims.aud === 'string'
      ? [claims.aud]
      : Array.isArray(claims.aud) && claims.aud.every((audience) => typeof audience === 'string')
        ? claims.aud
        : [];
  const now = Math.floor(Date.now() / 1000);
  if (
    (claims.iss !== 'https://accounts.google.com' && claims.iss !== 'accounts.google.com') ||
    !audiences.includes(env.GOOGLE_CLIENT_ID) ||
    (typeof claims.azp === 'string' && claims.azp !== env.GOOGLE_CLIENT_ID) ||
    (audiences.length > 1 && claims.azp !== env.GOOGLE_CLIENT_ID) ||
    typeof claims.exp !== 'number' ||
    claims.exp <= now ||
    typeof claims.iat !== 'number' ||
    claims.iat > now + 300 ||
    claims.nonce !== expectedNonce ||
    typeof claims.sub !== 'string' ||
    !claims.sub ||
    typeof claims.email !== 'string' ||
    claims.email_verified !== true
  ) {
    throw new Error('Google ID token claims are invalid');
  }

  const email = claims.email.trim().toLowerCase();
  if (!email) throw new Error('Google ID token email is invalid');
  const name =
    typeof claims.name === 'string' && claims.name.trim()
      ? claims.name.trim().slice(0, 256)
      : email;
  const image =
    typeof claims.picture === 'string' && claims.picture.startsWith('https://')
      ? claims.picture.slice(0, 2048)
      : null;
  return { subject: claims.sub, email, name, image };
}

async function exchangeAuthorizationCode(
  env: Env,
  code: string,
  verifier: string,
): Promise<string> {
  const tokenResponse = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: new URL('/api/auth/callback/google', appOrigin(env)).toString(),
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
  });
  if (!tokenResponse.ok) throw new Error('Google authorization code exchange failed');

  const tokenPayload: unknown = await tokenResponse.json();
  if (
    !tokenPayload ||
    typeof tokenPayload !== 'object' ||
    !('id_token' in tokenPayload) ||
    typeof tokenPayload.id_token !== 'string'
  ) {
    throw new Error('Google token response is invalid');
  }
  return tokenPayload.id_token;
}

async function findGoogleAccount(env: Env, subject: string): Promise<AccountRow | null> {
  return env.DB.prepare(
    `SELECT account_user.id, account_user.name, account_user.email,
      account_user.image, account_user.is_active AS isActive
    FROM account
    JOIN "user" AS account_user ON account_user.id = account.user_id
    WHERE account.provider_id = 'google' AND account.account_id = ?
    LIMIT 1`,
  )
    .bind(subject)
    .first<AccountRow>();
}

async function getOrCreateGoogleUser(env: Env, profile: GoogleProfile): Promise<AccountRow> {
  const existing = await findGoogleAccount(env, profile.subject);
  if (existing) {
    if (existing.isActive !== 1) throw new Error('Google account is inactive');
    return existing;
  }

  const emailOwner = await env.DB.prepare(
    `SELECT id FROM "user"
    WHERE lower(email) = lower(?) LIMIT 1`,
  )
    .bind(profile.email)
    .first<{ id: string }>();
  if (emailOwner) throw new Error('Google account is not linked');

  const userId = crypto.randomUUID();
  const accountId = crypto.randomUUID();
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT OR IGNORE INTO "user"
      (id, name, display_name, phone, email, email_verified, image, created_at, updated_at)
      VALUES (?, ?, NULL, NULL, ?, 1, ?, ?, ?)`,
    ).bind(userId, profile.name, profile.email, profile.image, now, now),
    env.DB.prepare(
      `INSERT OR IGNORE INTO account
      (id, account_id, provider_id, user_id, created_at, updated_at)
      SELECT ?, ?, 'google', ?, ?, ?
      WHERE EXISTS (
        SELECT 1 FROM "user" WHERE id = ? AND lower(email) = lower(?)
      )`,
    ).bind(accountId, profile.subject, userId, now, now, userId, profile.email),
  ]);

  const createdOrRaced = await findGoogleAccount(env, profile.subject);
  if (!createdOrRaced) throw new Error('Google account could not be created');
  if (createdOrRaced.isActive !== 1) throw new Error('Google account is inactive');
  return createdOrRaced;
}

async function createSession(
  env: Env,
  userId: string,
  userAgent: string | null,
): Promise<{ token: string; expiresAt: number }> {
  const token = randomToken();
  const tokenHash = await hashSessionToken(token);
  const id = crypto.randomUUID();
  const createdAt = Date.now();
  const expiresAt = createdAt + SESSION_MAX_AGE * 1000;
  const result = await env.DB.prepare(
    `INSERT INTO session
    (id, expires_at, token, created_at, updated_at, user_agent, user_id)
    SELECT ?, ?, ?, ?, ?, ?, ?
    WHERE EXISTS (SELECT 1 FROM "user" WHERE id = ? AND is_active = 1)`,
  )
    .bind(
      id,
      expiresAt,
      tokenHash,
      createdAt,
      createdAt,
      userAgent?.slice(0, 512) ?? null,
      userId,
      userId,
    )
    .run();
  if (result.meta.changes !== 1) throw new Error('Google account is inactive');
  return { token, expiresAt };
}

export async function completeGoogleAuthorization(
  env: Env,
  code: string,
  transaction: OAuthTransaction,
  userAgent: string | null,
) {
  const token = await exchangeAuthorizationCode(env, code, transaction.verifier);
  const profile = await verifyGoogleIdToken(token, transaction.nonce, env);
  const user = await getOrCreateGoogleUser(env, profile);
  const session = await createSession(env, user.id, userAgent);
  return { ...session, user };
}

export type CurrentAuthSession = SessionRow;

export async function getCurrentAuthSession(
  env: Env,
  headers: Headers,
): Promise<CurrentAuthSession | null> {
  const token = sessionTokenFromHeaders(env, headers);
  if (!token) return null;
  const tokenHash = await hashSessionToken(token);
  return env.DB.prepare(
    `SELECT session.id, session.created_at AS createdAt,
      session.expires_at AS expiresAt, session.user_id AS userId,
      session.user_agent AS userAgent, account_user.name, account_user.email,
      account_user.image, account_user.app_role AS appRole,
      account_user.is_active AS isActive
    FROM session
    JOIN "user" AS account_user ON account_user.id = session.user_id
    WHERE session.token = ? AND session.expires_at > ?
    LIMIT 1`,
  )
    .bind(tokenHash, Date.now())
    .first<SessionRow>();
}

export async function listAuthSessions(env: Env, userId: string) {
  const result = await env.DB.prepare(
    `SELECT id, created_at AS createdAt, user_agent AS userAgent
    FROM session
    WHERE user_id = ? AND expires_at > ?
    ORDER BY created_at DESC, id DESC`,
  )
    .bind(userId, Date.now())
    .all<{ id: string; createdAt: number; userAgent: string | null }>();
  return result.results.map((session) => ({
    ...session,
    createdAt: new Date(session.createdAt).toISOString(),
  }));
}

export async function revokeOtherAuthSessions(
  env: Env,
  userId: string,
  currentSessionId: string,
): Promise<void> {
  await env.DB.prepare('DELETE FROM session WHERE user_id = ? AND id <> ?')
    .bind(userId, currentSessionId)
    .run();
}

export async function revokeCurrentAuthSession(env: Env, headers: Headers): Promise<void> {
  const token = sessionTokenFromHeaders(env, headers);
  if (!token) return;
  const tokenHash = await hashSessionToken(token);
  await env.DB.prepare('DELETE FROM session WHERE token = ?').bind(tokenHash).run();
}
