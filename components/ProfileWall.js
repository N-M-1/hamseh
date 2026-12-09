'use client';

import { useEffect, useState } from 'react';

function ConfirmDelete({ onConfirm, className = '' }) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      className={`btn btn-sm ${armed ? 'btn-danger' : 'btn-quiet'} ${className}`}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
    >
      {armed ? 'متأكد؟' : 'احذف'}
    </button>
  );
}

export default function ProfileWall({ owner, name, bio, question, messages }) {
  const [prompt, setPrompt] = useState(question || '');
  const [items, setItems] = useState(messages || []);
  const [form, setForm] = useState({ name: name || '', bio: bio || '', question: question || '' });
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const el = document.getElementById('wall-count');
    if (el) el.textContent = `${items.length} رد علني`;
  }, [items.length]);

  async function saveProfile(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'مش عارف أحفظ');
        setSaving(false);
        return;
      }
      setPrompt(form.question);
      window.location.reload();
    } catch {
      setError('مش عارف أحفظ');
      setSaving(false);
    }
  }

  async function dropQuestion() {
    const previous = prompt;
    setPrompt('');
    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: '' }),
      });
      if (!res.ok) throw new Error('fail');
    } catch {
      setPrompt(previous);
      setError('مش عارف أحذف');
    }
  }

  async function dropMessage(id) {
    const previous = items;
    setItems((list) => list.filter((m) => m.id !== id));
    try {
      const res = await fetch(`/api/me/msg/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('fail');
    } catch {
      setItems(previous);
      setError('مش عارف أحذف');
    }
  }

  async function addMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (text.length < 2 || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/me/wall', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'مش عارف أضيف');
        setBusy(false);
        return;
      }
      setItems((list) => [{ ...data.message, by: 'owner' }, ...list]);
      setDraft('');
    } catch {
      setError('مش عارف أضيف');
    }
    setBusy(false);
  }

  return (
    <>
      {owner ? (
        <details className="profile-edit">
          <summary className="btn btn-sm btn-ghost">تعديل البروفايل</summary>
          <form className="stack-sm" style={{ marginBlockStart: 14 }} onSubmit={saveProfile}>
            <div className="field">
              <span className="field-label">الاسم</span>
              <input
                className="input"
                value={form.name}
                maxLength={40}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>
            <div className="field">
              <span className="field-label">نبذة</span>
              <input
                className="input"
                value={form.bio}
                maxLength={160}
                onChange={(event) => setForm({ ...form, bio: event.target.value })}
              />
            </div>
            <div className="field">
              <span className="field-label">بيسألك</span>
              <input
                className="input"
                value={form.question}
                maxLength={120}
                onChange={(event) => setForm({ ...form, question: event.target.value })}
              />
            </div>
            <div className="cta-row" style={{ marginBlockStart: 2 }}>
              <button className="btn btn-primary btn-sm" type="submit" disabled={saving}>
                {saving ? 'بيحفظ…' : 'حفظ'}
              </button>
            </div>
          </form>
        </details>
      ) : null}

      {prompt ? (
        <div className="question-card rise rise-2">
          <span className="label">بيسألك</span>
          <span className="text">{prompt}</span>
          {owner ? (
            <div className="cta-row" style={{ marginBlockStart: 4, gap: 4 }}>
              <ConfirmDelete onConfirm={dropQuestion} />
            </div>
          ) : null}
        </div>
      ) : null}

      <section className="wall">
        {owner ? (
          <form className="cta-row" style={{ marginBlockStart: 0 }} onSubmit={addMessage}>
            <input
              className="input"
              style={{ flex: '1 1 240px', minWidth: 0 }}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="اكتب رسالة…"
              maxLength={400}
              aria-label="رسالة جديدة"
            />
            <button className="btn btn-primary" type="submit" disabled={busy || draft.trim().length < 2}>
              ضيف
            </button>
          </form>
        ) : null}

        {error ? <p className="err">{error}</p> : null}

        {items.length === 0 ? (
          <div className="empty">لسه مفيش ردود علنية. أول همسة ممكن تكون منك.</div>
        ) : (
          items.map((message) => (
            <article className="exchange rise" key={message.id}>
              <div className="letter">
                <div className="letter-body">{message.text}</div>
                <div className="letter-foot">
                  <span className="seal">
                    <span className="seal-dot" aria-hidden="true" />
                    {message.authorName || (message.by === 'owner' ? 'منك' : 'مجهولة')}
                  </span>
                  <span className="mono">ردّ علني</span>
                  {owner ? <ConfirmDelete onConfirm={() => dropMessage(message.id)} /> : null}
                </div>
              </div>
              {message.reply ? (
                <div className="reply">
                  <div className="reply-label">ردّ {name}</div>
                  <div className="reply-body">{message.reply}</div>
                </div>
              ) : null}
            </article>
          ))
        )}
      </section>
    </>
  );
}
