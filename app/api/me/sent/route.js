import { NextResponse } from 'next/server';
import { getProfile, getMessage, listSentIndex } from '@/lib/store';
import { currentUserId } from '@/lib/auth';
import { getUserById } from '@/lib/users';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const uid = await currentUserId();
  if (!uid) return NextResponse.json({ error: 'محتاج تسجيل دخول', code: 'auth' }, { status: 401 });

  const pointers = await listSentIndex(uid, 60);
  const names = new Map();
  const rows = await Promise.all(
    pointers.map(async (pointer) => {
      const message = await getMessage(pointer.handle, pointer.id);
      if (!message) return null;
      if (!names.has(pointer.handle)) {
        const profile = await getProfile(pointer.handle);
        names.set(pointer.handle, profile ? profile.name : pointer.handle);
      }
      return {
        id: message.id,
        handle: pointer.handle,
        pageName: names.get(pointer.handle) || pointer.handle,
        text: message.text || '',
        media: Array.isArray(message.media) ? message.media : [],
        createdAt: message.createdAt,
        reply: message.reply || '',
        repliedAt: message.repliedAt || null,
        privateReply: message.privateReply || '',
        privateReplyAt: message.privateReplyAt || null,
      };
    })
  );

  return NextResponse.json({
    sent: rows.filter(Boolean).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
  });
}
