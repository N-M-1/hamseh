import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getTokenIndex, getMessage, getProfile, saveMessage, looksLikeBrowser } from '@/lib/store';
import { formatStamp } from '@/lib/format';
import MessageMedia from '@/components/MessageMedia';
import CopyButton from '@/components/CopyButton';
import ReadBeacon from '@/components/ReadBeacon';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'همستك',
  robots: { index: false, follow: false },
};

export default async function FollowPage({ params }) {
  const { token } = await params;
  const pointer = await getTokenIndex(token);
  if (!pointer) notFound();

  const message = await getMessage(pointer.handle, pointer.id);
  if (!message) notFound();

  // Someone opened the link in a browser: that is the read the page owner sees
  // as two blue ticks. Recorded once and kept.
  const ua = (await headers()).get('user-agent') || '';
  if (message.privateReply && !message.privateReplyReadAt && looksLikeBrowser(ua)) {
    message.privateReplyReadAt = Date.now();
    await saveMessage(pointer.handle, message);
  }

  const profile = await getProfile(pointer.handle);
  const pageName = profile ? profile.name : pointer.handle;
  const hasReply = Boolean(message.reply || message.privateReply);

  return (
    <div className="shell compose-wrap">
      <Link href={`/u/${pointer.handle}`} className="mono" style={{ textDecoration: 'none' }}>
        → {pageName}
      </Link>

      {message.privateReply ? <ReadBeacon token={token} /> : null}

      <div className="stack" style={{ marginBlockStart: 18 }}>
        <div className="compose-head">
          <span className="kicker">همستك</span>
          <h1 className="compose-title">اللي بعتّه لـ {pageName}</h1>
        </div>

        <article className="letter">
          <MessageMedia handle={pointer.handle} id={message.id} media={message.media || []} />
          {message.text ? <div className="letter-body">{message.text}</div> : null}
          <div className="letter-foot">
            <span className="seal">{message.authorName || message.authorAlias || 'مجهولة'}</span>
            <span className="mono">{formatStamp(message.createdAt)}</span>
          </div>
        </article>

        {message.reply ? (
          <div className="reply" data-private="false">
            <div className="reply-label">رد {pageName} — علني</div>
            <div className="reply-body">{message.reply}</div>
          </div>
        ) : null}

        {message.privateReply ? (
          <div className="reply" data-private="true">
            <div className="reply-label">رد خاص — بينك وبين {pageName} بس</div>
            <div className="reply-body">{message.privateReply}</div>
          </div>
        ) : null}

        {!hasReply ? (
          <div className="empty">لسه مفيش رد. الرد هيتكتب هنا، وحد غيرك مش هيشوف اللينك ده.</div>
        ) : null}

        <div className="share-link">
          <div className="share-link-head">
            <span className="kicker">لينك الرد</span>
            <CopyButton
              text={`/t/${token}`}
              label="انسخ اللينك"
              copiedLabel="اتنسخ ✓"
              className="btn btn-ghost btn-sm"
            />
          </div>
          <p className="lede" style={{ maxWidth: '42ch' }}>
            اللي كتب الهمسة هو اللي باعت اللينك ده. أي حد يفتحه بيشوف نفس الرد ده.
          </p>
        </div>
      </div>
    </div>
  );
}
