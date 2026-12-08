import { NextResponse } from 'next/server';
import { currentUserId, publicUser } from '@/lib/auth';
import { getUserById } from '@/lib/users';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const uid = await currentUserId();
  const user = uid ? await getUserById(uid) : null;
  return NextResponse.json({
    user: publicUser(user),
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  });
}
