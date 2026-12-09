import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProfile, listMessages } from '@/lib/store';
import { currentUserId } from '@/lib/auth';
import CopyButton from '@/components/CopyButton';
import ProfileWall from '@/components/ProfileWall';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const profile = await getProfile(handle);
  if (!profile) return { title: 'صفحة مش موجودة' };
  return {
    title: `${profile.name} (@${handle})`,
    description: profile.question || `ابعت همسة مجهولة لـ ${profile.name}.`,
    openGraph: { title: `${profile.name} على همسة`, description: profile.question || 'ابعت همسة مجهولة.' },
  };
}

export default async function ProfilePage({ params }) {
  const { handle } = await params;
  const profile = await getProfile(handle);
  if (!profile) notFound();

  const messages = await listMessages(handle);
  const published = messages.filter((m) => m.status === 'published');
  const uid = await currentUserId();
  const owner = Boolean(uid && profile.ownerId === uid);

  return (
    <div className="shell">
      <header className="profile-head">
        <div className="profile-top">
          <div className="rise">
            <span className="handle" dir="ltr">/u/{handle}</span>
            <div>
              <img
                className="avatar avatar-lg"
                src={`/api/avatar/${handle}?v=${profile.avatarV || 0}`}
                alt=""
              />
            </div>
            <h1 className="profile-name">{profile.name}</h1>
            {profile.bio ? <p className="profile-bio">{profile.bio}</p> : null}
            <p className="mono" id="wall-count" style={{ marginBlockStart: 8 }}>
              {published.length} رد علني
            </p>
          </div>

          <span className={`chip ${profile.paused ? 'chip-off' : 'chip-live'}`}>
            <span className="chip-dot" />
            {profile.paused ? 'الاستقبال متوقف' : 'بيستقبل همسات'}
          </span>
        </div>

        <div className="cta-row rise rise-3">
          {profile.paused ? (
            <button className="btn btn-primary" type="button" disabled>
              الاستقبال متوقف
            </button>
          ) : (
            <Link className="btn btn-primary" href={`/u/${handle}/send`}>
              ابعت همسة
            </Link>
          )}
          <CopyButton text={`/u/${handle}`} label="انسخ اللينك" />
        </div>
      </header>

      <hr className="rule" style={{ marginBlockStart: 30 }} />

      <ProfileWall
        handle={handle}
        owner={owner}
        avatarV={profile.avatarV || 0}
        name={profile.name}
        bio={profile.bio || ''}
        question={profile.question || ''}
        messages={published.map((m) => ({
          id: m.id,
          text: m.text,
          media: Array.isArray(m.media) ? m.media : [],
          reply: m.reply || '',
          by: m.by || '',
          authorName: m.authorName || '',
          authorHandle: m.authorHandle || '',
          authorAlias: m.authorAlias || '',
        }))}
      />

      <div style={{ height: 40 }} />
    </div>
  );
}
