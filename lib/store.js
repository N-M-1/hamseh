import { put, list, del } from '@vercel/blob';
import crypto from 'node:crypto';

// Every write goes to a NEW pathname, never overwriting a blob. Vercel Blob
// serves reads through a CDN cache that does not reliably invalidate on
// overwrite, so immutable pathnames are what keep reads fresh after a write.

const token = () => process.env.BLOB_READ_WRITE_TOKEN;
const host = () => `${(process.env.BLOB_STORE_ID || '').replace(/^store_/, '')}.private.blob.vercel-storage.com`;

export const rand = () => crypto.randomBytes(4).toString('hex');
export const stamp = () => String(Date.now()).padStart(15, '0');

export async function fetchJSON(url) {
  try {
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${token()}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function writeJSON(pathname, value) {
  await put(pathname, JSON.stringify(value), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
  });
}

export async function writeBlob(pathname, body, contentType) {
  return put(pathname, body, {
    access: 'private',
    contentType,
    addRandomSuffix: false,
  });
}

export async function readBlob(url) {
  try {
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${token()}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res;
  } catch {
    return null;
  }
}

export async function dropBlob(url) {
  if (!url) return;
  try {
    await del([url]);
  } catch {
    /* already gone */
  }
}

async function removeBlobs(urls) {
  if (!urls.length) return;
  try {
    await del(urls);
  } catch {
    /* already gone */
  }
}

export async function listPrefix(prefix, limit = 500) {
  const { blobs } = await list({ prefix, limit });
  return blobs.slice().sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
}

/* ------------------------------- profile ------------------------------- */

const profilePrefix = (handle) => `u/${handle}/p/`;

export async function getProfile(handle) {
  if (!handle) return null;
  const blobs = await listPrefix(profilePrefix(handle), 20);
  if (!blobs.length) return null;
  return fetchJSON(blobs[0].url);
}

export async function saveProfile(profile) {
  await writeJSON(`${profilePrefix(profile.handle)}${stamp()}-${rand()}.json`, { ...profile, rev: Date.now() });
  const blobs = await listPrefix(profilePrefix(profile.handle), 20);
  await removeBlobs(blobs.slice(3).map((blob) => blob.url));
}

/* ------------------------------- messages ------------------------------ */

const msgPrefix = (handle) => `u/${handle}/m/`;

function idFromPathname(pathname) {
  const file = pathname.slice(pathname.lastIndexOf('/') + 1);
  return file.split('__')[0];
}

export async function listMessages(handle, limit = 400) {
  const blobs = await listPrefix(msgPrefix(handle), limit);
  const seen = new Map();
  for (const blob of blobs) {
    const id = idFromPathname(blob.pathname);
    if (!seen.has(id)) seen.set(id, blob);
  }
  const rows = await Promise.all([...seen.values()].map((blob) => fetchJSON(blob.url)));
  return rows.filter(Boolean).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getMessage(handle, id) {
  const blobs = await listPrefix(`${msgPrefix(handle)}${id}__`, 10);
  if (!blobs.length) return null;
  return fetchJSON(blobs[0].url);
}

export async function saveMessage(handle, message) {
  await writeJSON(`${msgPrefix(handle)}${message.id}__${stamp()}-${rand()}.json`, { ...message, rev: Date.now() });
  const blobs = await listPrefix(`${msgPrefix(handle)}${message.id}__`, 10);
  await removeBlobs(blobs.slice(2).map((blob) => blob.url));
}

export async function deleteMessage(handle, id) {
  const blobs = await listPrefix(`${msgPrefix(handle)}${id}__`, 20);
  await removeBlobs(blobs.map((blob) => blob.url));
}

/* ----------------------------- rate limiting --------------------------- */

export async function hitLimit(handle, bucket, limit, windowMinutes = 60) {
  const slot = Math.floor(Date.now() / (windowMinutes * 60000));
  const prefix = `u/${handle}/rl/${bucket}-${slot}-`;
  const { blobs } = await list({ prefix, limit: limit + 5 });
  if (blobs.length >= limit) return false;
  await put(`${prefix}${rand()}.json`, '1', {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
  });
  return true;
}

/* -------------------------------- helpers ------------------------------ */

export function newId() {
  return Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
}

export function ipHash(req) {
  const forwarded = req.headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0].trim() || 'local';
  const salt = process.env.BLOB_STORE_ID || 'hamseh';
  return crypto.createHash('sha256').update(salt + ip).digest('hex').slice(0, 16);
}

export function publicProfile(profile, publishedCount = 0) {
  return {
    handle: profile.handle,
    name: profile.name,
    bio: profile.bio || '',
    question: profile.question || '',
    avatarV: profile.avatarV || 0,
    paused: !!profile.paused,
    createdAt: profile.createdAt,
    publishedCount,
  };
}

export function publicMessage(message) {
  return {
    id: message.id,
    text: message.text,
    media: Array.isArray(message.media) ? message.media : [],
    createdAt: message.createdAt,
    reply: message.reply || '',
    repliedAt: message.repliedAt || null,
    authorName: message.authorName || '',
    authorHandle: message.authorHandle || '',
  };
}
