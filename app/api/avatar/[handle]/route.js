import { getProfile, readBlob } from '@/lib/store';
import { HANDLE_RE } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  const { handle } = await params;
  if (!HANDLE_RE.test(handle)) return new Response('', { status: 404 });

  const profile = await getProfile(handle);
  if (!profile || !profile.avatarUrl) return new Response('', { status: 404 });

  const res = await readBlob(profile.avatarUrl);
  if (!res) return new Response('', { status: 404 });

  return new Response(res.body, {
    headers: {
      'content-type': res.headers.get('content-type') || 'image/webp',
      'cache-control': 'private, max-age=0, must-revalidate',
    },
  });
}
