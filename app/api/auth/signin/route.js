import { NextResponse } from 'next/server';
import { getUserByEmail } from '@/lib/users';
import { verifyPassword, attachSession, publicUser } from '@/lib/auth';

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
  const user = await getUserByEmail(email);

  if (!user) return NextResponse.json({ error: 'الإيميل أو الباسورد غلط' }, { status: 401 });
  if (!user.passwordHash) {
    return NextResponse.json(
      { error: 'الحساب ده متسجل بجوجل. سجّل دخول بجوجل.' },
      { status: 401 }
    );
  }
  if (!verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: 'الإيميل أو الباسورد غلط' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, user: publicUser(user) });
  return attachSession(res, user.uid);
}
