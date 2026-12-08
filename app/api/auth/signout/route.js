import { NextResponse } from 'next/server';
import { dropSession } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  return dropSession(NextResponse.json({ ok: true }));
}
