'use client';

import { useState } from 'react';

export default function MessageMedia({ handle, id, media = [] }) {
  const [open, setOpen] = useState(-1);
  if (!media.length) return null;

  const shots = media
    .map((item, index) => ({ ...item, index }))
    .filter((item) => item.kind === 'image');
  const clips = media
    .map((item, index) => ({ ...item, index }))
    .filter((item) => item.kind === 'audio');

  return (
    <div className="media">
      {shots.length ? (
        <div className={`media-grid n${Math.min(shots.length, 3)}`}>
          {shots.map((item) => (
            <button
              key={item.url}
              type="button"
              className="media-shot"
              onClick={() => setOpen(item.index)}
              aria-label="كبّر الصورة"
            >
              <img src={`/api/m/${handle}/${id}/${item.index}`} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}

      {clips.map((item) => (
        <audio
          key={item.url}
          className="media-audio"
          controls
          preload="metadata"
          src={`/api/m/${handle}/${id}/${item.index}`}
        />
      ))}

      {open >= 0 ? (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(-1)}
        >
          <img src={`/api/m/${handle}/${id}/${open}`} alt="" />
          <button
            type="button"
            className="lightbox-x"
            onClick={(event) => {
              event.stopPropagation();
              setOpen(-1);
            }}
            aria-label="إغلاق"
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}
