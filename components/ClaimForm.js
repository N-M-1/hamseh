'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const HANDLE_RE = /^[a-z0-9_]{3,20}$/;

export default function ClaimForm() {
  const [handle, setHandle] = useState('');
  const [name, setName] = useState('');
  const [question, setQuestion] = useState('');
  const [check, setCheck] = useState('idle');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    setError('');
    if (!handle) {
      setCheck('idle');
      return;
    }
    if (!HANDLE_RE.test(handle)) {
      setCheck('invalid');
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
    }, 420);
    return () => clearTimeout(timer.current);
  }, [handle]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!HANDLE_RE.test(handle)) {
      setError('اللينك لازم يكون من ٣ لـ ٢٠ حرف إنجليزي صغير أو أرقام.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ handle, name, question }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'حصلت مشكلة، جرّب تاني.');
        setBusy(false);
        return;
      }
      try {
        localStorage.setItem(`hamseh:key:${data.handle}`, data.key);
      } catch {
        /* private mode */
      }
      setCreated({ ...data, url: `${window.location.origin}/manage/${data.handle}#k=${data.key}` });
    } catch {
      setError('مش قادر أوصل للسيرفر، جرّب تاني.');
    }
    setBusy(false);
  }

  if (created) {
    return (
      <div className="card stack rise">
        <div className="stack-sm">
          <span className="kicker">الصفحة جاهزة</span>
          <h2 className="card-title">صفحتك بقت على /u/{created.handle}</h2>
        </div>
        <div className="stack-sm">
          <span className="field-label">لينك لوحة التحكم — ده مفتاحك</span>
          <div
            className="input mono"
            style={{ display: 'flex', alignItems: 'center', height: 'auto', minHeight: 46, padding: '10px 12px', overflowWrap: 'anywhere', direction: 'ltr', textAlign: 'left', fontSize: '0.74rem' }}
          >
            {created.url}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigator.clipboard?.writeText(created.url)}
            >
              انسخ اللينك
            </button>
            <Link className="btn btn-primary btn-sm" href={`/manage/${created.handle}#k=${created.key}`}>
              افتح لوحة التحكم
            </Link>
          </div>
        </div>
        <p className="form-note">
          اللينك ده هو مفتاحك الوحيد — مفيش استرجاع بإيميل. احفظه في مكان آمن
          (ملاحظة على الموبايل أو مدير باسورد). اللي معاه اللينك يقدر يدخل على صفحتك.
        </p>
        <Link className="btn btn-quiet" href={`/u/${created.handle}`} style={{ justifySelf: 'start' }}>
          شوف صفحتك العامة
        </Link>
      </div>
    );
  }

  return (
    <form className="card stack" onSubmit={submit}>
      <div className="stack-sm">
        <span className="kicker">ابدأ في دقيقة</span>
        <h2 className="card-title">اعمل صفحتك</h2>
        <p className="card-sub">من غير إيميل ولا باسورد. اللينك هو كل حاجة.</p>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="handle">
          لينك صفحتك
          {check === 'checking' ? <span className="field-hint">بيسأل…</span> : null}
          {check === 'free' ? <span className="field-hint" style={{ color: 'var(--sage)' }}>متاح</span> : null}
          {check === 'taken' ? <span className="field-hint" style={{ color: 'var(--accent-ink)' }}>ماخوذ</span> : null}
        </label>
        <div className="prefix">
          <span className="prefix-tag">/u/</span>
          <input
            id="handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            placeholder="your_name"
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            required
          />
        </div>
        {check === 'invalid' ? <span className="field-hint">حروف إنجليزي صغيرة وأرقام و _ بس</span> : null}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="name">
          الاسم اللي يظهر على الصفحة
        </label>
        <input
          id="name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="اسمك أو لقبك"
          maxLength={40}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="question">
          سؤال تفتح بيه الباب
          <span className="field-hint">اختياري</span>
        </label>
        <input
          id="question"
          className="input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="مثال: إيه أول انطباع أخدته عني؟"
          maxLength={120}
        />
      </div>

      {error ? <p className="err" role="alert">{error}</p> : null}

      <button className="btn btn-primary" type="submit" disabled={busy || !handle}>
        {busy ? 'بيتعمل…' : 'اعمل الصفحة'}
      </button>
      <p className="form-note">
        بالاستمرار انت موافق على القواعد: مفيش لينكات ولا أرقام ولا سب. الصفحة
        مجانية ومفيش إعلانات.
      </p>
    </form>
  );
}
