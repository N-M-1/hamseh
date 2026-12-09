'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatStamp } from '@/lib/format';
import { useAuth } from '@/components/AuthProvider';

const KEY = 'hamseh:sent';

function label(item) {
  if (item.text) return item.text.replace(/\s+/g, ' ');
  const media = Array.isArray(item.media) ? item.media : [];
  const hasImage = media.some((m) => m.kind === 'image');
  const hasAudio = media.some((m) => m.kind === 'audio');
  const hasVideo = media.some((m) => m.kind === 'video');
  if (hasVideo && hasAudio) return 'فيديو وڤويس';
  if (hasVideo && hasImage) return 'صورة وفيديو';
  if (hasVideo) return 'فيديو';
  if (hasImage && hasAudio) return 'صورة وڤويس';
  if (hasImage) return 'صورة';
  if (hasAudio) return 'ڤويس';
  return 'همسة';
}

function Card({ item }) {
  return (
    <article className="sent-item">
      <div className="sent-item-head">
        <Link className="mono" href={`/u/${item.handle}`} style={{ textDecoration: 'none' }}>
          → {item.pageName}
        </Link>
        <span className="mono">{formatStamp(item.createdAt)}</span>
      </div>
      <div className="sent-item-body">{label(item)}</div>

      {item.reply ? (
        <div className="reply" data-private="false">
          <div className="reply-label">رد علني</div>
          <div className="reply-body">{item.reply}</div>
        </div>
      ) : null}

      {item.privateReply ? (
        <div className="reply" data-private="true">
          <div className="reply-label">رد خاص — بينك وبين {item.pageName} بس</div>
          <div className="reply-body">{item.privateReply}</div>
        </div>
      ) : null}

      {!item.reply && !item.privateReply ? <div className="sent-item-foot">لسه مفيش رد.</div> : null}
    </article>
  );
}

export default function SentList() {
  const { user } = useAuth();
  const [account, setAccount] = useState([]);
  const [device, setDevice] = useState([]);
  const [state, setState] = useState('loading');

  useEffect(() => {
    let alive = true;

    async function loadAccount() {
      if (!user) return [];
      const res = await fetch('/api/me/sent', { cache: 'no-store' });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json.sent) ? json.sent : [];
    }

    async function loadDevice() {
      let tokens = [];
      try {
        tokens = JSON.parse(window.localStorage.getItem(KEY) || '[]');
      } catch {
        tokens = [];
      }
      if (!Array.isArray(tokens)) tokens = [];
      const rows = await Promise.all(
        tokens.slice(0, 20).map((entry) =>
          fetch(`/api/t/${entry.token}`, { cache: 'no-store' })
            .then((res) => (res.ok ? res.json() : null))
            .catch(() => null)
        )
      );
      return rows.filter(Boolean);
    }

    Promise.all([loadAccount(), loadDevice()])
      .then(([accountRows, deviceRows]) => {
        if (!alive) return;
        setAccount(accountRows);
        setDevice(deviceRows);
        setState('ready');
      })
      .catch(() => alive && setState('error'));

    return () => {
      alive = false;
    };
  }, [user]);

  if (state === 'loading') return <div className="empty">بيفتح…</div>;
  if (state === 'error') return <div className="empty">حصلت مشكلة، حدّث الصفحة.</div>;

  return (
    <div className="stack">
      <div className="compose-head">
        <span className="kicker">همساتي</span>
        <h1 className="compose-title">الهمسات اللي بعتّها</h1>
        <p className="lede">الردود اللي جات لك بتظهر هنا — العلنية والخاصة.</p>
      </div>

      {account.length ? (
        <div className="stack-sm">
          {account.map((item) => (
            <Card key={`a-${item.handle}-${item.id}`} item={item} />
          ))}
        </div>
      ) : null}

      {device.length ? (
        <div className="stack-sm">
          {device.map((item, index) => (
            <Card key={`d-${index}`} item={item} />
          ))}
        </div>
      ) : null}

      {!account.length && !device.length ? (
        <div className="empty">
          لسه مفيش همسات. الهمسة اللي تبعتها من الجهاز ده بتتحفظ هنا، واللينك اللي بيطلع لك بعد الإرسال بيفتحها من أي مكان.
        </div>
      ) : null}
    </div>
  );
}
