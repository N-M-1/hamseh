'use client';

import { useState } from 'react';

const MAX = 400;

export default function LetterDemo() {
  const [value, setValue] = useState('');
  const near = value.length > MAX * 0.85;

  return (
    <div className="letter" style={{ marginBlockStart: 28 }}>
      <textarea
        className="letter-input"
        style={{ border: 0, boxShadow: 'none', padding: 0, minHeight: 132, background: 'transparent', fontSize: '1.28rem' }}
        value={value}
        maxLength={MAX}
        onChange={(e) => setValue(e.target.value)}
        placeholder="اكتب هنا… زي ما لو بتبعت همسة لحد."
        aria-label="معاينة شكل الهمسة"
      />
      <div className="letter-foot">
        <span className="seal">
          <span className="seal-dot" aria-hidden="true" />
          معاينة
        </span>
        <span className="counter" data-near={near} dir="ltr">
          {value.length} / {MAX}
        </span>
      </div>
    </div>
  );
}
