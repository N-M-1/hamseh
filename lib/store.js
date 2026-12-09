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

export async function readBlob(url, range = '') {
  try {
    const headers = { authorization: `Bearer ${token()}` };
    if (range) headers.range = range;
    const res = await fetch(url, { headers, cache: 'no-store' });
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
  return rows
    .filter(Boolean)
    .map(normalizeMessage)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getMessage(handle, id) {
  const blobs = await listPrefix(`${msgPrefix(handle)}${id}__`, 10);
  if (!blobs.length) return null;
  return normalizeMessage(await fetchJSON(blobs[0].url));
}

/* ---------------------------- sender aliases --------------------------- */
// Someone who writes without an account still gets a short name, so the page
// owner can tell one anonymous whisper from another. It is derived from the
// whisper id, so it stays the same name every time it is shown.

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function aliasFromId(id, feminine = false) {
  let hash = 7;
  for (const ch of String(id || '')) hash = (hash * 31 + ch.charCodeAt(0)) % 900;
  const number = 100 + hash;
  const digits = String(number)
    .split('')
    .map((digit) => AR_DIGITS[Number(digit)] || digit)
    .join('');
  return `${feminine ? 'مجهولة' : 'مجهول'} ${digits}`;
}

export function aliasFor(message) {
  if (!message) return 'مجهول';
  if (message.authorName) return message.authorName;
  return message.authorAlias || aliasFromId(message.id, message.authorGender === 'f');
}

/* ------------------------------ reply model ---------------------------- */
// A whisper can carry two replies: a public one that shows on the wall, and a
// private one that only the page owner and the person who wrote the whisper
// see. Older records kept the private reply in `reply` with replyPrivate: true.

export function normalizeMessage(message) {
  if (!message) return message;
  const next = { ...message };
  if (next.replyPrivate && next.reply && !next.privateReply) {
    next.privateReply = next.reply;
    next.privateReplyAt = next.repliedAt || null;
    next.reply = '';
    next.repliedAt = null;
  }
  next.replyPrivate = false;
  next.authorAlias = next.authorName
    ? ''
    : next.authorAlias || aliasFromId(next.id, next.authorGender === 'f');
  next.reply = next.reply || '';
  next.replyAt = next.repliedAt || null;
  next.privateReply = next.privateReply || '';
  next.privateReplyAt = next.privateReplyAt || null;
  // When the person who wrote the whisper opened the reply page. One gray tick
  // until this is set, two blue ticks after.
  next.privateReplyReadAt = next.privateReplyReadAt || null;
  return next;
}

/* --------------------------- follow-up tokens -------------------------- */
// Whoever wrote a whisper may be anonymous, so every whisper gets a private
// token. Whoever holds the token can open /t/<token> and read the replies the
// page owner wrote back, and nothing else.

const tokenPath = (token) => `t/${token}.json`;

// Link previews (WhatsApp, Telegram, Slack, ...) and crawlers fetch the reply
// page without a person behind them, so only a browser user agent may mark a
// private reply read on the server. The page also pings from the browser once
// it opens, which covers the same ground if a render is served from a cache.
const PREVIEW_RE = /googlebot|bingbot|twitterbot|slackbot|telegrambot|discordbot|applebot|yandex|baiduspider|duckduckbot|ahrefs|semrush|petalbot|bytespider|facebookexternalhit|whatsapp|telegram|slack|discord|linkedin|embedly|pinterest|skype|vkshare|w3c_validator|headlesschrome|phantomjs|lighthouse|curl|wget|python-requests|axios|go-http-client|okhttp|java\//i;
const BROWSER_RE = /mozilla|iphone|ipad|android|opera|edg\/|opr\/|samsungbrowser|firefox|chrome|safari/i;

export function looksLikeBrowser(ua) {
  const value = String(ua || '');
  if (!value || value.length < 12) return false;
  if (PREVIEW_RE.test(value)) return false;
  return BROWSER_RE.test(value);
}

export function newToken() {
  return crypto.randomBytes(18).toString('base64url');
}

export async function saveTokenIndex(token, handle, id) {
  await writeJSON(tokenPath(token), { handle, id, at: Date.now() });
}

export async function getTokenIndex(token) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(String(token || ''))) return null;
  const blobs = await listPrefix(tokenPath(token), 2);
  if (!blobs.length) return null;
  return fetchJSON(blobs[0].url);
}

/* ----------------------- whispers sent from an account ------------------ */
// A signed-in sender gets their whispers listed in their own account too.

const sentPrefix = (uid) => `snt/u/${uid}/`;

export async function saveSentIndex(uid, handle, id) {
  if (!uid) return;
  await writeJSON(`${sentPrefix(uid)}${stamp()}-${rand()}.json`, { handle, id, at: Date.now() });
}

export async function listSentIndex(uid, limit = 100) {
  if (!uid) return [];
  const blobs = await listPrefix(sentPrefix(uid), limit);
  const rows = await Promise.all(blobs.map((blob) => fetchJSON(blob.url)));
  return rows.filter(Boolean);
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
    authorAlias: aliasFor(message),
  };
}
