import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const COOKIE = 'h_session';
// Long enough that a normal visitor never has to sign in again. The cookie is
// renewed on use, so someone who comes back keeps the same session for good.
const DAYS = 90;
const RENEW_BEFORE_DAYS = 60;

const secret = () => process.env.AUTH_SECRET || 'hamseh-dev-secret';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `s1$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored) return false;
  const [version, salt, hash] = String(stored).split('$');
  if (version !== 's1' || !salt || !hash) return false;
  const test = crypto.scryptSync(String(password), salt, 64).toString('hex');
  const a = Buffer.from(test, 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signSession(uid) {
  const exp = Date.now() + DAYS * 86400000;
  const payload = `${uid}.${exp}`;
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function sessionAgeDays(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp)) return null;
  return (exp - Date.now()) / 86400000;
}

export function readSession(token) {
  if (!token) return null;
  const parts = String(token).split('.');
  if (parts.length !== 3) return null;
  const [uid, exp, sig] = parts;
  if (!uid || !exp || !sig) return null;
  const expected = crypto.createHmac('sha256', secret()).update(`${uid}.${exp}`).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(exp) < Date.now()) return null;
  return uid;
}

export async function currentUserId() {
  const jar = await cookies();
  return readSession(jar.get(COOKIE)?.value);
}

export function attachSession(res, uid) {
  res.cookies.set(COOKIE, signSession(uid), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DAYS * 86400,
  });
  return res;
}

export function dropSession(res) {
  res.cookies.set(COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}

export function publicUser(user) {
  if (!user) return null;
  return { uid: user.uid, email: user.email, name: user.name, handle: user.handle || null };
}

export function signState(nonce) {
  const sig = crypto.createHmac('sha256', secret()).update(`state:${nonce}`).digest('base64url').slice(0, 32);
  return `${nonce}.${sig}`;
}

export function verifyState(value) {
  const parts = String(value || '').split('.');
  if (parts.length !== 2 || !parts[0]) return false;
  const expected = crypto.createHmac('sha256', secret()).update(`state:${parts[0]}`).digest('base64url').slice(0, 32);
  const a = Buffer.from(parts[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}
