'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const DURATION = 620;

export default function ThemeToggle() {
  const [theme, setTheme] = useState('light');
  const busy = useRef(false);

  useEffect(() => {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    setTheme(current);
  }, []);

  const apply = useCallback((next) => {
    document.documentElement.setAttribute('data-theme', next);
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem('hamseh:theme', next);
    } catch {
      /* ignore */
    }
    setTheme(next);
  }, []);

  const toggle = useCallback(() => {
    if (busy.current) return;
    const next = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;

    // No view transitions (or reduced motion): swap straight away, nothing to blank.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduced) {
      apply(next);
      return;
    }

    busy.current = true;
    // dark comes in from the top-right corner, light comes back from the bottom-left
    root.style.setProperty('--wipe-x', next === 'dark' ? '100%' : '0%');
    root.style.setProperty('--wipe-y', next === 'dark' ? '0%' : '100%');
    root.setAttribute('data-wipe', next === 'dark' ? 'to-dark' : 'to-light');

    // The transition snapshots both themes fully rendered and slides the boundary
    // between them, so every word stays on screen while the colour changes.
    const transition = document.startViewTransition(() => apply(next));
    const done = () => {
      root.removeAttribute('data-wipe');
      busy.current = false;
    };
    transition.finished.then(done, done);
  }, [theme, apply]);

  return (
    <button
      type="button"
      className="icon-btn"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الليلي'}
      title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الليلي'}
    >
      {theme === 'dark' ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7" />
        </svg>
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M20 14.2A8.4 8.4 0 1 1 9.8 4a6.9 6.9 0 0 0 10.2 10.2Z" />
        </svg>
      )}
    </button>
  );
}
