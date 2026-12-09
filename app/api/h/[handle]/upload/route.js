import { NextResponse } from 'next/server';
import { getProfile, writeBlob, stamp, rand, ipHash, hitLimit } from '@/lib/store';
import { HANDLE_RE } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const IMAGE_EXT = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' };
const AUDIO_EXT = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/aac': 'aac',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
};

const MAX_IMAGE = 900 * 1024;
const MAX_AUDIO = 4 * 1024 * 1024;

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

  const dataUrl = String(body.dataUrl || '');
  const match = dataUrl.match(
    /^data:(image\/(?:webp|png|jpeg)|audio\/[a-z0-9.+-]+(?:;codecs=[a-z0-9.+-]+)?);base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    return NextResponse.json({ error: 'الملف مش مقروء' }, { status: 400 });
  }

  const mime = match[1];
  const baseMime = mime.split(';')[0];
  const imageExt = IMAGE_EXT[baseMime];
  const audioExt = AUDIO_EXT[baseMime];
  if (!imageExt && !audioExt) {
    return NextResponse.json({ error: 'نوع الملف مش مدعوم' }, { status: 400 });
  }

  const bytes = Buffer.from(match[2], 'base64');
  if (!bytes.length) {
    return NextResponse.json({ error: 'الملف فاضي' }, { status: 400 });
  }

  const isImage = Boolean(imageExt);
  const cap = isImage ? MAX_IMAGE : MAX_AUDIO;
  if (bytes.length > cap) {
    return NextResponse.json(
      { error: isImage ? 'الصورة كبيرة، جرّب صورة أصغر.' : 'الملف الصوتي كبير، خليه أقل من ٤ ميجا.' },
      { status: 413 }
    );
  }

  const allowed = await hitLimit(handle, `up-${ipHash(req)}`, 24, 60);
  if (!allowed) {
    return NextResponse.json({ error: 'كترت الملفات، جرّب بعد شوية.' }, { status: 429 });
  }

  const ext = isImage ? imageExt : audioExt;
  const pathname = `u/${handle}/media/${stamp()}-${rand()}.${ext}`;
  const blob = await writeBlob(pathname, bytes, baseMime);

  return NextResponse.json({
    ok: true,
    media: {
      url: blob.url,
      kind: isImage ? 'image' : 'audio',
      mime: baseMime,
      bytes: bytes.length,
    },
  });
}
