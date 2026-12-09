import { NextResponse } from 'next/server';
import { getTokenIndex, getMessage, saveMessage } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// The page owner sees a gray tick on the private reply until the person who
// wrote the whisper opens /t/<token>. Opening it once is enough: the stamp
// stays, so a second visit does not change anything.

export async function POST(_req, { params }) {
  const { token } = await params;
  const pointer = await getTokenIndex(token);
  if (!pointer) return NextResponse.json({ error: 'مش موجود' }, { status: 404 });

  const message = await getMessage(pointer.handle, pointer.id);
  if (!message) return NextResponse.json({ error: 'مش موجود' }, { status: 404 });

  if (!message.privateReply) return NextResponse.json({ ok: true, read: false });
  if (message.privateReplyReadAt) {
    return NextResponse.json({ ok: true, read: true, at: message.privateReplyReadAt });
  }

  const at = Date.now();
  await saveMessage(pointer.handle, { ...message, privateReplyReadAt: at });
  return NextResponse.json({ ok: true, read: true, at });
}
