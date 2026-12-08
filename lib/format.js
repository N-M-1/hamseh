const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

const TZ = 'Africa/Cairo';

function parts(ts) {
  const d = new Date(Number(ts) || Date.now());
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const out = {};
  for (const p of fmt.formatToParts(d)) out[p.type] = p.value;
  return out;
}

export function formatDay(ts) {
  const p = parts(ts);
  const month = MONTHS[Number(p.month) - 1] || '';
  return `${Number(p.day)} ${month} ${p.year}`;
}

export function formatStamp(ts) {
  const p = parts(ts);
  const month = MONTHS[Number(p.month) - 1] || '';
  const hour = p.hour === '24' ? '00' : p.hour;
  return `${Number(p.day)} ${month} · ${hour}:${p.minute}`;
}

export function formatClock(ts) {
  const p = parts(ts);
  const hour = p.hour === '24' ? '00' : p.hour;
  return `${hour}:${p.minute}`;
}
