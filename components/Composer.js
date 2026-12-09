'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import CopyButton from '@/components/CopyButton';

const MAX = 400;
const MAX_MEDIA = 4;
const MAX_VIDEO = 25 * 1024 * 1024;
const MAX_RECORD_MS = 180000;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('الصورة مش مقروءة.'));
    };
    img.src = url;
  });
}

async function imageToDataUrl(file) {
  const img = await loadImage(file);
  let width = img.width;
  let height = img.height;
  const scale = Math.min(1, 1600 / Math.max(width, height));
  width = Math.round(width * scale);
  height = Math.round(height * scale);
  let quality = 0.82;
  let dataUrl = '';
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL('image/webp', quality);
    const size = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
    if (size <= 800 * 1024) return dataUrl;
    quality = Math.max(0.5, quality - 0.1);
    width = Math.round(width * 0.85);
    height = Math.round(height * 0.85);
  }
  return dataUrl;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('الملف مش مقروء.'));
    reader.readAsDataURL(blob);
  });
}

export default function Composer({ handle, name, question, paused, viewerName = '' }) {
  const [text, setText] = useState('');
  const [signed, setSigned] = useState(false);
  const [media, setMedia] = useState([]);
  const [state, setState] = useState('idle');
  const [followToken, setFollowToken] = useState('');
  const [gender, setGender] = useState('m');
  const [aliasName, setAliasName] = useState('');
  const [error, setError] = useState('');
  const [busyMedia, setBusyMedia] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const imgInput = useRef(null);
  const audInput = useRef(null);
  const vidInput = useRef(null);
  const recorder = useRef(null);
  const chunks = useRef([]);
  const startedAt = useRef(0);
  const ticker = useRef(null);

  const near = text.length > MAX * 0.85;
  const canSend = Boolean(text.trim()) || media.length > 0;

  useEffect(() => {
    return () => {
      if (ticker.current) clearInterval(ticker.current);
      if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
    };
  }, []);

  async function upload(dataUrl) {
    const res = await fetch(`/api/h/${handle}/upload`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dataUrl }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'مش عارف أرفع الملف.');
    return data.media;
  }

  // Videos go straight from the browser to storage with a signed upload URL.
  async function uploadVideo(file) {
    const res = await fetch(`/api/h/${handle}/video-token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: file.type, size: file.size }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.uploadUrl) throw new Error(data.error || 'مش عارف أرفع الفيديو.');
    const put = await fetch(data.uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': file.type },
      body: file,
    });
    if (!put.ok) throw new Error('مش عارف أرفع الفيديو ده، جرّب فيديو أصغر.');
    return { url: data.path, kind: 'video', mime: file.type, bytes: file.size };
  }

  async function addImages(files) {
    const list = Array.from(files || []).filter((file) => /^image\//.test(file.type));
    if (!list.length) return;
    setError('');
    setBusyMedia(true);
    try {
      for (const file of list) {
        if (media.length >= MAX_MEDIA) break;
        const dataUrl = await imageToDataUrl(file);
        const stored = await upload(dataUrl);
        setMedia((prev) => (prev.length >= MAX_MEDIA ? prev : [...prev, { ...stored, preview: dataUrl }]));
      }
    } catch (err) {
      setError(err.message || 'مش عارف أرفع الصورة.');
    }
    setBusyMedia(false);
    if (imgInput.current) imgInput.current.value = '';
  }

  async function addAudio(file) {
    if (!file) return;
    if (media.length >= MAX_MEDIA) {
      setError(`الحد ${MAX_MEDIA} ملفات في الهمسة.`);
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('الملف الصوتي كبير، خليه أقل من ٤ ميجا.');
      return;
    }
    setError('');
    setBusyMedia(true);
    try {
      const dataUrl = await blobToDataUrl(file);
      const stored = await upload(dataUrl);
      setMedia((prev) => [...prev, stored]);
    } catch (err) {
      setError(err.message || 'مش عارف أرفع الڤويس.');
    }
    setBusyMedia(false);
    if (audInput.current) audInput.current.value = '';
  }

  async function addVideo(file) {
    if (!file) return;
    if (media.length >= MAX_MEDIA) {
      setError(`الحد ${MAX_MEDIA} ملفات في الهمسة.`);
      return;
    }
    if (!/^video\//.test(file.type)) {
      setError('الملف ده مش فيديو.');
      return;
    }
    if (file.size > MAX_VIDEO) {
      setError('الفيديو كبير، خليه أقل من ٢٥ ميجا.');
      return;
    }
    setError('');
    setBusyMedia(true);
    try {
      let stored = null;
      try {
        stored = await uploadVideo(file);
      } catch {
        if (file.size > 3 * 1024 * 1024) {
          throw new Error('مش عارف أرفع الفيديو ده، جرّب فيديو أصغر.');
        }
        const dataUrl = await blobToDataUrl(file);
        stored = await upload(dataUrl);
      }
      setMedia((prev) => [...prev, stored]);
    } catch (err) {
      setError(err.message || 'مش عارف أرفع الفيديو.');
    }
    setBusyMedia(false);
    if (vidInput.current) vidInput.current.value = '';
  }

  async function toggleRecord() {
    if (recording) {
      if (recorder.current) recorder.current.stop();
      return;
    }
    if (media.length >= MAX_MEDIA) {
      setError(`الحد ${MAX_MEDIA} ملفات في الهمسة.`);
      return;
    }
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const rec = new MediaRecorder(stream, { mimeType: type });
      chunks.current = [];
      rec.ondataavailable = (event) => {
        if (event.data && event.data.size) chunks.current.push(event.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (ticker.current) clearInterval(ticker.current);
        setRecording(false);
        const blob = new Blob(chunks.current, { type });
        chunks.current = [];
        if (!blob.size) return;
        setBusyMedia(true);
        try {
          const dataUrl = await blobToDataUrl(blob);
          const stored = await upload(dataUrl);
          setMedia((prev) => [...prev, stored]);
        } catch (err) {
          setError(err.message || 'مش عارف أرفع الڤويس.');
        }
        setBusyMedia(false);
      };
      rec.start();
      recorder.current = rec;
      startedAt.current = Date.now();
      setSeconds(0);
      setRecording(true);
      ticker.current = setInterval(() => {
        const spent = Date.now() - startedAt.current;
        setSeconds(Math.round(spent / 1000));
        if (spent > MAX_RECORD_MS && rec.state !== 'inactive') rec.stop();
      }, 500);
    } catch (err) {
      setError('مش قادر أفتح المايك. ممكن ترفع ملف صوتي بدل التسجيل.');
    }
  }

  async function send(event) {
    event.preventDefault();
    setError('');
    if (!canSend) {
      setError('اكتب همستك أو ضيف صورة أو ڤويس أو فيديو.');
      return;
    }
    setState('busy');
    try {
      const res = await fetch(`/api/h/${handle}/send`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          text,
          signed,
          aliasGender: gender,
          aliasName,
          media: media.map((item) => ({
            url: item.url,
            kind: item.kind,
            mime: item.mime,
            bytes: item.bytes,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'مش عارف أبعت دلوقتي، جرّب تاني.');
        setState('idle');
        return;
      }
      setFollowToken(data.token || '');
      if (data.token) {
        try {
          const key = 'hamseh:sent';
          const list = JSON.parse(window.localStorage.getItem(key) || '[]');
          list.unshift({ token: data.token, handle, at: Date.now() });
          window.localStorage.setItem(key, JSON.stringify(list.slice(0, 40)));
        } catch {
          /* private mode */
        }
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
        {followToken ? (
          <div className="follow-card">
            <p className="lede" style={{ maxWidth: '40ch' }}>
              احفظ اللينك ده. رد {name} عليك هيظهر عليه، وتقدر تبعته لأي حد انت عايزه.
            </p>
            <div className="cta-row" style={{ justifyContent: 'center' }}>
              <CopyButton text={`/t/${followToken}`} label="انسخ لينك الرد" className="btn btn-primary" />
              <Link className="btn btn-ghost" href={`/t/${followToken}`}>
                افتحه
              </Link>
            </div>
          </div>
        ) : null}
        <div className="cta-row" style={{ justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setText('');
              setMedia([]);
              setFollowToken('');
              setAliasName('');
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
        <div className="empty">الاستقبال على الصفحة دي متوقف مؤقتًا. جرّب تاني بعدين.</div>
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

          {!signed ? (
            <div className="alias-pick">
              <button
                type="button"
                className="pill"
                data-on={gender === 'm'}
                aria-pressed={gender === 'm'}
                onClick={() => setGender('m')}
              >
                مجهول | ولد
              </button>
              <button
                type="button"
                className="pill"
                data-on={gender === 'f'}
                aria-pressed={gender === 'f'}
                onClick={() => setGender('f')}
              >
                مجهولة | بنت
              </button>
            </div>
          ) : null}

          {!signed ? (
            <input
              className="alias-name"
              value={aliasName}
              maxLength={18}
              placeholder="اسم مستعار… (اختياري)"
              aria-label="اسم مستعار"
              onChange={(event) => setAliasName(event.target.value)}
            />
          ) : null}

          <textarea
            className="letter-input"
            value={text}
            maxLength={MAX}
            onChange={(e) => setText(e.target.value)}
            placeholder={media.length ? 'اكتب كابشن… (اختياري)' : 'اكتب همستك…'}
            aria-label="نص الهمسة"
            autoFocus
          />

          {media.length ? (
            <div className="media-chips">
              {media.map((item, index) => (
                <span className="media-chip" key={item.url}>
                  {item.kind === 'image' ? (
                    <img src={item.preview} alt="" />
                  ) : (
                    <span className="media-chip-icon" aria-hidden="true">
                      {item.kind === 'video' ? '🎬' : '🎤'}
                    </span>
                  )}
                  <span>{item.kind === 'image' ? 'صورة' : item.kind === 'video' ? 'فيديو' : 'ڤويس'}</span>
                  <button
                    type="button"
                    onClick={() => setMedia((prev) => prev.filter((_, i) => i !== index))}
                    aria-label="شيل الملف"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <div className="media-tools">
            <button
              type="button"
              className="btn btn-quiet btn-sm"
              onClick={() => imgInput.current && imgInput.current.click()}
              disabled={busyMedia || media.length >= MAX_MEDIA}
            >
              صورة
            </button>
            <button
              type="button"
              className={`btn btn-sm ${recording ? 'btn-danger' : 'btn-quiet'}`}
              onClick={toggleRecord}
              disabled={busyMedia || media.length >= MAX_MEDIA}
            >
              {recording ? `إيقاف (${seconds}ث)` : 'سجّل ڤويس'}
            </button>
            <button
              type="button"
              className="btn btn-quiet btn-sm"
              onClick={() => audInput.current && audInput.current.click()}
              disabled={busyMedia || media.length >= MAX_MEDIA}
            >
              ملف صوتي
            </button>
            <button
              type="button"
              className="btn btn-quiet btn-sm"
              onClick={() => vidInput.current && vidInput.current.click()}
              disabled={busyMedia || media.length >= MAX_MEDIA}
            >
              فيديو
            </button>
            <input
              ref={imgInput}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => addImages(event.target.files)}
            />
            <input
              ref={vidInput}
              type="file"
              accept="video/*"
              hidden
              onChange={(event) => addVideo(event.target.files && event.target.files[0])}
            />
            <input
              ref={audInput}
              type="file"
              accept="audio/*"
              hidden
              onChange={(event) => addAudio(event.target.files && event.target.files[0])}
            />
          </div>

          {busyMedia ? <p className="form-note">بيرفع…</p> : null}
          {recording ? <p className="form-note">بيسجل… دوس «إيقاف» لما تخلص.</p> : null}

          <div className="compose-foot">
            <span className="counter" data-near={near} dir="ltr">
              {text.length} / {MAX}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Link className="btn btn-quiet btn-sm" href={`/u/${handle}`}>
                إلغاء
              </Link>
              <button
                className="btn btn-primary"
                type="submit"
                disabled={state === 'busy' || busyMedia || !canSend}
              >
                {state === 'busy' ? 'بيبعت…' : 'ابعت الهمسة'}
              </button>
            </div>
          </div>
        </>
      )}

      {error ? (
        <p className="err" role="alert">
          {error}
        </p>
      ) : null}

      <p className="form-note" style={{ marginBlockStart: 18 }}>
        {signed ? 'اسمك هيظهر مع الهمسة.' : 'اسمك مش بيظهر.'}
      </p>
    </form>
  );
}
