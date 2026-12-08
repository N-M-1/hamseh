'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';

const HANDLE_RE = /^[a-z0-9_]{3,20}$/;

export default function ClaimForm() {
  const { user, ready, openAuth, refresh } = useAuth();
  const [handle, setHandle] = useState('');
  const [question, setQuestion] = useState('');
  const [check, setCheck] = useState('idle');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    setError('');
    if (!handle || !HANDLE_RE.test(handle)) {
      setCheck(handle ? 'invalid' : 'idle');
      return;
    }
    setCheck('checking');
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/h/${handle}`, { cache: 'no-store' });
        setCheck(res.status === 404 ? 'free' : 'taken');
      } catch {
        setCheck('idle');
      }
    }, 400);
    return () => clearTimeout(timer.current);
  }, [handle]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!user) {
      openAuth('signup');
      return;
    }
    if (!HANDLE_RE.test(handle)) {
      setError('من ٣ لـ ٢٠ حرف إنجليزي صغير');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ handle, question }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'حصلت مشكلة');
        setBusy(false);
        return;
      }
      await refresh();
      setCreated(data.handle);
    } catch {
      setError('مش قادر أوصل للسيرفر');
    }
    setBusy(false);
  }

  if (!ready) return <div className="claim-card skeleton" aria-hidden="true" />;

  if (created) {
    return (
      <div className="claim-card stack-sm rise">
        <p className="claim-title">صفحتك جاهزة</p>
        <div className="claim-link" dir="ltr">/u/{created}</div>
        <div className="row-gap">
          <Link className="btn btn-primary" href="/inbox">
            افتح صندوقي
          </Link>
          <Link className="btn btn-ghost" href={`/u/${created}`}>
            شوف صفحتي
          </Link>
        </div>
      </div>
    );
  }

  if (user?.handle) {
    return (
      <div className="claim-card stack-sm rise">
        <p className="claim-title">صفحتك: <span dir="ltr">/u/{user.handle}</span></p>
        <div className="row-gap">
          <Link className="btn btn-primary" href="/inbox">
            صندوقي
          </Link>
          <Link className="btn btn-ghost" href={`/u/${user.handle}`}>
            صفحتي
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form className="claim-card" onSubmit={submit}>
      <div className="prefix">
        <span className="prefix-tag">/u/</span>
        <input
          value={handle}
          onChange={(event) => setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
          placeholder="اسمك"
          maxLength={20}
          autoComplete="off"
          spellCheck={false}
          aria-label="لينك صفحتك"
        />
      </div>
      <input
        className="input"
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        placeholder="سؤال تسأله للناس (اختياري)"
        maxLength={120}
        aria-label="سؤالك"
      />
      {error ? <p className="err" role="alert">{error}</p> : null}
      <button className="btn btn-primary" type="submit" disabled={busy}>
        {busy ? '…' : check === 'taken' ? 'الاسم ماخوذ' : user ? 'اعمل صفحتي' : 'ابدأ'}
      </button>
      <p className="claim-foot">
        {user ? 'دقيقة واحدة.' : 'محتاج حساب صغير الأول — بجوجل أو إيميل.'}
      </p>
    </form>
  );
}
