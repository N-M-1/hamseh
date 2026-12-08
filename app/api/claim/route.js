import { NextResponse } from 'next/server';
import { getProfile, saveProfile } from '@/lib/store';
import { currentUserId } from '@/lib/auth';
import { getUserById, saveUser } from '@/lib/users';
import { HANDLE_RE, RESERVED, cleanLine, moderate } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const uid = await currentUserId();
  if (!uid) return NextResponse.json({ error: 'محتاج تسجيل دخول', code: 'auth' }, { status: 401 });

  const user = await getUserById(uid);
  if (!user) return NextResponse.json({ error: 'محتاج تسجيل دخول', code: 'auth' }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const handle = String(body.handle || '').trim().toLowerCase();
  if (!HANDLE_RE.test(handle)) {
    return NextResponse.json({ error: 'من ٣ لـ ٢٠ حرف إنجليزي صغير أو أرقام أو _' }, { status: 400 });
  }
  if (RESERVED.has(handle)) {
    return NextResponse.json({ error: 'الاسم ده محجوز' }, { status: 409 });
  }

  const name = cleanLine(body.name, 40) || user.name;
  const question = cleanLine(body.question, 120);

  for (const value of [name, question]) {
    if (!value) continue;
    const verdict = moderate(value);
    if (!verdict.ok) {
      return NextResponse.json({ error: verdict.reason }, { status: 400 });
    }
  }

  if (user.handle) {
    return NextResponse.json({ error: 'عندك صفحة بالفعل', handle: user.handle }, { status: 409 });
  }
  if (await getProfile(handle)) {
    return NextResponse.json({ error: 'الاسم ده ماخوذ', code: 'taken' }, { status: 409 });
  }

  const profile = {
    handle,
    name,
    bio: '',
    question,
    paused: false,
    ownerId: uid,
    createdAt: Date.now(),
    v: 2,
  };
  await saveProfile(profile);

  const check = await getProfile(handle);
  if (!check || check.ownerId !== uid) {
    return NextResponse.json({ error: 'الاسم ده ماخوذ', code: 'taken' }, { status: 409 });
  }

  await saveUser({ ...user, handle });
  return NextResponse.json({ ok: true, handle });
}
