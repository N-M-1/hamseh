import { NextResponse } from 'next/server';
import { getProfile, getMessage, saveMessage, deleteMessage, callerKey, keyMatches } from '@/lib/store';
import { cleanText, moderate } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function load(req, params) {
  const { handle, id } = await params;
  const profile = await getProfile(handle);
  if (!profile) return { error: NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 }) };
  if (!keyMatches(profile, callerKey(req))) {
    return { error: NextResponse.json({ error: 'المفتاح غلط أو ناقص.' }, { status: 401 }) };
  }
  const message = await getMessage(handle, id);
  if (!message) return { error: NextResponse.json({ error: 'الرسالة مش موجودة' }, { status: 404 }) };
  return { handle, message };
}

export async function POST(req, { params }) {
  const loaded = await load(req, params);
  if (loaded.error) return loaded.error;

  const { handle, message } = loaded;
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const action = String(body.action || '');
  const next = { ...message };

  if (action === 'read') {
    if (next.status === 'new') next.status = 'read';
  } else if (action === 'publish') {
    const reply = cleanText(body.reply, 400);
    if (reply.length < 2) {
      return NextResponse.json({ error: 'اكتب الرد الأول قبل النشر.' }, { status: 400 });
    }
    const verdict = moderate(reply);
    if (!verdict.ok) return NextResponse.json({ error: verdict.reason }, { status: 400 });
    next.reply = reply;
    next.repliedAt = Date.now();
    next.status = 'published';
  } else if (action === 'unpublish') {
    next.status = 'read';
  } else if (action === 'archive') {
    next.status = 'archived';
  } else if (action === 'restore') {
    next.status = 'read';
  } else {
    return NextResponse.json({ error: 'إجراء غير معروف' }, { status: 400 });
  }

  await saveMessage(handle, next);
  return NextResponse.json({
    ok: true,
    message: {
      id: next.id,
      text: next.text,
      createdAt: next.createdAt,
      status: next.status,
      reply: next.reply || '',
      repliedAt: next.repliedAt || null,
    },
  });
}

export async function DELETE(req, { params }) {
  const loaded = await load(req, params);
  if (loaded.error) return loaded.error;
  await deleteMessage(loaded.handle, loaded.message.id);
  return NextResponse.json({ ok: true });
}
