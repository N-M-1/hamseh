import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getProfile, saveProfile, listMessages } from '@/lib/store';
import { COOKIE, currentUserId, publicUser, sessionAgeDays, attachSession } from '@/lib/auth';
import { getUserByIdStable } from '@/lib/users';
import { cleanLine, moderate } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function context() {
  const uid = await currentUserId();
  if (!uid) return { error: NextResponse.json({ error: 'محتاج تسجيل دخول', code: 'auth' }, { status: 401 }) };
  const user = await getUserByIdStable(uid);
  if (!user) return { error: NextResponse.json({ error: 'محتاج تسجيل دخول', code: 'auth' }, { status: 401 }) };
  const profile = user.handle ? await getProfile(user.handle) : null;
  if (!profile || profile.ownerId !== uid) {
    return { user, profile: null };
  }
  return { user, profile };
}

export async function GET() {
  const ctx = await context();
  if (ctx.error) return ctx.error;
  if (!ctx.profile) {
    return NextResponse.json({ user: publicUser(ctx.user), profile: null, messages: [], counts: { total: 0, unread: 0, published: 0 } });
  }
  const messages = await listMessages(ctx.profile.handle);
  const res = NextResponse.json({
    user: publicUser(ctx.user),
    profile: {
      handle: ctx.profile.handle,
      name: ctx.profile.name,
      bio: ctx.profile.bio || '',
      question: ctx.profile.question || '',
      paused: !!ctx.profile.paused,
      createdAt: ctx.profile.createdAt,
    },
    messages: messages.map((m) => ({
      id: m.id,
      text: m.text,
      media: Array.isArray(m.media) ? m.media : [],
      createdAt: m.createdAt,
      status: m.status || 'new',
      reply: m.reply || '',
      repliedAt: m.repliedAt || null,
      privateReply: m.privateReply || '',
      privateReplyAt: m.privateReplyAt || null,
      privateReplyReadAt: m.privateReplyReadAt || null,
      authorName: m.authorName || '',
      authorHandle: m.authorHandle || '',
      authorAlias: m.authorAlias || '',
    })),
    counts: {
      total: messages.length,
      unread: messages.filter((m) => m.status === 'new').length,
      published: messages.filter((m) => m.status === 'published').length,
    },
  });

  const token = (await cookies()).get(COOKIE)?.value;
  const daysLeft = sessionAgeDays(token);
  if (daysLeft !== null && daysLeft < 60) return attachSession(res, ctx.user.uid);
  return res;
}

export async function PATCH(req) {
  const ctx = await context();
  if (ctx.error) return ctx.error;
  if (!ctx.profile) return NextResponse.json({ error: 'مفيش صفحة' }, { status: 404 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const next = { ...ctx.profile };
  if (typeof body.name === 'string') next.name = cleanLine(body.name, 40) || ctx.profile.name;
  if (typeof body.bio === 'string') next.bio = cleanLine(body.bio, 160);
  if (typeof body.question === 'string') next.question = cleanLine(body.question, 120);
  if (typeof body.paused === 'boolean') next.paused = body.paused;

  for (const value of [next.name, next.bio, next.question]) {
    if (!value) continue;
    const verdict = moderate(value);
    if (!verdict.ok) {
      return NextResponse.json({ error: verdict.reason }, { status: 400 });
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
