'use client';

import { useState } from 'react';
import Link from 'next/link';

const MAX = 400;

export default function Composer({ handle, name, question, paused, viewerName = '' }) {
  const [text, setText] = useState('');
  const [signed, setSigned] = useState(false);
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const near = text.length > MAX * 0.85;

  async function send(event) {
    event.preventDefault();
    setError('');
    if (text.trim().length < 2) {
      setError('اكتب همستك الأول.');
      return;
    }
    setState('busy');
    try {
      const res = await fetch(`/api/h/${handle}/send`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, signed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'مش عارف أبعت دلوقتي، جرّب تاني.');
        setState('idle');
        return;
      }
      setState('sent');
    } catch {
      setError('مش قادر أوصل للسيرفر، جرّب تاني.');
      setState('idle');
    }
  }

  if (state === 'sent') {
    return (
      <div className="sent">
        <span className="sent-seal" aria-hidden="true" />
        <h2>وصلت.</h2>
        <p className="lede" style={{ maxWidth: '38ch' }}>
          {signed
            ? `${name} هيلاقيها في صندوقه، واسمك ظاهر عليها.`
            : `${name} هيلاقيها في صندوقه، ومن غير ما يعرف إنها منك.`}
        </p>
        <div className="cta-row" style={{ justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setText('');
              setState('idle');
            }}
          >
            ابعت همسة تانية
          </button>
          <Link className="btn btn-quiet" href={`/u/${handle}`}>
            رجوع لصفحة {name}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="stack">
      <div className="compose-head">
        <span className="kicker">همسة مجهولة</span>
        <h1 className="compose-title">همسة لـ {name}</h1>
        {question ? (
          <p className="lede">
            بيسأل: <span style={{ color: 'var(--ink)' }}>{question}</span>
          </p>
        ) : null}
      </div>

      {paused ? (
        <div className="empty">
          الاستقبال على الصفحة دي متوقف مؤقتًا. جرّب تاني بعدين.
        </div>
      ) : (
        <>
          {viewerName ? (
            <div className="toggle">
              <span>{signed ? 'باسمي' : 'مجهول'}</span>
              <button
                type="button"
                className="switch"
                role="switch"
                aria-checked={signed}
                aria-label="إظهار اسمي"
                onClick={() => setSigned((value) => !value)}
              />
            </div>
          ) : null}
          <textarea
            className="letter-input"
            value={text}
            maxLength={MAX}
            onChange={(e) => setText(e.target.value)}
            placeholder="اكتب همستك…"
            aria-label="نص الهمسة"
            autoFocus
          />
          <div className="compose-foot">
            <span className="counter" data-near={near} dir="ltr">
              {text.length} / {MAX}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Link className="btn btn-quiet btn-sm" href={`/u/${handle}`}>
                إلغاء
              </Link>
              <button className="btn btn-primary" type="submit" disabled={state === 'busy'}>
                {state === 'busy' ? 'بيبعت…' : 'ابعت الهمسة'}
              </button>
            </div>
          </div>
        </>
      )}

      {error ? <p className="err" role="alert">{error}</p> : null}

      <p className="form-note" style={{ marginBlockStart: 18 }}>
        {signed ? 'اسمك هيظهر مع الهمسة.' : 'اسمك مش بيظهر.'}
      </p>
    </form>
  );
}
