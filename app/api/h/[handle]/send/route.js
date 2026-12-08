import { NextResponse } from 'next/server';
import { getProfile, saveMessage, newId, ipHash, hitLimit } from '@/lib/store';
import { HANDLE_RE, cleanText, moderate } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req, { params }) {
  const { handle } = await params;
  if (!HANDLE_RE.test(handle)) {
    return NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 });
  }

  const profile = await getProfile(handle);
  if (!profile) {
    return NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 });
  }
  if (profile.paused) {
    return NextResponse.json({ error: 'الاستقبال متوقف على الصفحة دي دلوقتي.' }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const text = cleanText(body.text, 400);
  if (text.length < 2) {
    return NextResponse.json({ error: 'اكتب همستك الأول.' }, { status: 400 });
  }

  const verdict = moderate(text);
  if (!verdict.ok) {
    return NextResponse.json({ error: verdict.reason }, { status: 400 });
  }

  const ip = ipHash(req);
  const allowed = await hitLimit(handle, ip, 6, 60);
  if (!allowed) {
    return NextResponse.json(
      { error: 'وصلت حد الرسايل من الجهاز ده. جرّب تاني بعد شوية.' },
      { status: 429 }
    );
  }

  const message = {
    id: newId(),
    text,
    createdAt: Date.now(),
    status: 'new',
    reply: '',
    repliedAt: null,
    ipHash: ip,
  };
  await saveMessage(handle, message);
  return NextResponse.json({ ok: true });
}
