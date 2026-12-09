import crypto from 'node:crypto';
import {
  rest,
  restJSON,
  storagePut,
  storageRead,
  storageDrop,
  storageSignedUpload,
} from '@/lib/supabase';

// Storage lives in Supabase: Postgres rows for the small JSON documents and a
// private bucket for the media. One request reads a whole wall or a whole
// profile, so nothing here lists or scans on a read path.

export const rand = () => crypto.randomBytes(4).toString('hex');
export const stamp = () => String(Date.now()).padStart(15, '0');

/* -------------------------------- blobs -------------------------------- */

export async function writeBlob(pathname, body, contentType) {
  await storagePut(pathname, body, contentType);
  return { url: pathname };
}

export async function readBlob(url, range = '') {
  const target = String(url || '');
  if (!target) return null;
  try {
    // Older records pointed at a hosted blob URL; those are gone, but keeping
    // the branch means an absolute URL never breaks the page.
    if (/^https?:\/\//i.test(target)) {
      const res = await fetch(target, {
        headers: range ? { range } : {},
        cache: 'no-store',
      });
      return res.ok ? res : null;
    }
    const res = await storageRead(target, range);
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

export async function dropBlob(url) {
  const target = String(url || '');
  if (!target || /^https?:\/\//i.test(target)) return;
  try {
    await storageDrop(target);
  } catch {
    /* already gone */
  }
}

export async function uploadURL(pathname) {
  return storageSignedUpload(pathname);
}

/* ------------------------------- profile ------------------------------- */

export async function getProfile(handle) {
  if (!handle) return null;
  const rows = await restJSON(`profiles?handle=eq.${encodeURIComponent(handle)}&select=doc&limit=1`);
  return rows && rows[0] ? rows[0].doc : null;
}

export async function saveProfile(profile) {
  await rest('profiles', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([
      {
        handle: profile.handle,
        doc: { ...profile, rev: Date.now() },
        updated_at: new Date().toISOString(),
      },
    ]),
  });
}

/* ------------------------------- messages ------------------------------ */

export async function listMessages(handle, limit = 400) {
  if (!handle) return [];
  const rows = await restJSON(
    `messages?handle=eq.${encodeURIComponent(handle)}&select=doc&order=created_at.desc&limit=${Number(limit) || 400}`
  );
  if (!rows) return [];
  return rows.map((row) => normalizeMessage(row.doc)).filter(Boolean);
}

export async function getMessage(handle, id) {
  if (!handle || !id) return null;
  const rows = await restJSON(
    `messages?handle=eq.${encodeURIComponent(handle)}&id=eq.${encodeURIComponent(id)}&select=doc&limit=1`
  );
  if (!rows || !rows.length) return null;
  return normalizeMessage(rows[0].doc);
}

export async function saveMessage(handle, message) {
  const createdAt = Number(message.createdAt) || Date.now();
  await rest('messages', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([
      {
        handle,
        id: message.id,
        doc: { ...message, rev: Date.now() },
        created_at: createdAt,
        updated_at: new Date().toISOString(),
      },
    ]),
  });
}

export async function deleteMessage(handle, id) {
  await rest(
    `messages?handle=eq.${encodeURIComponent(handle)}&id=eq.${encodeURIComponent(id)}`,
    { method: 'DELETE', headers: { prefer: 'return=minimal' } }
  );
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

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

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
  await rest('tokens', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([{ token, handle, id, at: Date.now() }]),
  });
}

export async function getTokenIndex(token) {
  if (!TOKEN_RE.test(String(token || ''))) return null;
  const rows = await restJSON(
    `tokens?token=eq.${encodeURIComponent(token)}&select=handle,id,at&limit=1`
  );
  return rows && rows[0] ? rows[0] : null;
}

/* ----------------------- whispers sent from an account ------------------ */
// A signed-in sender gets their whispers listed in their own account too.

export async function saveSentIndex(uid, handle, id) {
  if (!uid) return;
  await rest('sent', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([{ uid, handle, id, at: Date.now() }]),
  });
}

export async function listSentIndex(uid, limit = 100) {
  if (!uid) return [];
  const rows = await restJSON(
    `sent?uid=eq.${encodeURIComponent(uid)}&select=handle,id,at&order=at.desc&limit=${Number(limit) || 100}`
  );
  return rows || [];
}

/* ----------------------------- rate limiting --------------------------- */

export async function hitLimit(handle, bucket, limit, windowMinutes = 60) {
  const slot = Math.floor(Date.now() / (windowMinutes * 60000));
  const ok = await restJSON('rpc/hit_limit', {
    method: 'POST',
    body: JSON.stringify({ p_bucket: `${handle}:${bucket}`, p_slot: slot, p_limit: limit }),
  });
  // A storage hiccup should not lock people out of writing.
  return ok !== false;
}

/* -------------------------------- helpers ------------------------------ */

export function newId() {
  return Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
}

export function ipHash(req) {
  const forwarded = req.headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0].trim() || 'local';
  const salt = process.env.AUTH_SECRET || 'hamseh';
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
