import { getProfile, readBlob } from '@/lib/store';
import { HANDLE_RE } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEFAULT_AVATAR = '/avatar-default.webp';

function useDefault() {
  return new Response(null, {
    status: 302,
    headers: {
      location: DEFAULT_AVATAR,
      'cache-control': 'private, max-age=0, must-revalidate',
    },
  });
}

export async function GET(_req, { params }) {
  const { handle } = await params;
  if (!HANDLE_RE.test(handle)) return useDefault();

  const profile = await getProfile(handle);
  if (!profile || !profile.avatarUrl) return useDefault();

  const res = await readBlob(profile.avatarUrl);
  if (!res) return useDefault();

  return new Response(res.body, {
    headers: {
      'content-type': res.headers.get('content-type') || 'image/webp',
      'cache-control': 'private, max-age=0, must-revalidate',
    },
  });
}
