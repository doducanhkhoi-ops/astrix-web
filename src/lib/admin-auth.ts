import crypto from 'node:crypto';
import { NextRequest } from 'next/server';
import { checkRateLimit } from './rate-limit';

export const ADMIN_COOKIE_NAME = 'astrix_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const IS_PROD = process.env.NODE_ENV === 'production';

function getSessionSecret(): string | null {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (IS_PROD) return null;
  return 'astrix-local-dev-secret-2026-change-in-prod';
}

function getExpectedAdminEmail(): string | null {
  const envEmail = process.env.ADMIN_EMAIL?.trim();
  if (envEmail) return envEmail.toLowerCase();
  if (IS_PROD) return null;
  return 'admin@astrix.vn';
}

function verifyScryptHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export async function checkLoginRateLimit(ip: string): Promise<boolean> {
  const { allowed } = await checkRateLimit(`admin-login:${ip}`, 8, 15 * 60 * 1000);
  return allowed;
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const expectedEmail = getExpectedAdminEmail();
  if (!expectedEmail) return false;

  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail !== expectedEmail) return false;

  const hash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (hash) {
    return verifyScryptHash(password, hash);
  }

  // Plaintext env fallback allowed ONLY outside production or when explicitly set
  const rawPass = process.env.ADMIN_PASSWORD || (IS_PROD ? '' : 'Astrix@2026');
  if (!rawPass) return false;

  const a = Buffer.from(password);
  const b = Buffer.from(rawPass);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(email: string): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;

  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + SESSION_TTL_MS })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): { valid: boolean; email?: string } {
  if (!token) return { valid: false };
  const secret = getSessionSecret();
  if (!secret) return { valid: false };

  const [payload, sig] = token.split('.');
  if (!payload || !sig) return { valid: false };

  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return { valid: false };
    return { valid: true, email: parsed.email };
  } catch {
    return { valid: false };
  }
}

export function isAdminRequest(req: NextRequest): boolean {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token).valid;
}
