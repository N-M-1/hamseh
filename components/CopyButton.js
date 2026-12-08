'use client';

import { useState } from 'react';

export default function CopyButton({ text, label = 'انسخ اللينك', copiedLabel = 'اتنسخ', className = 'btn btn-ghost btn-sm' }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const value = text.startsWith('/') ? `${window.location.origin}${text}` : text;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement('textarea');
      el.value = value;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button type="button" className={className} onClick={copy} aria-live="polite">
      {copied ? copiedLabel : label}
    </button>
  );
}
