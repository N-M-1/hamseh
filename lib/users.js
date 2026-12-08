import crypto from 'node:crypto';
import { listPrefix, writeJSON, fetchJSON, stamp, rand } from '@/lib/store';

const byId = (uid) => `users/u/${uid}/`;
const byEmail = (key) => `users/e/${key}/`;

export function emailKey(email) {
  return crypto.createHash('sha256').update(String(email || '').trim().toLowerCase()).digest('hex').slice(0, 40);
}

export async function getUserById(uid) {
  if (!uid) return null;
  const blobs = await listPrefix(byId(uid), 5);
  if (!blobs.length) return null;
  return fetchJSON(blobs[0].url);
}

export async function getUserByEmail(email) {
  const blobs = await listPrefix(byEmail(emailKey(email)), 5);
  if (!blobs.length) return null;
  const pointer = await fetchJSON(blobs[0].url);
  if (!pointer || !pointer.uid) return null;
  return getUserById(pointer.uid);
}

export async function saveUser(user) {
  await writeJSON(`${byId(user.uid)}${stamp()}-${rand()}.json`, { ...user, rev: Date.now() });
  return user;
}

export async function createUser({ email, name, passwordHash = null, handle = null, provider = 'email' }) {
  const uid = `u_${crypto.randomBytes(9).toString('base64url')}`;
  const normalized = String(email).trim().toLowerCase();
  await writeJSON(`${byEmail(emailKey(normalized))}${stamp()}-${rand()}.json`, { uid });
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
