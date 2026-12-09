import { NextResponse } from 'next/server';
import { getProfile, ipHash, hitLimit, stamp, rand, uploadURL } from '@/lib/store';
import { HANDLE_RE } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_VIDEO = 25 * 1024 * 1024;
const TYPES = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };

// The browser uploads a video straight to storage with a signed URL, so a big
// file never has to pass through a serverless function body limit.
export async function POST(req, { params }) {
  const { handle } = await params;
  if (!HANDLE_RE.test(handle)) {
    return NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 });
  }

  const profile = await getProfile(handle);
  if (!profile) return NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 });
  if (profile.paused) {
    return NextResponse.json({ error: 'الاستقبال متوقف على الصفحة دي دلوقتي.' }, { status: 403 });
  }

  const allowed = await hitLimit(handle, `up-${ipHash(req)}`, 24, 60);
  if (!allowed) {
    return NextResponse.json({ error: 'كترت الملفات، جرّب بعد شوية.' }, { status: 429 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const type = String(body.type || '');
  const size = Number(body.size) || 0;
  const ext = TYPES[type];
  if (!ext) return NextResponse.json({ error: 'نوع الفيديو مش مدعوم' }, { status: 400 });
  if (size > MAX_VIDEO) {
    return NextResponse.json({ error: 'الفيديو كبير، خليه أقل من ٢٥ ميجا.' }, { status: 413 });
  }

  const pathname = `u/${handle}/media/${stamp()}-${rand()}.${ext}`;
  try {
    const uploadUrl = await uploadURL(pathname);
    return NextResponse.json({ ok: true, path: pathname, uploadUrl });
  } catch {
    return NextResponse.json({ error: 'مش عارف أرفع الفيديو.' }, { status: 400 });
  }
}
