import { NextResponse } from 'next/server';
import { getProfile, getMessage, saveMessage, deleteMessage, dropBlob } from '@/lib/store';
import { currentUserId } from '@/lib/auth';
import { getUserById } from '@/lib/users';
import { cleanText, moderate } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function load(params) {
  const uid = await currentUserId();
  if (!uid) return { error: NextResponse.json({ error: 'محتاج تسجيل دخول', code: 'auth' }, { status: 401 }) };
  const user = await getUserById(uid);
  if (!user || !user.handle) return { error: NextResponse.json({ error: 'مفيش صفحة' }, { status: 404 }) };
  const profile = await getProfile(user.handle);
  if (!profile || profile.ownerId !== uid) {
    return { error: NextResponse.json({ error: 'مش مسموح' }, { status: 403 }) };
  }
  const { id } = await params;
  const message = await getMessage(profile.handle, id);
  if (!message) return { error: NextResponse.json({ error: 'الرسالة مش موجودة' }, { status: 404 }) };
  return { handle: profile.handle, message };
}

export async function POST(req, { params }) {
  const loaded = await load(params);
  if (loaded.error) return loaded.error;

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const action = String(body.action || '');
  const next = { ...loaded.message };

  if (action === 'read') {
    if (next.status === 'new') next.status = 'read';
  } else if (action === 'publish') {
    const reply = cleanText(body.reply, 400);
    if (reply.length < 2) return NextResponse.json({ error: 'اكتب الرد الأول' }, { status: 400 });
    const verdict = moderate(reply);
    if (!verdict.ok) return NextResponse.json({ error: verdict.reason }, { status: 400 });
    const isPrivate = body.private === true;
    next.reply = reply;
    next.repliedAt = Date.now();
    next.replyPrivate = isPrivate;
    next.status = isPrivate ? 'read' : 'published';
  } else if (action === 'unpublish') {
    next.status = 'read';
    next.replyPrivate = false;
  } else if (action === 'archive') {
    next.status = 'archived';
  } else if (action === 'restore') {
    next.status = 'read';
  } else {
    return NextResponse.json({ error: 'إجراء غير معروف' }, { status: 400 });
  }

  await saveMessage(loaded.handle, next);
  return NextResponse.json({
    ok: true,
    message: {
      id: next.id,
      text: next.text,
      media: Array.isArray(next.media) ? next.media : [],
      createdAt: next.createdAt,
      status: next.status,
      reply: next.reply || '',
      replyPrivate: !!next.replyPrivate,
      repliedAt: next.repliedAt || null,
    },
  });
}

export async function DELETE(req, { params }) {
  const loaded = await load(params);
  if (loaded.error) return loaded.error;

  const media = Array.isArray(loaded.message.media) ? loaded.message.media : [];
  await Promise.all(media.map((item) => dropBlob(item && item.url)));

  await deleteMessage(loaded.handle, loaded.message.id);
  return NextResponse.json({ ok: true });
}
