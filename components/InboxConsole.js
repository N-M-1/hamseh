'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { formatStamp } from '@/lib/format';
import CopyButton from '@/components/CopyButton';
import MessageMedia from '@/components/MessageMedia';
import ReplyTicks from '@/components/ReplyTicks';

function rowLabel(message) {
  if (message.text) return message.text.replace(/\s+/g, ' ');
  const media = Array.isArray(message.media) ? message.media : [];
  const hasImage = media.some((item) => item.kind === 'image');
  const hasAudio = media.some((item) => item.kind === 'audio');
  const hasVideo = media.some((item) => item.kind === 'video');
  if (hasVideo && hasAudio) return 'فيديو وڤويس';
  if (hasVideo && hasImage) return 'صورة وفيديو';
  if (hasVideo) return 'فيديو';
  if (hasImage && hasAudio) return 'صورة وڤويس';
  if (hasImage) return 'صورة';
  if (hasAudio) return 'ڤويس';
  return '—';
}

const TABS = [
  { id: 'new', label: 'جديد' },
  { id: 'published', label: 'علني' },
  { id: 'all', label: 'الكل' },
  { id: 'archived', label: 'الأرشيف' },
];

export default function InboxConsole() {
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('all');
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  // A reply starts private: only the person who wrote the whisper sees it. The
  // owner flips the switch when they want it on the page too.
  const [replyPrivate, setReplyPrivate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [settings, setSettings] = useState({ name: '', bio: '', question: '' });
  const [saving, setSaving] = useState(false);
  const replyRef = useRef(null);

  const flash = useCallback((message) => {
    setToast(message);
    setTimeout(() => setToast(''), 2200);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/me', { cache: 'no-store' });
      if (!res.ok) return setStatus('error');
      const json = await res.json();
      setData(json);
      setSettings({
        name: json.profile?.name || '',
        bio: json.profile?.bio || '',
        question: json.profile?.question || '',
      });
      setSelected((prev) => {
        if (prev && json.messages.some((m) => m.id === prev)) return prev;
        return json.messages[0]?.id || null;
      });
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const busyTyping = () => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      return tag === 'input' || tag === 'textarea';
    };
    function onFocus() {
      if (busyTyping()) return;
      load();
    }
    // The tick turns blue when the whisper author opens the reply link, which
    // can happen while the inbox is already open.
    const tick = setInterval(() => {
      if (document.visibilityState !== 'visible' || busyTyping()) return;
      load();
    }, 20000);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(tick);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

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
      prev ? { ...prev, messages: prev.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)) } : prev
    );
  }

  async function sendAction(id, action, extra = {}) {
    const res = await fetch(`/api/me/msg/${id}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...extra }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      flash(json.error || 'مش عارف أعمل ده دلوقتي');
      return null;
    }
    patchLocal(id, json.message);
    return json.message;
  }

  function openMessage(message) {
    setSelected(message.id);
    setReply('');
    setReplyPrivate(true);
    if (message.status === 'new') {
      patchLocal(message.id, { status: 'read' });
      sendAction(message.id, 'read');
    }
  }

  async function publish() {
    if (!current) return;
    setBusy(true);
    const updated = await sendAction(current.id, 'publish', { reply, private: replyPrivate });
    setBusy(false);
    if (updated) flash(replyPrivate ? 'الرد الخاص اتحفظ' : 'اتنشر على صفحتك');
  }

  async function dropReply(privateMode) {
    if (!current) return;
    setBusy(true);
    const updated = await sendAction(current.id, 'unpublish', { private: privateMode });
    setBusy(false);
    if (updated) flash(privateMode ? 'الرد الخاص اتشال' : 'الرد العلني اتشال');
  }

  function startEdit(text, privateMode) {
    setReply(text || '');
    setReplyPrivate(Boolean(privateMode));
    replyRef.current?.focus();
  }

  async function archive() {
    if (!current) return;
    setBusy(true);
    const updated = await sendAction(current.id, current.status === 'archived' ? 'restore' : 'archive');
    setBusy(false);
    if (updated) flash(updated.status === 'archived' ? 'اتأرشف' : 'رجع للوارد');
  }

  async function remove() {
    if (!current) return;
    if (!window.confirm('تحذف الهمسة دي نهائي؟')) return;
    setBusy(true);
    const res = await fetch(`/api/me/msg/${current.id}`, { method: 'DELETE' });
    setBusy(false);
    if (res.ok) {
      setData((prev) => (prev ? { ...prev, messages: prev.messages.filter((m) => m.id !== current.id) } : prev));
      setSelected(null);
      flash('اتحذفت');
    } else {
      flash('مش عارف أحذفها');
    }
  }

  async function togglePause() {
    const next = !data.profile.paused;
    setData((prev) => ({ ...prev, profile: { ...prev.profile, paused: next } }));
    const res = await fetch('/api/me', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ paused: next }),
    });
    if (!res.ok) {
      setData((prev) => ({ ...prev, profile: { ...prev.profile, paused: !next } }));
      flash('مش عارف أغيّر الحالة');
      return;
    }
    flash(next ? 'الاستقبال اتوقف' : 'الاستقبال شغال');
  }

  async function saveSettings(event) {
    event.preventDefault();
    setSaving(true);
    const res = await fetch('/api/me', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(settings),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      flash(json.error || 'مش عارف أحفظ');
      return;
    }
    setData((prev) => ({ ...prev, profile: json.profile }));
    flash('اتحفظ');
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

  if (status === 'loading') return <div className="empty">بيفتح…</div>;
  if (status === 'error') return <div className="empty">حصلت مشكلة، حدّث الصفحة.</div>;

  if (!data?.profile) {
    return (
      <div className="claim-card stack-sm" style={{ maxWidth: 420, marginInline: 'auto' }}>
        <p className="claim-title">لسه مفيش صفحة</p>
        <p className="claim-foot">اعمل صفحتك الأول عشان يبقى لك صندوق.</p>
        <Link className="btn btn-primary" href="/">
          اعمل صفحة
        </Link>
      </div>
    );
  }

  return (
    <div className="console">
      <aside className="side">
        <div className="stack-sm">
          <div className="side-name">{data.profile.name}</div>
          <div className="side-handle" dir="ltr">/u/{data.profile.handle}</div>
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

        <div className="toggle">
          <span>{data.profile.paused ? 'الاستقبال متوقف' : 'بيستقبل'}</span>
          <button
            type="button"
            className="switch"
            role="switch"
            aria-checked={!data.profile.paused}
            aria-label="استقبال الهمسات"
            onClick={togglePause}
          />
        </div>

        <div className="side-block">
          <Link className="side-link" href={`/u/${data.profile.handle}`} target="_blank">
            صفحتي ↗
          </Link>
          <CopyButton text={`/u/${data.profile.handle}`} label="انسخ لينك صفحتي" className="side-link" />
          <Link className="side-link" href="/sent">
            همساتي أنا ↗
          </Link>
        </div>

        <details className="side-settings side-block">
          <summary>تعديل الصفحة</summary>
          <form className="stack-sm" onSubmit={saveSettings} style={{ marginBlockStart: 10 }}>
            <input
              className="input"
              style={{ height: 38 }}
              value={settings.name}
              maxLength={40}
              placeholder="الاسم"
              onChange={(event) => setSettings({ ...settings, name: event.target.value })}
            />
            <input
              className="input"
              style={{ height: 38 }}
              value={settings.bio}
              maxLength={160}
              placeholder="نبذة"
              onChange={(event) => setSettings({ ...settings, bio: event.target.value })}
            />
            <input
              className="input"
              style={{ height: 38 }}
              value={settings.question}
              maxLength={120}
              placeholder="سؤالك"
              onChange={(event) => setSettings({ ...settings, question: event.target.value })}
            />
            <button className="btn btn-ghost btn-sm" type="submit" disabled={saving}>
              {saving ? '…' : 'احفظ'}
            </button>
          </form>
        </details>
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
            <span className="mono">{visible.length}</span>
          </div>

          <div className="rows">
            {visible.length === 0 ? (
              <div className="pane-empty">
                {messages.length === 0 ? 'لسه مفيش همسات. ابعت لينك صفحتك لأصحابك.' : 'مفيش رسايل هنا.'}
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
                  <span className="row-text">{rowLabel(message)}</span>
                  <span className="row-sub">
                    {message.privateReply ? (
                      <>
                        <ReplyTicks read={Boolean(message.privateReplyReadAt)} /> خاص ·{' '}
                      </>
                    ) : message.reply ? (
                      'علني · '
                    ) : null}
                    {message.authorName ? `باسم ${message.authorName}` : formatStamp(message.createdAt)}
                  </span>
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
                      ? 'منشور'
                      : current.status === 'archived'
                      ? 'مؤرشف'
                      : 'مقروء'}
                  </span>
                  {current.authorName ? (
                    <span className="chip">
                      <span className="chip-dot" />
                      {current.authorName}
                    </span>
                  ) : current.authorAlias ? (
                    <span className="chip">
                      <span className="chip-dot" />
                      {current.authorAlias}
                    </span>
                  ) : null}
                  <span className="mono">{formatStamp(current.createdAt)}</span>
                </div>
                <div className="pane-actions">
                  <button className="btn btn-ghost btn-sm" type="button" onClick={archive} disabled={busy}>
                    {current.status === 'archived' ? 'رجّع' : 'أرشف'}
                  </button>
                  <button className="btn btn-danger btn-sm" type="button" onClick={remove} disabled={busy}>
                    احذف
                  </button>
                </div>
              </div>

              <article className="letter">
                <MessageMedia handle={data.profile.handle} id={current.id} media={current.media} />
                {current.text ? <div className="letter-body">{current.text}</div> : null}
                <div className="letter-foot">
                  <span className="seal">
                    <img
                      className="avatar avatar-xs"
                      src={
                        current.authorHandle
                          ? `/api/avatar/${current.authorHandle}`
                          : '/avatar-default.webp'
                      }
                      alt=""
                    />
                    {current.authorName || current.authorAlias || 'مجهولة'}
                  </span>
                  <span className="mono">{formatStamp(current.createdAt)}</span>
                </div>
              </article>

              {current.reply ? (
                <div className="reply" data-private="false">
                  <div className="reply-label">ردّك العلني — أي حد يشوفه</div>
                  <div className="reply-body">{current.reply}</div>
                  <div className="reply-actions">
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={() => startEdit(current.reply, false)}
                      disabled={busy}
                    >
                      تعديل
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={() => dropReply(false)}
                      disabled={busy}
                    >
                      احذف
                    </button>
                  </div>
                </div>
              ) : null}

              {current.privateReply ? (
                <div className="reply" data-private="true">
                  <div className="reply-label">
                    <span>ردّك الخاص — انت واللي كتب الهمسة بس</span>
                    <ReplyTicks read={Boolean(current.privateReplyReadAt)} withLabel />
                  </div>
                  <div className="reply-body">{current.privateReply}</div>
                  <div className="reply-actions">
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={() => startEdit(current.privateReply, true)}
                      disabled={busy}
                    >
                      تعديل
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={() => dropReply(true)}
                      disabled={busy}
                    >
                      احذف
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="reply-box">
                <label className="field-label" htmlFor="reply">
                  {replyPrivate ? 'رد خاص' : 'رد علني'}
                  <span className="field-hint" dir="ltr">{reply.length} / 400</span>
                </label>
                <div className="toggle reply-toggle">
                  <span>{replyPrivate ? 'خاص — انت واللي كتب الهمسة' : 'علني — أي حد يشوفه'}</span>
                  <button
                    type="button"
                    className="switch"
                    role="switch"
                    aria-checked={replyPrivate}
                    aria-label="رد خاص"
                    onClick={() => setReplyPrivate((value) => !value)}
                  />
                </div>
                <textarea
                  id="reply"
                  ref={replyRef}
                  value={reply}
                  maxLength={400}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder={
                    replyPrivate
                      ? 'الرد ده بيوصل للي كتب الهمسة وبس، ومش بيظهر على صفحتك'
                      : 'الرد بيظهر على صفحتك'
                  }
                />
                <div className="pane-actions">
                  <button
                    className="btn btn-primary btn-sm"
                    type="button"
                    onClick={publish}
                    disabled={busy || reply.trim().length < 2}
                  >
                    {replyPrivate ? 'احفظ الرد الخاص' : current.reply ? 'حدّث العلني' : 'انشر'}
                  </button>
                </div>
              </div>

              <div className="hints">
                <span><kbd>j</kbd>/<kbd>k</kbd> تنقّل</span>
                <span><kbd>p</kbd> رد</span>
                <span><kbd>x</kbd> أرشف</span>
              </div>
            </>
          ) : (
            <div className="pane-empty">اختار همسة من القايمة.</div>
          )}
        </div>
      </section>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
