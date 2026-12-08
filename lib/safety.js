export const HANDLE_RE = /^[a-z0-9_]{3,20}$/;

export const RESERVED = new Set([
  'api', 'u', 'manage', 'admin', 'new', 'send', 'about', 'login', 'signup',
  'support', 'help', 'terms', 'privacy', 'hamseh', 'me', 'inbox', 'app', 'www',
]);

const DIACRITICS = /[\u064B-\u0652\u0670\u0640]/g;

export function normalizeArabic(input) {
  return String(input || '')
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function cleanLine(input, max = 80) {
  return String(input || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export function cleanText(input, max = 400) {
  return String(input || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

const LINK_RE = /(https?:\/\/|www\.|\bt\.me\/|\bwa\.me\/|\b[a-z0-9-]+\.(com|net|org|io|me|ly|co|app|dev|info|xyz|link|site)\b)/i;
const PHONE_RE = /(?:\+?\d[\s\-().]*){8,}/;
const BLOCKED = [
  'كس', 'شرموط', 'عرص', 'خول', 'قذر', 'حقير', 'تافه', 'زباله', 'وسخ', 'غبي',
  'كلب', 'حمار', 'fuck', 'shit', 'bitch', 'whore', 'slut', 'nigger', 'retard',
];

export function moderate(text) {
  const raw = String(text || '');
  if (LINK_RE.test(raw)) {
    return { ok: false, reason: 'الروابط مش مسموحة هنا. اكتب الكلام من غير لينكات.' };
  }
  if (PHONE_RE.test(raw)) {
    return { ok: false, reason: 'أرقام التليفون مش مسموحة. شيل الرقم وجرّب تاني.' };
  }
  const normalized = normalizeArabic(raw);
  const tokens = normalized.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const hit = BLOCKED.find((word) => {
    const needle = normalizeArabic(word);
    if (!needle) return false;
    if (/[a-z]/.test(needle)) {
      return new RegExp(`\\b${needle}\\b`, 'i').test(normalized);
    }
    return tokens.some((t) => t === needle || (needle.length >= 4 && t.includes(needle)));
  });
  if (hit) {
    return { ok: false, reason: 'الرسالة فيها كلام جارح. همسة مساحة للصدق، مش للسب.' };
  }
  return { ok: true };
}
