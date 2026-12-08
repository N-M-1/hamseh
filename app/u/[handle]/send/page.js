import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProfile } from '@/lib/store';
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

  return (
    <div className="shell compose-wrap">
      <Link href={`/u/${handle}`} className="mono" style={{ textDecoration: 'none' }}>
        → رجوع لصفحة {profile.name}
      </Link>
      <div style={{ marginBlockStart: 18 }}>
        <Composer
          handle={handle}
          name={profile.name}
          question={profile.question || ''}
          paused={!!profile.paused}
        />
      </div>
    </div>
  );
}
