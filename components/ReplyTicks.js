// One gray tick: the private reply reached the person who wrote the whisper.
// Two blue ticks: they opened the reply page and read it.

export default function ReplyTicks({ read = false, withLabel = false }) {
  return (
    <span
      className={`ticks ${read ? 'ticks-read' : ''}`}
      data-read={read ? 'true' : 'false'}
      aria-label={read ? 'مقروء' : 'لسه مقروءش'}
    >
      {read ? (
        <svg viewBox="0 0 20 12" width="24" height="15" aria-hidden="true" focusable="false">
          <path d="M1 7.1 4.2 10.3 10.8 2.6" />
          <path d="M7.4 7.1 10.6 10.3 17.2 2.6" />
        </svg>
      ) : (
        <svg viewBox="0 0 12 12" width="15" height="15" aria-hidden="true" focusable="false">
          <path d="M1 7.1 4.2 10.3 10.8 2.6" />
        </svg>
      )}
      {withLabel ? <span className="ticks-word">{read ? 'اتقرأ' : 'لسه مقروءش'}</span> : null}
    </span>
  );
}
