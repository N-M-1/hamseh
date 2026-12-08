'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ManageEntry() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  function open(event) {
    event.preventDefault();
    setError('');
    const raw = value.trim();
    const match = raw.match(/\/manage\/([A-Za-z0-9_]{3,20})(?:[#?].*?k=([A-Za-z0-9_-]+))?/) ||
      raw.match(/^([A-Za-z0-9_]{3,20})#k=([A-Za-z0-9_-]+)$/);
    if (!match) {
      setError('الصق لينك لوحة التحكم كامل (فيه /manage/اسمك#k=...).');
      return;
    }
    const handle = match[1];
    const key = match[2];
    if (!key) {
      setError('اللينك ناقص المفتاح (#k=...). من غير المفتاح مش هقدر أفتح.');
      return;
    }
    try {
      localStorage.setItem(`hamseh:key:${handle}`, key);
    } catch {
      /* ignore */
    }
    router.push(`/manage/${handle}#k=${key}`);
  }

  return (
    <div className="shell compose-wrap" style={{ maxWidth: 560 }}>
      <div className="stack">
        <span className="kicker">لوحة التحكم</span>
        <h1 className="compose-title">افتح صندوقك</h1>
        <p className="lede">
          مفيش إيميل ولا باسورد. الصلاحية بتيجي من لينك الدخول اللي أخدته وقت
          إنشاء الصفحة — الصقه هنا.
        </p>
        <form className="card stack" onSubmit={open}>
          <div className="field">
            <label className="field-label" htmlFor="manage-link">
              لينك الدخول
            </label>
            <input
              id="manage-link"
              className="input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="https://hamseh.vercel.app/manage/اسمك#k=..."
              spellCheck={false}
              dir="ltr"
              style={{ textAlign: 'left', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}
            />
          </div>
          {error ? <p className="err" role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit">
            افتح
          </button>
          <p className="form-note">
            لو ضيّعت اللينك، مفيش استرجاع — دي حماية لصندوقك. تقدر تعمل صفحة
            جديدة في أي وقت.
          </p>
        </form>
        <Link className="btn btn-quiet" href="/" style={{ justifySelf: 'start' }}>
          ← اعمل صفحة جديدة
        </Link>
      </div>
    </div>
  );
}
