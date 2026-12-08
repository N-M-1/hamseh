import { put, list, del } from '@vercel/blob';
import crypto from 'node:crypto';

// Storage model: every write goes to a NEW pathname, never overwriting an
// existing blob. Vercel Blob serves reads through a CDN cache that does not
// reliably invalidate on overwrite, so immutable pathnames are what keep the
// inbox, the profile and the public wall consistent right after a write.

const token = () => process.env.BLOB_READ_WRITE_TOKEN;
const host = () => `${(process.env.BLOB_STORE_ID || '').replace(/^store_/, '')}.private.blob.vercel-storage.com`;

function urlFor(pathname) {
  return `https://${host()}/${pathname}`;
}

function rand() {
  return crypto.randomBytes(4).toString('hex');
}

function stamp() {
  return String(Date.now()).padStart(15, '0');
}

async function fetchJSON(url) {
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

async function writeJSON(pathname, value) {
  await put(pathname, JSON.stringify(value), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
  });
}

async function removeBlobs(urls) {
  if (!urls.length) return;
  try {
    await del(urls);
  } catch {
    /* already gone */
  }
}

async function listPrefix(prefix, limit = 500) {
  const { blobs } = await list({ prefix, limit });
  return blobs.slice().sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
}

/* ------------------------------- profile ------------------------------- */

const profilePrefix = (handle) => `u/${handle}/p/`;

export async function getProfile(handle) {
  if (!handle) return null;
  const blobs = await listPrefix(profilePrefix(handle), 20);
  if (!blobs.length) return null;
  const newest = blobs[0];
  return fetchJSON(newest.url);
}

export async function saveProfile(profile) {
  const pathname = `${profilePrefix(profile.handle)}${stamp()}-${rand()}.json`;
  await writeJSON(pathname, { ...profile, rev: Date.now() });
  const blobs = await listPrefix(profilePrefix(profile.handle), 20);
  await removeBlobs(blobs.slice(3).map((blob) => blob.url));
}

/* ------------------------------- messages ------------------------------ */

const msgPrefix = (handle) => `u/${handle}/m/`;

function idFromPathname(pathname) {
  const file = pathname.slice(pathname.lastIndexOf('/') + 1);
  return file.split('__')[0];
}

async function newestPerMessage(handle, limit = 400) {
  const blobs = await listPrefix(msgPrefix(handle), limit);
  const seen = new Map();
  for (const blob of blobs) {
    const id = idFromPathname(blob.pathname);
    if (!seen.has(id)) seen.set(id, blob);
  }
  return [...seen.entries()];
}

export async function listMessages(handle, limit = 400) {
  const newest = await newestPerMessage(handle, limit);
  const rows = await Promise.all(newest.map(([, blob]) => fetchJSON(blob.url)));
  return rows
    .filter(Boolean)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getMessage(handle, id) {
  const blobs = await listPrefix(`${msgPrefix(handle)}${id}__`, 10);
  if (!blobs.length) return null;
  return fetchJSON(blobs[0].url);
}

export async function saveMessage(handle, message) {
  const pathname = `${msgPrefix(handle)}${message.id}__${stamp()}-${rand()}.json`;
  await writeJSON(pathname, { ...message, rev: Date.now() });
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

export function ownerKey() {
  return crypto.randomBytes(18).toString('base64url');
}

export function hashKey(key) {
  return crypto.createHash('sha256').update(String(key)).digest('hex');
}

export function keyMatches(profile, key) {
  if (!profile || !profile.ownerKeyHash || !key) return false;
  const given = Buffer.from(hashKey(key), 'hex');
  const stored = Buffer.from(profile.ownerKeyHash, 'hex');
  return given.length === stored.length && crypto.timingSafeEqual(given, stored);
}

export function callerKey(req) {
  const header = req.headers.get('x-hamseh-key');
  return header ? String(header).trim() : '';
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
    paused: !!profile.paused,
    createdAt: profile.createdAt,
    publishedCount,
  };
}

export function publicMessage(message) {
  return {
    id: message.id,
    text: message.text,
    createdAt: message.createdAt,
    reply: message.reply || '',
    repliedAt: message.repliedAt || null,
  };
}
