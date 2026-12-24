// التحقق: عداد يتقدم بالسرعة المحسوبة، والمستخدم يذكر معه ويعدّل حتى يتطابقا.
import * as store from '../store.js';
import { PACE_MIN, PACE_MAX } from '../adhkar.js';
import { num, sec, perMinute, esc } from '../format.js';
import { beadRing, lightBeads, BEADS, toast } from '../ui.js';

export default function verify(root, { id, pace: p0 }, go) {
  const d = store.dhikr(id);
  if (!d) return go('home');
  let pace = p0 || d.pace;
  let running = false;
  let n = 0;
  let timer = null;

  root.innerHTML = `
    <button class="back" id="back">رجوع</button>
    <h1>تحقّق من السرعة</h1>
    <p class="lead">اضغط «ابدأ» واذكر مع العداد. إن سبقك العداد أو تأخر عنك فعدّله، ثم احفظ.</p>
    <p class="dhikr-text">${esc(d.text)}</p>
    <div class="counter">${beadRing()}<div class="center"><output id="n" class="count">${num(0)}</output><span id="pc" class="sub"></span></div></div>
    <div class="row two">
      <button class="btn" id="slower">العداد أسرع مني</button>
      <button class="btn" id="faster">العداد أبطأ مني</button>
    </div>
    <div class="actions">
      <button class="btn big" id="run">ابدأ</button>
      <button class="btn primary big" id="save">متطابق، احفظ</button>
      <button class="btn ghost" id="again">أعد المعايرة</button>
    </div>`;

  const ring = root.querySelector('.ring');
  const out = root.querySelector('#n');
  const pc = root.querySelector('#pc');
  const runBtn = root.querySelector('#run');

  const showPace = () => { pc.textContent = `${sec(pace)} ث · ${num(perMinute(pace))}/د`; };
  const step = () => {
    n++;
    out.textContent = num(n);
    lightBeads(ring, ((n - 1) % BEADS) + 1);
    out.classList.remove('pulse'); void out.offsetWidth; out.classList.add('pulse');
    timer = setTimeout(step, pace * 1000);
  };
  const stop = () => { clearTimeout(timer); running = false; runBtn.textContent = 'ابدأ'; };
  const start = () => { n = 0; running = true; runBtn.textContent = 'أوقف'; timer = setTimeout(step, pace * 1000); out.textContent = num(0); lightBeads(ring, 0); };
  const adjust = (f) => {
    pace = Math.min(PACE_MAX, Math.max(PACE_MIN, pace * f));
    showPace();
    if (running) { clearTimeout(timer); timer = setTimeout(step, pace * 1000); }
  };

  showPace();
  runBtn.onclick = () => (running ? stop() : start());
  root.querySelector('#slower').onclick = () => adjust(1.05); // العداد أسرع ← نطيل الزمن
  root.querySelector('#faster').onclick = () => adjust(0.95);
  root.querySelector('#back').onclick = () => go('calibrate', { id });
  root.querySelector('#again').onclick = () => go('calibrate', { id });
  root.querySelector('#save').onclick = () => {
    store.updateDhikr(id, { pace: Math.round(pace * 1000) / 1000, calibrated: true });
    store.get().lastDhikr = id;
    store.save();
    store.requestPersist();
    toast(`حُفظت سرعتك: ${sec(pace)} ثانية للذكر`);
    go('dhikr', { id });
  };

  return () => clearTimeout(timer);
}
