import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProfile, listMessages } from '@/lib/store';
import CopyButton from '@/components/CopyButton';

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

  return (
    <div className="shell">
      <header className="profile-head">
        <div className="profile-top">
          <div className="rise">
            <span className="handle" dir="ltr">/u/{handle}</span>
            <h1 className="profile-name">{profile.name}</h1>
            {profile.bio ? <p className="profile-bio">{profile.bio}</p> : null}
            <p className="mono" style={{ marginBlockStart: 8 }}>
              {published.length} رد علني
            </p>
          </div>

          <span className={`chip ${profile.paused ? 'chip-off' : 'chip-live'}`}>
            <span className="chip-dot" />
            {profile.paused ? 'الاستقبال متوقف' : 'بيستقبل همسات'}
          </span>
        </div>

        {profile.question ? (
          <div className="question-card rise rise-2">
            <span className="label">بيسألك</span>
            <span className="text">{profile.question}</span>
          </div>
        ) : null}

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

      <section className="wall">
        {published.length === 0 ? (
          <div className="empty">لسه مفيش ردود علنية. أول همسة ممكن تكون منك.</div>
        ) : (
          published.map((message) => (
            <article className="exchange rise" key={message.id}>
              <div className="letter">
                <div className="letter-body">{message.text}</div>
                <div className="letter-foot">
                  <span className="seal">
                    <span className="seal-dot" aria-hidden="true" />
                    مجهولة
                  </span>
                  <span className="mono">ردّ علني</span>
                </div>
              </div>
              {message.reply ? (
                <div className="reply">
                  <div className="reply-label">ردّ {profile.name}</div>
                  <div className="reply-body">{message.reply}</div>
                </div>
              ) : null}
            </article>
          ))
        )}
      </section>

      <div style={{ height: 40 }} />
    </div>
  );
}
