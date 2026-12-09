'use client';

import { useEffect, useRef, useState } from 'react';
import MessageMedia from '@/components/MessageMedia';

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

export default function ProfileWall({ handle, owner, name, bio, question, avatarV, messages }) {
  const [prompt, setPrompt] = useState(question || '');
  const [items, setItems] = useState(messages || []);
  const [form, setForm] = useState({ name: name || '', bio: bio || '', question: question || '' });
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [picV, setPicV] = useState(avatarV || 0);
  const [crop, setCrop] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [picBusy, setPicBusy] = useState(false);
  const fileRef = useRef(null);
  const imgRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const el = document.getElementById('wall-count');
    if (el) el.textContent = `${items.length} رد علني`;
  }, [items.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !crop) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const side = Math.min(img.width, img.height) / zoom;
    const sx = (img.width - side) / 2;
    const sy = (img.height - side) / 2;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  }, [zoom, crop]);

  function pickFile(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        imgRef.current = img;
        setZoom(1);
        setCrop(true);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function savePic() {
    const canvas = canvasRef.current;
    if (!canvas || picBusy) return;
    setPicBusy(true);
    setError('');
    try {
      const dataUrl = canvas.toDataURL('image/webp', 0.86);
      const res = await fetch('/api/me/avatar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'مش عارف أحفظ الصورة');
        setPicBusy(false);
        return;
      }
      setPicV(data.v || Date.now());
      setCrop(false);
      imgRef.current = null;
    } catch {
      setError('مش عارف أحفظ الصورة');
    }
    setPicBusy(false);
  }

  async function dropPic() {
    setPicBusy(true);
    setError('');
    try {
      const res = await fetch('/api/me/avatar', { method: 'DELETE' });
      if (!res.ok) throw new Error('fail');
      setPicV(0);
    } catch {
      setError('مش عارف أحذف الصورة');
    }
    setPicBusy(false);
  }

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

          <div className="avatar-row">
            <span className="avatar avatar-lg">
              {picV ? <img src={`/api/avatar/${handle}?v=${picV}`} alt="" /> : null}
            </span>
            <div className="cta-row" style={{ marginBlockStart: 0 }}>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => fileRef.current && fileRef.current.click()}
                disabled={picBusy}
              >
                {picV ? 'غيّر الصورة' : 'صورة'}
              </button>
              {picV ? (
                <button type="button" className="btn btn-sm btn-quiet" onClick={dropPic} disabled={picBusy}>
                  احذف الصورة
                </button>
              ) : null}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickFile} />
          </div>

          {crop ? (
            <div className="crop">
              <canvas ref={canvasRef} width={320} height={320} className="crop-canvas" />
              <input
                className="crop-zoom"
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                aria-label="تكبير"
              />
              <div className="cta-row" style={{ marginBlockStart: 0 }}>
                <button type="button" className="btn btn-sm btn-primary" onClick={savePic} disabled={picBusy}>
                  {picBusy ? 'بيحفظ…' : 'حفظ الصورة'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    setCrop(false);
                    imgRef.current = null;
                  }}
                  disabled={picBusy}
                >
                  إلغاء
                </button>
              </div>
            </div>
          ) : null}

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
          items.map((message) => {
            const signed = Boolean(message.authorName);
            const pic = message.authorHandle || (message.by === 'owner' ? handle : '');
            return (
              <article className="exchange rise" key={message.id}>
                <div className="letter">
                  <MessageMedia handle={handle} id={message.id} media={message.media} />
                  {message.text ? <div className="letter-body">{message.text}</div> : null}
                  <div className="letter-foot">
                    <span className="seal">
                      <img
                        className="avatar avatar-xs"
                        src={pic ? `/api/avatar/${pic}` : '/avatar-default.webp'}
                        alt=""
                      />
                      {signed
                        ? message.authorName
                        : message.by === 'owner'
                          ? 'منك'
                          : message.authorAlias || 'مجهولة'}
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
            );
          })
        )}
      </section>
    </>
  );
}
