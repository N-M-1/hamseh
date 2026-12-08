import { NextResponse } from 'next/server';
import { getProfile, saveProfile, hashKey, ownerKey } from '@/lib/store';
import { HANDLE_RE, RESERVED, cleanLine, cleanText, moderate } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const handle = String(body.handle || '').trim().toLowerCase();
  if (!HANDLE_RE.test(handle)) {
    return NextResponse.json(
      { error: 'الاسم لازم يكون من ٣ لـ ٢٠ حرف إنجليزي صغير، أرقام أو _' },
      { status: 400 }
    );
  }
  if (RESERVED.has(handle)) {
    return NextResponse.json({ error: 'الاسم ده محجوز، جرّب اسم تاني' }, { status: 409 });
  }

  const name = cleanLine(body.name, 40);
  const bio = cleanLine(body.bio, 160);
  const question = cleanLine(body.question, 120);

  for (const value of [name, bio, question]) {
    if (value && !moderate(value).ok) {
      return NextResponse.json({ error: 'فيه كلام مش مناسب في البيانات' }, { status: 400 });
    }
  }

  if (await getProfile(handle)) {
    return NextResponse.json({ error: 'الاسم ده ماخوذ', code: 'taken' }, { status: 409 });
  }

  const key = ownerKey();
  const profile = {
    handle,
    name: name || handle,
    bio: bio || '',
    question: question || '',
    paused: false,
    createdAt: Date.now(),
    ownerKeyHash: hashKey(key),
    v: 1,
  };
  await saveProfile(profile);

  const check = await getProfile(handle);
  if (!check || check.ownerKeyHash !== profile.ownerKeyHash) {
    return NextResponse.json({ error: 'الاسم ده ماخوذ', code: 'taken' }, { status: 409 });
  }

  return NextResponse.json({ ok: true, handle, key, managePath: `/manage/${handle}#k=${key}` });
}
