'use client';

import { useEffect } from 'react';

// The reply page is public by link, so "read" is recorded from the browser once
// the page actually opens for a visitor. Link previews and crawlers never run
// this, so they cannot mark a private reply read by themselves.

export default function ReadBeacon({ token }) {
  useEffect(() => {
    if (!token) return;
    let done = false;

    const send = () => {
      if (done) return;
      done = true;
      fetch(`/api/t/${encodeURIComponent(token)}/read`, {
        method: 'POST',
        cache: 'no-store',
        keepalive: true,
      }).catch(() => {});
    };

    if (document.visibilityState === 'visible') {
      send();
      return;
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        document.removeEventListener('visibilitychange', onVisible);
        send();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [token]);

  return null;
}
