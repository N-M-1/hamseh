import { NextResponse } from 'next/server';
import { getProfile, saveProfile, listMessages, callerKey, keyMatches } from '@/lib/store';
import { HANDLE_RE, cleanLine, moderate } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const { handle } = await params;
  if (!HANDLE_RE.test(handle)) {
    return NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 });
  }
  const profile = await getProfile(handle);
  if (!profile) return NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 });
  if (!keyMatches(profile, callerKey(req))) {
    return NextResponse.json({ error: 'المفتاح غلط أو ناقص.' }, { status: 401 });
  }

  const messages = await listMessages(handle);
  return NextResponse.json({
    profile: {
      handle: profile.handle,
      name: profile.name,
      bio: profile.bio || '',
      question: profile.question || '',
      paused: !!profile.paused,
      createdAt: profile.createdAt,
    },
    messages: messages.map((m) => ({
      id: m.id,
      text: m.text,
      createdAt: m.createdAt,
      status: m.status || 'new',
      reply: m.reply || '',
      repliedAt: m.repliedAt || null,
    })),
    counts: {
      total: messages.length,
      unread: messages.filter((m) => m.status === 'new').length,
      published: messages.filter((m) => m.status === 'published').length,
    },
  });
}

export async function PATCH(req, { params }) {
  const { handle } = await params;
  const profile = await getProfile(handle);
  if (!profile) return NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 });
  if (!keyMatches(profile, callerKey(req))) {
    return NextResponse.json({ error: 'المفتاح غلط أو ناقص.' }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const next = { ...profile };
  if (typeof body.name === 'string') next.name = cleanLine(body.name, 40) || profile.name;
  if (typeof body.bio === 'string') next.bio = cleanLine(body.bio, 160);
  if (typeof body.question === 'string') next.question = cleanLine(body.question, 120);
  if (typeof body.paused === 'boolean') next.paused = body.paused;

  for (const value of [next.name, next.bio, next.question]) {
    if (value && !moderate(value).ok) {
      return NextResponse.json({ error: 'فيه كلام مش مناسب في البيانات' }, { status: 400 });
    }
  }

  await saveProfile(next);
  return NextResponse.json({
    ok: true,
    profile: {
      handle: next.handle,
      name: next.name,
      bio: next.bio || '',
      question: next.question || '',
      paused: !!next.paused,
      createdAt: next.createdAt,
    },
  });
}
