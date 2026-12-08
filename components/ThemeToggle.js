'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const DARK = '#0d0b08';
const LIGHT = '#f5f0e5';

export default function ThemeToggle() {
  const [theme, setTheme] = useState('light');
  const [wipe, setWipe] = useState(null);
  const [mounted, setMounted] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    setMounted(true);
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
    busy.current = true;
    const next = theme === 'dark' ? 'light' : 'dark';
    // dark paints in from the top-right corner, light paints in from the bottom-left
    setWipe({ next, on: false });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setWipe((w) => (w ? { ...w, on: true } : w)));
    });
    setTimeout(() => {
      apply(next);
      setTimeout(() => {
        setWipe(null);
        busy.current = false;
      }, 120);
    }, 640);
  }, [theme, apply]);

  return (
    <>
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

      {wipe && mounted
        ? createPortal(
            <div
              className={`wipe${wipe.on ? ' on' : ''}`}
              style={{
                background: wipe.next === 'dark' ? DARK : LIGHT,
                '--ox': wipe.next === 'dark' ? '100%' : '0%',
                '--oy': wipe.next === 'dark' ? '0%' : '100%',
              }}
              aria-hidden="true"
            />,
            document.body
          )
        : null}
    </>
  );
}
