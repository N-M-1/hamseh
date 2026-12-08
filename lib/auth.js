import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const COOKIE = 'h_session';
const DAYS = 60;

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

export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}
