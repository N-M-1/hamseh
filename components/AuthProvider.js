'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AuthModal from '@/components/AuthModal';

const Ctx = createContext({
  user: null,
  google: false,
  ready: false,
  openAuth: () => {},
  closeAuth: () => {},
  refresh: async () => {},
  signOut: async () => {},
});

export function useAuth() {
  return useContext(Ctx);
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [google, setGoogle] = useState(false);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json();
      // A failed check is not a sign-out: keep whoever was already signed in.
      if (res.ok) setUser(data.user || null);
      // Never let a failed check hide the Google button.
      if (typeof data.google === 'boolean') setGoogle(data.google);
    } catch {
      /* network hiccup: leave the session as it was */
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth')) {
      setMode('signin');
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const openAuth = useCallback((next = 'signin') => setMode(next), []);
  const closeAuth = useCallback(() => setMode(null), []);

  const signOut = useCallback(async () => {
    await fetch('/api/auth/signout', { method: 'POST' });
    setUser(null);
    window.location.href = '/';
  }, []);

  return (
    <Ctx.Provider value={{ user, google, ready, openAuth, closeAuth, refresh, signOut }}>
      {children}
      <AuthModal
        open={Boolean(mode)}
        mode={mode || 'signin'}
        google={google}
        setMode={setMode}
        onClose={closeAuth}
        onDone={refresh}
      />
    </Ctx.Provider>
  );
}
