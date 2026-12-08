import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="shell compose-wrap" style={{ textAlign: 'center', maxWidth: 520 }}>
      <div className="stack" style={{ justifyItems: 'center' }}>
        <span className="seal">
          <span className="seal-dot" aria-hidden="true" />
          404
        </span>
        <h1 className="compose-title">الصفحة دي مش موجودة</h1>
        <p className="lede">
          يمكن اللينك اتكتب غلط، أو صاحب الصفحة غيّر الاسم. جرّب تتأكد من اللينك
          تاني.
        </p>
        <Link className="btn btn-primary" href="/">
          الرئيسية
        </Link>
      </div>
    </div>
  );
}
