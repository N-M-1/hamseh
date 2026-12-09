import { NextResponse } from 'next/server';
import { getProfile, saveMessage, newId } from '@/lib/store';
import { currentUserId } from '@/lib/auth';
import { getUserById } from '@/lib/users';
import { cleanText, moderate } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const uid = await currentUserId();
  if (!uid) return NextResponse.json({ error: 'محتاج تسجيل دخول', code: 'auth' }, { status: 401 });

  const user = await getUserById(uid);
  const profile = user && user.handle ? await getProfile(user.handle) : null;
  if (!profile || profile.ownerId !== uid) {
    return NextResponse.json({ error: 'مفيش صفحة' }, { status: 404 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const text = cleanText(body.text, 400);
  if (text.length < 2) {
    return NextResponse.json({ error: 'اكتب رسالة الأول.' }, { status: 400 });
  }
  const verdict = moderate(text);
  if (!verdict.ok) {
    return NextResponse.json({ error: verdict.reason }, { status: 400 });
  }

  const message = {
    id: newId(),
    text,
    createdAt: Date.now(),
    status: 'published',
    reply: '',
    repliedAt: null,
    by: 'owner',
  };
  await saveMessage(profile.handle, message);

  return NextResponse.json({
    ok: true,
    message: { id: message.id, text: message.text, createdAt: message.createdAt, reply: '', by: 'owner' },
  });
}
