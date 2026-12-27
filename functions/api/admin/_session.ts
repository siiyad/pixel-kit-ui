export interface Env {
  ADMIN_PASSWORD_HASH: string;
  ADMIN_SESSION_SECRET: string;
  CF_DEPLOY_HOOK_URL?: string;
  FACTORY_GITHUB_PAT: string;
  FACTORY_REPO: string;
}

export const SESSION_COOKIE_NAME = 'pk_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const ENCODER = new TextEncoder();

export function jsonNoStore(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  return new Response(JSON.stringify(body), { ...init, headers });
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function toBase64Url(input: string): string {
  const bytes = ENCODER.encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): string | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', ENCODER.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

export async function hmacSignHex(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    ENCODER.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, ENCODER.encode(payload));
  return bytesToHex(new Uint8Array(sig));
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const ab = ENCODER.encode(a);
  const bb = ENCODER.encode(b);
  const maxLen = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

export async function createSessionCookie(secret: string): Promise<string> {
  const payload = toBase64Url(
    JSON.stringify({
      role: 'admin',
      iat: Date.now(),
      exp: Date.now() + SESSION_TTL_MS,
      nonce: crypto.randomUUID(),
    }),
  );
  const sig = await hmacSignHex(payload, secret);
  const value = `${payload}.${sig}`;
  return `${SESSION_COOKIE_NAME}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL_MS / 1000}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

function readCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) return part.slice(idx + 1).trim();
  }
  return null;
}

export async function verifyAdminRequest(request: Request, secret: string | undefined): Promise<boolean> {
  if (!secret || secret.length < 16) return false;
  const raw = readCookie(request.headers.get('Cookie'), SESSION_COOKIE_NAME);
  if (!raw) return false;
  const dot = raw.indexOf('.');
  if (dot <= 0) return false;

  const payloadB64 = raw.slice(0, dot);
  const providedSig = raw.slice(dot + 1);
  if (!payloadB64 || !providedSig) return false;

  const expectedSig = await hmacSignHex(payloadB64, secret);
  if (!timingSafeEqualStrings(providedSig, expectedSig)) return false;

  const decoded = fromBase64Url(payloadB64);
  if (!decoded) return false;

  try {
    const parsed = JSON.parse(decoded) as { role?: string; exp?: number };
    if (parsed.role !== 'admin') return false;
    if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

export function isValidFactoryRepo(repo: string | undefined): repo is string {
  return typeof repo === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo.trim());
}

export function githubHeaders(pat: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${pat}`,
    'Content-Type': 'application/json',
    'User-Agent': 'pixel-kit-ui-admin/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

export function encodeGitRefPath(branch: string): string {
  return branch.split('/').map(encodeURIComponent).join('/');
}

export function parsePixelKitMeta(body: string | null | undefined): Record<string, unknown> | null {
  if (!body) return null;
  const match = body.match(/<!--\s*PIXEL_KIT_META\s*([\s\S]*?)\s*-->/);
  if (!match?.[1]) return null;
  try {
    const parsed = JSON.parse(match[1]);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
