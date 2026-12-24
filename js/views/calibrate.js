// المعايرة: نقرة عند البدء، ثم نقرة عند نهاية كل ذكر، خمس مرات.
import * as store from '../store.js';
import * as C from '../calibration.js';
import { num, sec, perMinute, esc } from '../format.js';
import { tapFeedback } from '../device.js';

export default function calibrate(root, { id }, go) {
  const d = store.dhikr(id);
  if (!d) return go('home');
  let c = C.create();

  function render() {
    const n = c.taps.length;
    const iv = C.intervals(c);
    const fin = C.done(c);
    const avg = C.average(c);
    const label = n === 0 ? 'اضغط وابدأ الذكر' : fin ? 'تم' : `انتهيت من الذكر ${num(n)}`;
    root.innerHTML = `
      <button class="back" id="back">رجوع</button>
      <h1>معايرة السرعة</h1>
      <p class="dhikr-text">${esc(d.text)}</p>
      <p class="lead">${fin ? 'هذه سرعتك. تحقق منها بالعداد قبل الحفظ.' : `اذكر بسرعتك المعتادة وأنت تعمل، لا أسرع ولا أبطأ. اضغط مرة عند البدء، ثم مرة عند نهاية كل ذكر، ${num(C.REPS)} مرات.`}</p>
      ${fin ? `
        <div class="result">
          <span class="big-num">${sec(avg)}</span><span class="unit">ثانية للذكر</span>
          <span class="sub">نحو ${num(perMinute(avg))} في الدقيقة${C.outliers(c) ? ` · استبعدنا ${num(C.outliers(c))} نقرة متأخرة` : ''}</span>
        </div>
        <div class="actions">
          <button class="btn primary big" id="verify">تحقق بالعداد</button>
          <button class="btn" id="again">أعد المعايرة</button>
        </div>` : `
        <button class="tap" id="tap" aria-live="polite">${label}</button>
        <div class="dots" aria-hidden="true">${Array.from({ length: C.REPS }, (_, i) => `<span class="${i < iv.length ? 'on' : ''}"></span>`).join('')}</div>`}
      ${iv.length ? `<ol class="intervals">${iv.map((x) => `<li>${sec(x)} ث</li>`).join('')}</ol>` : ''}`;

    root.querySelector('#back').onclick = () => go('dhikr', { id });
    const t = root.querySelector('#tap');
    if (t) t.addEventListener('pointerdown', (e) => { e.preventDefault(); C.tap(c, performance.now()); tapFeedback(); render(); });
    // لوحة المفاتيح أيضاً
    if (t) t.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); C.tap(c, performance.now()); render(); root.querySelector('#tap')?.focus(); } });
    root.querySelector('#verify')?.addEventListener('click', () => go('verify', { id, pace: avg }));
    root.querySelector('#again')?.addEventListener('click', () => { c = C.create(); render(); });
  }

  render();
}
