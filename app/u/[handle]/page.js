import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProfile, listMessages } from '@/lib/store';
import { formatDay } from '@/lib/format';
import CopyButton from '@/components/CopyButton';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const profile = await getProfile(handle);
  if (!profile) return { title: 'صفحة مش موجودة' };
  return {
    title: `${profile.name} (@${handle})`,
    description: profile.bio || `ابعت همسة مجهولة لـ ${profile.name} — من غير ما يعرف مين انت.`,
    openGraph: {
      title: `${profile.name} على همسة`,
      description: profile.question || profile.bio || 'ابعت همسة مجهولة.',
    },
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
            <span className="handle">/u/{handle}</span>
            <h1 className="profile-name">{profile.name}</h1>
            {profile.bio ? <p className="profile-bio">{profile.bio}</p> : null}
            <div className="stats">
              <div className="stat">
                <b>{published.length}</b>
                <span>رد علني</span>
              </div>
              <div className="stat">
                <b>{formatDay(profile.createdAt)}</b>
                <span>بدأ الصفحة</span>
              </div>
              <div className="stat">
                <b>{profile.paused ? 'متوقف' : 'شغال'}</b>
                <span>الاستقبال</span>
              </div>
            </div>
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
              الاستقبال متوقف دلوقتي
            </button>
          ) : (
            <Link className="btn btn-primary" href={`/u/${handle}/send`}>
              ابعت همسة
            </Link>
          )}
          <CopyButton text={`/u/${handle}`} label="انسخ اللينك" />
          <Link className="btn btn-quiet btn-sm" href="/">
            اعمل صفحتك انت كمان
          </Link>
        </div>
      </header>

      <hr className="rule" style={{ marginBlockStart: 34 }} />

      <section className="wall">
        <div className="section-head">
          <span className="kicker">الحيطة</span>
          <h2 className="section-title" style={{ fontSize: '1.5rem' }}>
            اللي اتقال واترد عليه
          </h2>
        </div>

        {published.length === 0 ? (
          <div className="empty">
            لسه مفيش ردود علنية. أول همسة ممكن تكون منك.
          </div>
        ) : (
          published.map((message) => (
            <article className="exchange rise" key={message.id}>
              <div className="letter">
                <div className="letter-body">{message.text}</div>
                <div className="letter-foot">
                  <span className="seal">
                    <span className="seal-dot" aria-hidden="true" />
                    همسة مجهولة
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
