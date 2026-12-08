import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="shell footer-inner">
        <p>هوية المرسل مش بتتسجل. اللي تنشره بس هو اللي يبان.</p>
        <div className="footer-links">
          <Link href="/privacy">الخصوصية</Link>
          <Link href="/terms">الشروط</Link>
          <span className="mono">همسة © {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  );
}
