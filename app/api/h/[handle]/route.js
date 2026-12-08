import { NextResponse } from 'next/server';
import { getProfile, listMessages, publicProfile, publicMessage } from '@/lib/store';
import { HANDLE_RE } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  const { handle } = await params;
  if (!HANDLE_RE.test(handle)) {
    return NextResponse.json({ error: 'صفحة مش موجودة', code: 'free' }, { status: 404 });
  }
  const profile = await getProfile(handle);
  if (!profile) {
    return NextResponse.json({ error: 'صفحة مش موجودة', code: 'free' }, { status: 404 });
  }
  const messages = await listMessages(handle);
  const published = messages.filter((m) => m.status === 'published');
  return NextResponse.json({
    profile: publicProfile(profile, published.length),
    published: published.map(publicMessage),
  });
}
