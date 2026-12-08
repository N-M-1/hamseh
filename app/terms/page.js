import Link from 'next/link';

export const metadata = {
  title: 'شروط الاستخدام',
  description: 'قواعد استخدام همسة: إيه المسموح وإيه اللي بيتشال.',
};

const items = [
  {
    title: 'همسة إيه',
    body: 'صفحة بلينك واحد. أي حد يكتب لك همسة مجهولة، وانت ترد علنًا على اللي يعجبك.',
  },
  {
    title: 'اللي ممنوع',
    body: 'تهديد، تحرش، كلام كراهية، نشر بيانات حد من غير إذنه، سبام، انتحال شخصية، محتوى جنسي، أو أي حاجة مخالفة للقانون.',
  },
  {
    title: 'مسؤوليتك',
    body: 'انت مسؤول عن اللي بتكتبه. تقدر تمسح أي همسة انت كاتبها أو واصلاك.',
  },
  {
    title: 'حسابك',
    body: 'حساب واحد للشخص. ممنوع تستخدم الموقع في تخريب الخدمة أو محاولة اختراقها.',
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
    body: 'الموقع مش مسؤول عن اللي المستخدمين بيكتبوه، ولا عن أي ضرر ناتج عن استخدامه.',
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
        <p className="lede">آخر تحديث: ٨ ديسمبر ٢٠٢٦</p>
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
