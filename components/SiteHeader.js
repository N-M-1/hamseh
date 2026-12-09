'use client';

import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import ThemeToggle from '@/components/ThemeToggle';

export default function SiteHeader() {
  const { user, ready, openAuth, signOut } = useAuth();

  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <Link href="/" className="brand" aria-label="همسة">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">همسة</span>
        </Link>

        <div className="topbar-actions">
          <ThemeToggle />
          {!ready ? (
            <span className="auth-skeleton" />
          ) : user ? (
            <>
              <Link className="btn btn-ghost btn-sm" href="/inbox">
                صندوقي
              </Link>
              <button
                type="button"
                className="link-quiet"
                onClick={() => {
                  // One stray tap next to «صندوقي» should not sign anyone out.
                  if (window.confirm('تسجيل الخروج؟')) signOut();
                }}
              >
                خروج
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openAuth('signin')}>
              تسجيل الدخول
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
