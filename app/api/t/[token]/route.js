import { NextResponse } from 'next/server';
import { getTokenIndex, getMessage, getProfile } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  const { token } = await params;
  const pointer = await getTokenIndex(token);
  if (!pointer) return NextResponse.json({ error: 'مش موجود' }, { status: 404 });

  const message = await getMessage(pointer.handle, pointer.id);
  if (!message) return NextResponse.json({ error: 'مش موجود' }, { status: 404 });

  const profile = await getProfile(pointer.handle);
  return NextResponse.json({
    handle: pointer.handle,
    pageName: profile ? profile.name : pointer.handle,
    text: message.text || '',
    media: Array.isArray(message.media) ? message.media : [],
    createdAt: message.createdAt,
    reply: message.reply || '',
    privateReply: message.privateReply || '',
  });
}
