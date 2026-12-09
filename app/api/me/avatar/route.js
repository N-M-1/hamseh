import { NextResponse } from 'next/server';
import { getProfile, saveProfile, writeBlob, dropBlob, stamp, rand } from '@/lib/store';
import { currentUserId } from '@/lib/auth';
import { getUserById } from '@/lib/users';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 400 * 1024;
const TYPES = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' };

async function owner() {
  const uid = await currentUserId();
  if (!uid) return { error: NextResponse.json({ error: 'محتاج تسجيل دخول', code: 'auth' }, { status: 401 }) };
  const user = await getUserById(uid);
  const profile = user && user.handle ? await getProfile(user.handle) : null;
  if (!profile || profile.ownerId !== uid) {
    return { error: NextResponse.json({ error: 'مفيش صفحة' }, { status: 404 }) };
  }
  return { profile };
}

export async function POST(req) {
  const ctx = await owner();
  if (ctx.error) return ctx.error;

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const dataUrl = String(body.dataUrl || '');
  const match = dataUrl.match(/^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return NextResponse.json({ error: 'الصورة مش مقروءة' }, { status: 400 });

  const type = match[1];
  const bytes = Buffer.from(match[2], 'base64');
  if (!bytes.length || bytes.length > MAX_BYTES) {
    return NextResponse.json({ error: 'الصورة كبيرة' }, { status: 400 });
  }

  const pathname = `u/${ctx.profile.handle}/a/${stamp()}-${rand()}.${TYPES[type]}`;
  const blob = await writeBlob(pathname, bytes, type);

  const previous = ctx.profile.avatarUrl;
  const next = {
    ...ctx.profile,
    avatarUrl: blob.url,
    avatarV: Date.now(),
  };
  await saveProfile(next);
  if (previous && previous !== blob.url) await dropBlob(previous);

  return NextResponse.json({ ok: true, v: next.avatarV });
}

export async function DELETE() {
  const ctx = await owner();
  if (ctx.error) return ctx.error;

  const previous = ctx.profile.avatarUrl;
  await saveProfile({ ...ctx.profile, avatarUrl: '', avatarV: Date.now() });
  if (previous) await dropBlob(previous);

  return NextResponse.json({ ok: true });
}
