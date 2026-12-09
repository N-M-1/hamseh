import Link from 'next/link';

export const metadata = {
  title: 'شروط الاستخدام',
  description: 'قواعد استخدام همسة: إيه المسموح وإيه اللي بيتشال.',
};

const items = [
  {
    title: 'همسة إيه',
    body: 'صفحة بلينك واحد. أي حد يبعت لك همسة مجهولة، نص أو صورة أو ڤويس أو فيديو، وانت ترد علنًا على اللي يعجبك.',
  },
  {
    title: 'اللي ممنوع',
    body: 'تهديد، تحرش، كلام كراهية، نشر بيانات حد من غير إذنه، صور أو فيديوهات لناس من غير موافقتهم، سبام، انتحال شخصية، محتوى جنسي، أو أي حاجة مخالفة للقانون.',
  },
  {
    title: 'مسؤوليتك',
    body: 'انت مسؤول عن اللي بتبعته، نص أو صورة أو ڤويس أو فيديو. صاحب الصفحة يقدر يمسح أي همسة واصلة له في أي وقت، وانت مسؤول إن اللي بتبعته يكون ليك حق تنشره.',
  },
  {
    title: 'الردود',
    body: 'الرد بيوصل للي كتب الهمسة من خلال لينك سرّي بياخده بعد الإرسال. مش مضمون إنه يفتح اللينك أو يقرا الرد، ومحدش غير اللي معاه اللينك بيشوف الرد الخاص.',
  },
  {
    title: 'حسابك',
    body: 'حساب واحد للشخص. ممنوع تستخدم الموقع في تخريب الخدمة أو محاولة اختراقها أو التحايل على حدود الإرسال.',
  },
  {
    title: 'المحتوى المخالف',
    body: 'بنشيل أي محتوى مخالف، ونقدر نقفل أي صفحة أو حساب من غير إشعار.',
  },
  {
    title: 'الخدمة',
    body: 'الخدمة مجانية وممكن تتغير أو تقف في أي وقت. بنحاول ننبه قبل أي تغيير كبير.',
  },
  {
    title: 'المسؤولية',
    body: 'الموقع مش مسؤول عن اللي المستخدمين بيكتبوه أو بيرفعوه، ولا عن أي ضرر ناتج عن استخدامه.',
  },
  {
    title: 'القانون',
    body: 'الشروط دي بتمشي بقوانين مصر.',
  },
];

export default function Terms() {
  return (
    <div className="shell compose-wrap">
      <div className="compose-head">
        <span className="kicker">شروط الاستخدام</span>
        <h1 className="compose-title">قواعد همسة</h1>
        <p className="lede">آخر تحديث: ٩ ديسمبر ٢٠٢٦</p>
      </div>

      <div className="stack">
        {items.map((item) => (
          <div className="card" key={item.title}>
            <h2 className="card-title">{item.title}</h2>
            <p className="lede" style={{ marginBlockStart: 8 }}>
              {item.body}
            </p>
          </div>
        ))}

        <div className="card">
          <h2 className="card-title">تواصل</h2>
          <p className="lede" style={{ marginBlockStart: 8 }}>
            أي سؤال أو بلاغ:{' '}
            <a href="mailto:ahmedeopop@gmail.com">ahmedeopop@gmail.com</a>
          </p>
        </div>

        <p className="form-note">
          <Link className="link-quiet" href="/privacy">
            سياسة الخصوصية
          </Link>
        </p>
      </div>
    </div>
  );
}
