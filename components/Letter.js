import { formatStamp } from '@/lib/format';

export default function Letter({ text, createdAt, author = 'همسة مجهولة' }) {
  return (
    <article className="letter">
      <div className="letter-body">{text}</div>
      <div className="letter-foot">
        <span className="seal">
          <span className="seal-dot" aria-hidden="true" />
          {author}
        </span>
        {createdAt ? <span className="mono">{formatStamp(createdAt)}</span> : null}
      </div>
    </article>
  );
}
