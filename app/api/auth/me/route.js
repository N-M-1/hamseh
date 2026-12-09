import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { COOKIE, currentUserId, publicUser, sessionAgeDays, attachSession } from '@/lib/auth';
import { getUserByIdStable } from '@/lib/users';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RENEW_BEFORE_DAYS = 60;

export async function GET() {
  const uid = await currentUserId();
  const user = uid ? await getUserByIdStable(uid) : null;

  // A signed-in visitor who is running out of time gets a fresh cookie, so the
  // session follows them instead of expiring under them.
  const token = (await cookies()).get(COOKIE)?.value;
  const daysLeft = sessionAgeDays(token);
  const renew = Boolean(uid && user && daysLeft !== null && daysLeft < RENEW_BEFORE_DAYS);

  // The cookie is fine but the record could not be read this time. Say so
  // instead of reporting a signed-out visitor.
  if (uid && !user) {
    return NextResponse.json(
      { error: 'lookup', retry: true, google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) },
      { status: 503 }
    );
  }

  const res = NextResponse.json({
    user: publicUser(user),
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    renew,
  });
  if (renew) return attachSession(res, uid);
  return res;
}
