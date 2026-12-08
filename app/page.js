import Link from 'next/link';
import ClaimForm from '@/components/ClaimForm';

export default function Home() {
  return (
    <section className="hero">
      <div className="shell hero-grid">
        <div className="rise">
          <h1>
            كل اللي مش بتقدر تقوله،
            <br />
            اكتبه في <em>همسة</em>.
          </h1>
          <p className="lede hero-sub">
            صفحة بلينك واحد. أي حد يكتب لك مجهول، وانت ترد علنًا على اللي يعجبك.
          </p>
          <p className="hero-note">
            <Link href="/u/demo">شوف صفحة كمثال</Link>
          </p>
        </div>

        <div className="rise rise-2">
          <ClaimForm />
        </div>
      </div>
    </section>
  );
}
