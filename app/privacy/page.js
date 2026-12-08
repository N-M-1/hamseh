import Link from 'next/link';

export const metadata = {
  title: 'سياسة الخصوصية',
  description: 'إيه اللي همسة بتحفظه عنك، وإيه اللي مابتحفظهوش.',
};

const items = [
  {
    title: 'الحساب',
    body: 'بنسجّل الاسم والإيميل بس. لو دخلت بجوجل، بناخد الاسم والإيميل من حسابك، ومابنشوفش الباسورد. لو سجلت بإيميل وباسورد، الباسورد بيتحفظ مشفّر ومحدش يقدر يقراه.',
  },
  {
    title: 'الهمسات',
    body: 'بنحفظ نص الهمسة، وردك عليها لو رديت، واسم صفحتك، ووقت الإرسال.',
  },
  {
    title: 'هوية المرسل',
    body: 'مابنحفظهاش. مفيش آي بي، ولا حساب، ولا أي حاجة تربط الهمسة باللي كتبها.',
  },
  {
    title: 'الكوكيز',
    body: 'كوكي واحد عشان تفضل مسجل داخل، وكوكي مؤقت بيتبعت وقت تسجيل الدخول بجوجل وبيموت بعد ١٠ دقايق. الوضع الفاتح والغامق بيتحفظ في متصفحك انت بس.',
  },
  {
    title: 'مين بيشوف البيانات',
    body: 'الموقع والتخزين على Vercel. مفيش إعلانات، ولا بيع بيانات، ولا تتبع. خطوط الصفحة بتتحمّل من سيرفرات جوجل.',
  },
  {
    title: 'المسح',
    body: 'تقدر تمسح أي همسة من الإنبوكس في أي وقت. لو عايز تمسح حسابك كله، ابعت من نفس الإيميل اللي سجلت بيه.',
  },
];

export default function Privacy() {
  return (
    <div className="shell compose-wrap">
      <div className="compose-head">
        <span className="kicker">سياسة الخصوصية</span>
        <h1 className="compose-title">خصوصيتك في همسة</h1>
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
            لأي سؤال أو طلب مسح:{' '}
            <a href="mailto:ahmedeopop@gmail.com">ahmedeopop@gmail.com</a>
          </p>
        </div>

        <p className="form-note">
          <Link className="link-quiet" href="/terms">
            شروط الاستخدام
          </Link>
        </p>
      </div>
    </div>
  );
}
