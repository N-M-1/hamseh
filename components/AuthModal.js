'use client';

import { useEffect, useRef, useState } from 'react';

export default function AuthModal({ open, mode, google, setMode, onClose, onDone }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const first = useRef(null);

  const signup = mode === 'signup';

  useEffect(() => {
    if (!open) return;
    setError('');
    const timer = setTimeout(() => first.current?.focus(), 80);
    function onKey(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch(signup ? '/api/auth/signup' : '/api/auth/signin', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'حصلت مشكلة، جرّب تاني');
        setBusy(false);
        return;
      }
      await onDone();
      onClose();
    } catch {
      setError('مش قادر أوصل للسيرفر');
    }
    setBusy(false);
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={signup ? 'إنشاء حساب' : 'تسجيل الدخول'}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal-x" onClick={onClose} aria-label="إغلاق">
          ×
        </button>

        <div className="modal-head">
          <h2>{signup ? 'اعمل حساب' : 'تسجيل الدخول'}</h2>
          <p>{signup ? 'عشان يكون لك صندوق وارد.' : 'ادخل على صندوقك.'}</p>
        </div>

        {google ? (
          <>
            <a className="btn-google" href="/api/auth/google">
              <span className="g-dot" aria-hidden="true">G</span>
              المتابعة بجوجل
            </a>
            <div className="modal-or"><span>أو</span></div>
          </>
        ) : null}

        <form className="stack-sm" onSubmit={submit}>
          {signup ? (
            <input
              className="input"
              placeholder="الاسم"
              value={name}
              maxLength={40}
              onChange={(event) => setName(event.target.value)}
            />
          ) : null}
          <input
            className="input"
            type="email"
            placeholder="الإيميل"
            value={email}
            dir="ltr"
            style={{ textAlign: 'left' }}
            onChange={(event) => setEmail(event.target.value)}
            ref={first}
            required
          />
          <input
            className="input"
            type="password"
            placeholder={signup ? 'باسورد (٨ حروف على الأقل)' : 'الباسورد'}
            value={password}
            dir="ltr"
            style={{ textAlign: 'left' }}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error ? <p className="err" role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? '…' : signup ? 'اعمل الحساب' : 'دخول'}
          </button>
        </form>

        <button
          type="button"
          className="modal-switch"
          onClick={() => {
            setError('');
            setMode(signup ? 'signin' : 'signup');
          }}
        >
          {signup ? 'عندك حساب؟ سجّل دخول' : 'معندكش حساب؟ اعمل واحد'}
        </button>
      </div>
    </div>
  );
}
