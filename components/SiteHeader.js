import Link from 'next/link';

export default function SiteHeader() {
  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <Link href="/" className="brand" aria-label="همسة — الصفحة الرئيسية">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">همسة</span>
          <span className="brand-sub">ANONYMOUS</span>
        </Link>
        <nav className="nav">
          <a href="/#how">إزاي بيشتغل</a>
          <a href="/#rules">القواعد</a>
          <Link href="/manage">لوحة التحكم</Link>
        </nav>
      </div>
    </header>
  );
}
