import { NextResponse } from 'next/server';
import { createUser, getUserByEmail } from '@/lib/users';
import { hashPassword, attachSession, publicUser, validEmail } from '@/lib/auth';
import { cleanLine } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const name = cleanLine(body.name, 40);

  if (!validEmail(email)) return NextResponse.json({ error: 'اكتب إيميل صح' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'الباسورد ٨ حروف على الأقل' }, { status: 400 });
  if (await getUserByEmail(email)) {
    return NextResponse.json({ error: 'الإيميل ده مسجل بالفعل، سجّل دخول' }, { status: 409 });
  }

  const user = await createUser({ email, name, passwordHash: hashPassword(password) });
  const res = NextResponse.json({ ok: true, user: publicUser(user) });
  return attachSession(res, user.uid);
}
