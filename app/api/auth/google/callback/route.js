import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getUserByEmail, createUser } from '@/lib/users';
import { attachSession } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const origin = new URL(req.url).origin;
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const jar = await cookies();
  const expected = jar.get('h_oauth_state')?.value;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/?auth=off`);
  }
  if (!code || !state || state !== expected) {
    return NextResponse.redirect(`${origin}/?auth=state`);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    const tokens = await tokenRes.json();
    if (!tokens.access_token) return NextResponse.redirect(`${origin}/?auth=token`);

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await profileRes.json();
    const email = String(profile.email || '').toLowerCase();
    if (!email) return NextResponse.redirect(`${origin}/?auth=email`);

    let user = await getUserByEmail(email);
    if (!user) {
      user = await createUser({ email, name: profile.name || '', provider: 'google' });
    }

    const target = user.handle ? '/inbox' : '/?welcome=1';
    const res = NextResponse.redirect(`${origin}${target}`);
    return attachSession(res, user.uid);
  } catch {
    return NextResponse.redirect(`${origin}/?auth=error`);
  }
}
