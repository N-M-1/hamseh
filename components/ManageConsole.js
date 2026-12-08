'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { formatStamp } from '@/lib/format';
import CopyButton from '@/components/CopyButton';

const TABS = [
  { id: 'new', label: 'جديد' },
  { id: 'published', label: 'علني' },
  { id: 'all', label: 'الكل' },
  { id: 'archived', label: 'الأرشيف' },
];

export default function ManageConsole({ handle }) {
  const [key, setKey] = useState('');
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('all');
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [settings, setSettings] = useState({ name: '', bio: '', question: '' });
  const [savingSettings, setSavingSettings] = useState(false);
  const replyRef = useRef(null);

  function flash(message) {
    setToast(message);
    setTimeout(() => setToast(''), 2400);
  }

  useEffect(() => {
    let found = '';
    try {
      const match = (window.location.hash || '').match(/k=([A-Za-z0-9_-]+)/);
      if (match) {
        found = match[1];
        localStorage.setItem(`hamseh:key:${handle}`, found);
        window.history.replaceState(null, '', `/manage/${handle}`);
      } else {
        found = localStorage.getItem(`hamseh:key:${handle}`) || '';
      }
    } catch {
      found = '';
    }
    setKey(found);
  }, [handle]);

  const load = useCallback(
    async (k) => {
      try {
        const res = await fetch(`/api/manage/${handle}`, {
          headers: { 'x-hamseh-key': k },
          cache: 'no-store',
        });
        if (res.status === 401) return setStatus('noauth');
        if (res.status === 404) return setStatus('missing');
        if (!res.ok) return setStatus('error');
        const json = await res.json();
        setData(json);
        setSettings({
          name: json.profile.name || '',
          bio: json.profile.bio || '',
          question: json.profile.question || '',
        });
        setSelected((prev) => {
          if (prev && json.messages.some((m) => m.id === prev)) return prev;
          return json.messages[0]?.id || null;
        });
        setStatus('ready');
      } catch {
        setStatus('error');
      }
    },
    [handle]
  );

  useEffect(() => {
    if (key) load(key);
    else if (key === '') setStatus((s) => (s === 'loading' ? 'noauth' : s));
  }, [key, load]);

  const messages = data?.messages || [];
  const counts = useMemo(
    () => ({
      new: messages.filter((m) => m.status === 'new').length,
      published: messages.filter((m) => m.status === 'published').length,
      all: messages.filter((m) => m.status !== 'archived').length,
    }),
    [messages]
  );

  const visible = useMemo(() => {
    if (tab === 'all') return messages.filter((m) => m.status !== 'archived');
    if (tab === 'archived') return messages.filter((m) => m.status === 'archived');
    if (tab === 'published') return messages.filter((m) => m.status === 'published');
    return messages.filter((m) => m.status === 'new');
  }, [messages, tab]);

  const current = messages.find((m) => m.id === selected) || null;

  function patchLocal(id, patch) {
    setData((prev) =>
      prev
        ? { ...prev, messages: prev.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)) }
        : prev
    );
  }

  async function sendAction(id, action, extra = {}) {
    const res = await fetch(`/api/manage/${handle}/msg/${id}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-hamseh-key': key },
      body: JSON.stringify({ action, ...extra }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      flash(json.error || 'مش عارف أعمل ده دلوقتي.');
      return null;
    }
    patchLocal(id, json.message);
    return json.message;
  }

  function openMessage(message) {
    setSelected(message.id);
    setReply(message.reply || '');
    if (message.status === 'new') {
      patchLocal(message.id, { status: 'read' });
      fetch(`/api/manage/${handle}/msg/${message.id}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-hamseh-key': key },
        body: JSON.stringify({ action: 'read' }),
      }).catch(() => {});
    }
  }

  async function publish() {
    if (!current) return;
    setBusy(true);
    const updated = await sendAction(current.id, 'publish', { reply });
    setBusy(false);
    if (updated) flash('الرد اتنشر على صفحتك.');
  }

  async function unpublish() {
    if (!current) return;
    setBusy(true);
    const updated = await sendAction(current.id, 'unpublish');
    setBusy(false);
    if (updated) flash('الرد اتشال من العلني.');
  }

  async function archive() {
    if (!current) return;
    setBusy(true);
    const updated = await sendAction(current.id, current.status === 'archived' ? 'restore' : 'archive');
    setBusy(false);
    if (updated) flash(updated.status === 'archived' ? 'اتأرشفت.' : 'رجعت للوارد.');
  }

  async function remove() {
    if (!current) return;
    if (!window.confirm('تحذف الهمسة دي نهائي؟ مش هترجع.')) return;
    setBusy(true);
    const res = await fetch(`/api/manage/${handle}/msg/${current.id}`, {
      method: 'DELETE',
      headers: { 'x-hamseh-key': key },
    });
    setBusy(false);
    if (res.ok) {
      setData((prev) =>
        prev ? { ...prev, messages: prev.messages.filter((m) => m.id !== current.id) } : prev
      );
      setSelected(null);
      flash('اتحذفت.');
    } else {
      flash('مش عارف أحذفها دلوقتي.');
    }
  }

  async function togglePause() {
    const next = !data.profile.paused;
    setData((prev) => ({ ...prev, profile: { ...prev.profile, paused: next } }));
    const res = await fetch(`/api/manage/${handle}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-hamseh-key': key },
      body: JSON.stringify({ paused: next }),
    });
    if (!res.ok) {
      setData((prev) => ({ ...prev, profile: { ...prev.profile, paused: !next } }));
      flash('مش عارف أغيّر الحالة دلوقتي.');
      return;
    }
    flash(next ? 'الاستقبال اتوقف مؤقتًا.' : 'الاستقبال رجع شغال.');
  }

  async function saveSettings(event) {
    event.preventDefault();
    setSavingSettings(true);
    const res = await fetch(`/api/manage/${handle}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-hamseh-key': key },
      body: JSON.stringify(settings),
    });
    const json = await res.json().catch(() => ({}));
    setSavingSettings(false);
    if (!res.ok) {
      flash(json.error || 'مش عارف أحفظ.');
      return;
    }
    setData((prev) => ({ ...prev, profile: json.profile }));
    flash('اتحفظ.');
  }

  useEffect(() => {
    function onKey(event) {
      const tag = (event.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || event.metaKey || event.ctrlKey) return;
      if (!visible.length) return;
      const index = visible.findIndex((m) => m.id === selected);
      if (event.key === 'j' || event.key === 'ArrowDown') {
        event.preventDefault();
        const next = visible[Math.min(index + 1, visible.length - 1)];
        if (next) openMessage(next);
      } else if (event.key === 'k' || event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = visible[Math.max(index - 1, 0)];
        if (prev) openMessage(prev);
      } else if (event.key === 'p') {
        event.preventDefault();
        replyRef.current?.focus();
      } else if (event.key === 'x') {
        event.preventDefault();
        archive();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (status === 'loading') {
    return <div className="empty">بيفتح لوحة التحكم…</div>;
  }

  if (status === 'noauth' || status === 'missing') {
    return (
      <div className="card stack" style={{ maxWidth: 520 }}>
        <h2 className="card-title">
          {status === 'missing' ? 'الصفحة دي مش موجودة' : 'محتاج مفتاح الدخول'}
        </h2>
        <p className="form-note">
          {status === 'missing'
            ? 'مفيش صفحة بالاسم ده. اتأكد من اللينك.'
            : 'لوحة التحكم بتتفتح من اللينك اللي أخدته وقت إنشاء الصفحة (فيه #k=). الصقه في الصفحة اللي قبل دي، أو افتح اللينك المحفوظ عندك.'}
        </p>
        <Link className="btn btn-primary btn-sm" href="/manage" style={{ justifySelf: 'start' }}>
          إدخال المفتاح
        </Link>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="card stack" style={{ maxWidth: 520 }}>
        <h2 className="card-title">حصلت مشكلة</h2>
        <p className="form-note">مش قادر أجيب بيانات الصفحة دلوقتي. جرّب تحديث الصفحة.</p>
      </div>
    );
  }

  return (
    <div className="console">
      <aside className="side">
        <div className="stack-sm">
          <span className="mono">لوحة التحكم</span>
          <div className="side-name">{data.profile.name}</div>
          <div className="side-handle">/u/{data.profile.handle}</div>
        </div>

        <div className="side-counts">
          <div>
            <b>{counts.new}</b>
            <span>جديد</span>
          </div>
          <div>
            <b>{counts.published}</b>
            <span>علني</span>
          </div>
          <div>
            <b>{counts.all}</b>
            <span>الكل</span>
          </div>
        </div>

        <div className="side-block">
          <h4>الحالة</h4>
          <div className="toggle">
            <span>{data.profile.paused ? 'الاستقبال متوقف' : 'بيستقبل همسات'}</span>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={!data.profile.paused}
              aria-label="تشغيل أو إيقاف استقبال الهمسات"
              onClick={togglePause}
            />
          </div>
        </div>

        <div className="side-block">
          <h4>اللينكات</h4>
          <Link className="side-link" href={`/u/${handle}`} target="_blank">
            صفحتك العامة ↗
          </Link>
          <CopyButton text={`/u/${handle}`} label="انسخ لينك صفحتك" className="side-link" />
          <CopyButton
            text={`/manage/${handle}#k=${key}`}
            label="انسخ لينك الدخول"
            className="side-link"
          />
        </div>

        <details className="side-settings side-block">
          <summary>تعديل الصفحة</summary>
          <form className="stack-sm" onSubmit={saveSettings} style={{ marginBlockStart: 10 }}>
            <div className="field">
              <label className="field-label" htmlFor="s-name">الاسم</label>
              <input
                id="s-name"
                className="input"
                style={{ height: 38 }}
                value={settings.name}
                maxLength={40}
                onChange={(e) => setSettings({ ...settings, name: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="s-bio">نبذة</label>
              <input
                id="s-bio"
                className="input"
                style={{ height: 38 }}
                value={settings.bio}
                maxLength={160}
                placeholder="سطرين عنك"
                onChange={(e) => setSettings({ ...settings, bio: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="s-q">سؤالك</label>
              <input
                id="s-q"
                className="input"
                style={{ height: 38 }}
                value={settings.question}
                maxLength={120}
                placeholder="سؤال يفتح الباب"
                onChange={(e) => setSettings({ ...settings, question: e.target.value })}
              />
            </div>
            <button className="btn btn-ghost btn-sm" type="submit" disabled={savingSettings}>
              {savingSettings ? 'بيحفظ…' : 'احفظ التعديلات'}
            </button>
          </form>
        </details>

        <p className="form-note" style={{ marginBlockStart: 'auto', fontSize: '0.72rem' }}>
          مفتاحك هو اللينك اللي فوق. متشاركوش مع حد.
        </p>
      </aside>

      <section className="main">
        <div>
          <div className="list-head">
            <div className="tabs">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="tab"
                  data-active={tab === item.id}
                  onClick={() => setTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="mono">{visible.length} همسة</span>
          </div>

          <div className="rows">
            {visible.length === 0 ? (
              <div className="pane-empty">
                {messages.length === 0
                  ? 'لسه مفيش همسات. انسخ لينك صفحتك وابعته لأصحابك.'
                  : 'مفيش رسايل في التصنيف ده.'}
              </div>
            ) : (
              visible.map((message) => (
                <button
                  key={message.id}
                  type="button"
                  className="row"
                  data-active={message.id === selected}
                  onClick={() => openMessage(message)}
                >
                  <span className="dotmark" data-new={message.status === 'new'} />
                  <span className="row-text">{message.text.replace(/\s+/g, ' ')}</span>
                  <span className="row-sub">{formatStamp(message.createdAt)}</span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="pane">
          {current ? (
            <>
              <div className="pane-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span className="chip">
                    <span className="chip-dot" />
                    {current.status === 'new'
                      ? 'جديد'
                      : current.status === 'published'
                      ? 'منشور علنًا'
                      : current.status === 'archived'
                      ? 'مؤرشف'
                      : 'مقروء'}
                  </span>
                  <span className="mono">{formatStamp(current.createdAt)}</span>
                </div>
                <div className="pane-actions">
                  <button className="btn btn-ghost btn-sm" type="button" onClick={archive} disabled={busy}>
                    {current.status === 'archived' ? 'رجّع للوارد' : 'أرشف'}
                  </button>
                  <button className="btn btn-danger btn-sm" type="button" onClick={remove} disabled={busy}>
                    احذف
                  </button>
                </div>
              </div>

              <article className="letter">
                <div className="letter-body">{current.text}</div>
                <div className="letter-foot">
                  <span className="seal">
                    <span className="seal-dot" aria-hidden="true" />
                    همسة مجهولة
                  </span>
                  <span className="mono">{formatStamp(current.createdAt)}</span>
                </div>
              </article>

              {current.status === 'published' && current.reply ? (
                <div className="reply">
                  <div className="reply-label">ردّك العلني</div>
                  <div className="reply-body">{current.reply}</div>
                </div>
              ) : null}

              <div className="reply-box">
                <label className="field-label" htmlFor="reply">
                  {current.status === 'published' ? 'تعديل الرد' : 'اكتب رد علني'}
                  <span className="field-hint" dir="ltr">{reply.length} / 400</span>
                </label>
                <textarea
                  id="reply"
                  ref={replyRef}
                  value={reply}
                  maxLength={400}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="الرد بيظهر على صفحتك العامة مع الهمسة، من غير أي بيانات عن المرسل."
                />
                <div className="pane-actions">
                  <button className="btn btn-primary btn-sm" type="button" onClick={publish} disabled={busy || reply.trim().length < 2}>
                    {current.status === 'published' ? 'حدّث الرد' : 'انشر الرد'}
                  </button>
                  {current.status === 'published' ? (
                    <button className="btn btn-ghost btn-sm" type="button" onClick={unpublish} disabled={busy}>
                      شيله من العلني
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="hints">
                <span><kbd>j</kbd> / <kbd>k</kbd> تنقّل</span>
                <span><kbd>p</kbd> رد</span>
                <span><kbd>x</kbd> أرشف</span>
              </div>
            </>
          ) : (
            <div className="pane-empty">
              اختار همسة من القايمة عشان تقراها وتقرر ترد عليها ولا لأ.
            </div>
          )}
        </div>
      </section>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
