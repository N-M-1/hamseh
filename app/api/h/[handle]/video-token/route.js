import { NextResponse } from 'next/server';
import { handleUpload } from '@vercel/blob/client';
import { getProfile, ipHash, hitLimit } from '@/lib/store';
import { HANDLE_RE } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_VIDEO = 25 * 1024 * 1024;
const TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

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

  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(`u/${handle}/media/`)) {
          throw new Error('مسار غلط');
        }
        return {
          allowedContentTypes: TYPES,
          maximumSizeInBytes: MAX_VIDEO,
          addRandomSuffix: false,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(json);
  } catch (err) {
    return NextResponse.json({ error: 'مش عارف أرفع الفيديو.' }, { status: 400 });
  }
}
