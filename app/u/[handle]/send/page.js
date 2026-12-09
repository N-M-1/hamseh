import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProfile } from '@/lib/store';
import { currentUserId } from '@/lib/auth';
import { getUserById } from '@/lib/users';
import Composer from '@/components/Composer';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const profile = await getProfile(handle);
  return { title: profile ? `همسة لـ ${profile.name}` : 'صفحة مش موجودة' };
}

export default async function SendPage({ params }) {
  const { handle } = await params;
  const profile = await getProfile(handle);
  if (!profile) notFound();

  const uid = await currentUserId();
  const viewer = uid ? await getUserById(uid) : null;

  return (
    <div className="shell compose-wrap">
      <Link href={`/u/${handle}`} className="mono" style={{ textDecoration: 'none' }}>
        → {profile.name}
      </Link>
      <div style={{ marginBlockStart: 18 }}>
        <Composer
          handle={handle}
          name={profile.name}
          question={profile.question || ''}
          paused={!!profile.paused}
          viewerName={viewer && viewer.name ? viewer.name : ''}
        />
      </div>
    </div>
  );
}
