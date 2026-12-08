import Link from 'next/link';
import ClaimForm from '@/components/ClaimForm';
import LetterDemo from '@/components/LetterDemo';

const STEPS = [
  {
    title: 'اختار اسمك',
    text: 'صفحتك بتبقى على /u/اسمك. الاسم ثابت، لكن الاسم الظاهر والنبذة والسؤال تقدر تغيّرهم في أي وقت.',
  },
  {
    title: 'شارك اللينك',
    text: 'في البايو، الستوري، أو جوه شات. اللي يفتحه يكتب من غير حساب ومن غير ما تعرف مين هو.',
  },
  {
    title: 'اقرا واختار',
    text: 'كل همسة توصلك في صندوقك. ترد عليها علنًا، تأرشفها، أو تحذفها. اللي تنشره بس هو اللي يبان.',
  },
];

const RULES = [
  { title: 'مفيش لينكات ولا أرقام', text: 'أي رسالة فيها لينك أو رقم تليفون بترجع لصاحبها قبل ما توصلك.' },
  { title: 'فلتر للكلام الجارح', text: 'السب والتحرش بيتمنع آليًا. همسة مساحة للصدق، مش ساحة خناق.' },
  { title: 'تقدر توقف الاستقبال', text: 'مفتاح واحد في لوحة التحكم بيقفل الباب مؤقتًا من غير ما تخسر حاجة.' },
  { title: 'هوية المرسل مش بتتسجل', text: 'مفيش اسم ولا حساب للمرسل. اللي عندنا هو نص الرسالة ووقتها.' },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="shell hero-grid">
          <div className="rise">
            <span className="kicker">رسايل مجهولة · من غير تسجيل للمرسل</span>
            <h1>
              اللي مش بيتقال في الوش،
              <br />
              بيتقال في <em>همسة</em>.
            </h1>
            <p className="lede hero-sub">
              صفحة شخصية بلينك واحد. أي حد يفتحه يكتب لك اللي في نفسه من غير ما
              تعرف مين، وانت تختار اللي ترد عليه علنًا — بهدوء وبأدب.
            </p>

            <div className="facts">
              <div className="fact">
                <span className="fact-num">01</span>
                <b>من غير حساب للمرسل</b>
                <span>يفتح اللينك ويكتب، خلاص.</span>
              </div>
              <div className="fact">
                <span className="fact-num">02</span>
                <b>الردود باختيارك</b>
                <span>مفيش حاجة بتتنشر غير بإيدك.</span>
              </div>
              <div className="fact">
                <span className="fact-num">03</span>
                <b>صندوقك لوحدك</b>
                <span>الهمسات بتوصلك انت بس.</span>
              </div>
            </div>

            <LetterDemo />
          </div>

          <div className="rise rise-2">
            <ClaimForm />
          </div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="shell">
          <div className="section-head">
            <span className="kicker">إزاي بيشتغل</span>
            <h2 className="section-title">تلات خطوات، ومفيش تعقيد.</h2>
          </div>
          <div className="steps" style={{ marginBlockStart: 26 }}>
            {STEPS.map((step, index) => (
              <div className="step" key={step.title}>
                <span className="step-num">0{index + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBlockStart: 0 }}>
        <div className="shell">
          <div className="section-head">
            <span className="kicker">شكل المحادثة</span>
            <h2 className="section-title">كل همسة بتوصل زي ورقة.</h2>
            <p className="lede">
              المرسل مجهول دايمًا. الرد بيكتبه صاحب الصفحة بإيده، واللي ينشره بس
              هو اللي الناس تشوفه.
            </p>
          </div>

          <div style={{ display: 'grid', gap: 0, marginBlockStart: 26, maxWidth: 720 }}>
            <article className="letter">
              <div className="letter-body">
                بحب طريقة إنك بتسمع أكتر من إنك بتتكلم. الناس بتحس بالأمان معاك،
                وده مش حاجة صغيرة.
              </div>
              <div className="letter-foot">
                <span className="seal">
                  <span className="seal-dot" aria-hidden="true" />
                  همسة مجهولة
                </span>
                <span className="mono">مثال</span>
              </div>
            </article>
            <div className="reply">
              <div className="reply-label">ردّ صاحب الصفحة</div>
              <div className="reply-body">
                الكلام ده جالي في يوم محتاجه. شكرًا إنك كتبته.
              </div>
            </div>
          </div>

          <div className="cta-row">
            <Link className="btn btn-ghost btn-sm" href="/u/demo">
              شوف صفحة كاملة كمثال
            </Link>
          </div>
        </div>
      </section>

      <section className="section" id="rules" style={{ paddingBlockStart: 0 }}>
        <div className="shell">
          <div className="section-head">
            <span className="kicker">القواعد</span>
            <h2 className="section-title">المكان ده محتاج حدود واضحة.</h2>
          </div>
          <div className="rules">
            {RULES.map((rule) => (
              <div className="rule-item" key={rule.title}>
                <span className="tick" aria-hidden="true" />
                <div>
                  <h3>{rule.title}</h3>
                  <p>{rule.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="cta-row">
            <Link className="btn btn-primary" href="/manage">
              عندي صفحة بالفعل
            </Link>
            <a className="btn btn-quiet" href="#top">
              اعمل صفحة من الأول ↑
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
