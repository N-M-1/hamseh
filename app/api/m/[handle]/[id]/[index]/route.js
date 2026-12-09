import { getMessage, readBlob } from '@/lib/store';
import { HANDLE_RE } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const { handle, id, index } = await params;
  if (!HANDLE_RE.test(handle)) return new Response('', { status: 404 });

  const message = await getMessage(handle, id);
  if (!message) return new Response('', { status: 404 });

  const media = Array.isArray(message.media) ? message.media : [];
  const item = media[Number(index)];
  if (!item || !item.url) return new Response('', { status: 404 });

  const range = req.headers.get('range') || '';
  const res = await readBlob(item.url, range);
  if (!res) return new Response('', { status: 404 });

  const headers = {
    'content-type': item.mime || res.headers.get('content-type') || 'application/octet-stream',
    'cache-control': 'private, max-age=0, must-revalidate',
    'accept-ranges': 'bytes',
  };
  const length = res.headers.get('content-length');
  if (length) headers['content-length'] = length;
  const contentRange = res.headers.get('content-range');
  if (contentRange) headers['content-range'] = contentRange;

  return new Response(res.body, { status: range ? 206 : 200, headers });
}
