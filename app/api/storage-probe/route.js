import { NextResponse } from 'next/server';
import { list } from '@vercel/blob';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Temporary: reports whether the blob store can be listed and read at all while
// it is suspended. Removed once storage is settled.
export async function GET() {
  const out = { at: Date.now() };
  try {
    const result = await list({ prefix: 'u/', limit: 5 });
    out.listOk = true;
    out.count = result.blobs.length;
    out.sample = result.blobs.slice(0, 2).map((b) => ({ pathname: b.pathname, size: b.size }));
    if (result.blobs[0]) {
      const res = await fetch(result.blobs[0].url, {
        headers: { authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` },
        cache: 'no-store',
      });
      out.readStatus = res.status;
      out.readBytes = Number(res.headers.get('content-length')) || null;
    }
  } catch (error) {
    out.listOk = false;
    out.error = String((error && error.message) || error).slice(0, 300);
  }
  return NextResponse.json(out);
}
