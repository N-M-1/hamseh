import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="shell footer-inner">
        <div className="stack-sm">
          <p>
            همسة مساحة هادية للكلام اللي بيتقال بصعوبة. هوية المرسل مش بتتسجل،
            واللي انت بتنشره بس هو اللي بيبان.
          </p>
          <span className="mono">© {new Date().getFullYear()} همسة</span>
        </div>
        <div className="footer-links">
          <Link href="/">الرئيسية</Link>
          <a href="/#rules">القواعد</a>
          <Link href="/manage">لوحة التحكم</Link>
        </div>
      </div>
    </footer>
  );
}
