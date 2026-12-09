// Small helper layer over Supabase: PostgREST for the documents and Storage for
// the media. Everything is called server side with the secret key, so the
// bucket stays private and no key ever reaches the browser.

const base = () => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const secret = () => process.env.SUPABASE_SERVICE_KEY || '';

export const BUCKET = 'media';

export function storeReady() {
  return Boolean(base() && secret());
}

function authHeaders(extra) {
  const key = secret();
  return {
    apikey: key,
    authorization: `Bearer ${key}`,
    ...(extra || {}),
  };
}

export function encodePath(path) {
  return String(path || '')
    .split('/')
    .filter(Boolean)
    .map((part) => encodeURIComponent(part))
    .join('/');
}

export async function rest(path, init = {}) {
  const res = await fetch(`${base()}/rest/v1/${path}`, {
    ...init,
    headers: authHeaders({ 'content-type': 'application/json', ...(init.headers || {}) }),
    cache: 'no-store',
  });
  return res;
}

export async function restJSON(path, init = {}) {
  try {
    const res = await rest(path, init);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function storagePut(path, body, contentType) {
  const res = await fetch(`${base()}/storage/v1/object/${BUCKET}/${encodePath(path)}`, {
    method: 'POST',
    headers: {
      ...authHeaders(),
      'content-type': contentType || 'application/octet-stream',
      'x-upsert': 'true',
    },
    body,
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`storage upload failed: ${res.status}`);
  return path;
}

export async function storageRead(path, range = '') {
  const headers = authHeaders();
  if (range) headers.range = range;
  return fetch(`${base()}/storage/v1/object/authenticated/${BUCKET}/${encodePath(path)}`, {
    headers,
    cache: 'no-store',
  });
}

export async function storageDrop(path) {
  await fetch(`${base()}/storage/v1/object/${BUCKET}/${encodePath(path)}`, {
    method: 'DELETE',
    headers: authHeaders(),
    cache: 'no-store',
  });
}

// A signed upload URL lets the browser send a big video straight to storage
// without pushing it through a serverless function body limit.
export async function storageSignedUpload(path) {
  const res = await fetch(`${base()}/storage/v1/object/upload/sign/${BUCKET}/${encodePath(path)}`, {
    method: 'POST',
    headers: authHeaders({ 'content-type': 'application/json' }),
    body: '{}',
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`signed upload failed: ${res.status}`);
  const json = await res.json();
  return `${base()}/storage/v1${json.url}`;
}
