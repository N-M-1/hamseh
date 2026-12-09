import crypto from 'node:crypto';
import { rest, restJSON } from '@/lib/supabase';

export function emailKey(email) {
  return crypto.createHash('sha256').update(String(email || '').trim().toLowerCase()).digest('hex').slice(0, 40);
}

export async function getUserById(uid) {
  if (!uid) return null;
  const rows = await restJSON(`users?uid=eq.${encodeURIComponent(uid)}&select=doc&limit=1`);
  return rows && rows[0] ? rows[0].doc : null;
}

// A read can hiccup for a moment; a single miss should not look like a
// signed-out visitor or a brand new account.
export async function getUserByIdStable(uid) {
  const first = await getUserById(uid);
  if (first) return first;
  await new Promise((resolve) => setTimeout(resolve, 150));
  return getUserById(uid);
}

export async function getUserByEmail(email) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const rows = await restJSON(
      `emails?email_key=eq.${encodeURIComponent(emailKey(email))}&select=uid&limit=1`
    );
    if (rows && rows.length && rows[0].uid) {
      const user = await getUserById(rows[0].uid);
      if (user) return user;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return null;
}

export async function saveUser(user) {
  await rest('users', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([
      { uid: user.uid, doc: { ...user, rev: Date.now() }, updated_at: new Date().toISOString() },
    ]),
  });
  return user;
}

export async function createUser({ email, name, passwordHash = null, handle = null, provider = 'email' }) {
  const uid = `u_${crypto.randomBytes(9).toString('base64url')}`;
  const normalized = String(email).trim().toLowerCase();
  await rest('emails', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([{ email_key: emailKey(normalized), uid }]),
  });
  const user = {
    uid,
    email: normalized,
    name: String(name || '').trim() || normalized.split('@')[0],
    passwordHash,
    handle,
    provider,
    createdAt: Date.now(),
  };
  await saveUser(user);
  return user;
}
