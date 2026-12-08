'use client';

import { useAuth } from '@/components/AuthProvider';
import InboxConsole from '@/components/InboxConsole';

export default function InboxPage() {
  const { user, ready, openAuth } = useAuth();

  if (!ready) {
    return (
      <div className="shell console-shell">
        <div className="empty">بيفتح…</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="shell console-shell">
        <div className="claim-card stack-sm" style={{ maxWidth: 380, marginInline: 'auto' }}>
          <p className="claim-title">صندوقك محتاج تسجيل دخول</p>
          <button type="button" className="btn btn-primary" onClick={() => openAuth('signin')}>
            تسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="shell console-shell">
      <InboxConsole />
    </div>
  );
}
