// نافذة تصحيح العدد (تُستعمل أثناء الجلسة وعند الإنهاء)
import * as ctl from '../controller.js';
import { num, sec } from '../format.js';
import { dialog, toast } from '../ui.js';

export function openCorrect(done) {
  const wasRunning = ctl.current()?.status === 'running';
  ctl.pause(); // نجمّد العدد أثناء التصحيح
  const est = ctl.summary().count;
  const finishUp = () => { if (wasRunning) ctl.resume(); done?.(); };

  dialog(`
    <h3>تصحيح العدد</h3>
    <p class="hint">التقدير الحالي ${num(est)}. أدخل العدد الذي تعرف أنك بلغته، وسيتعلم التطبيق سرعتك منه.</p>
    <div class="stepper">
      <button class="btn" data-d="-10">−10</button><button class="btn" data-d="-1">−1</button>
      <input id="v" type="number" inputmode="numeric" min="0" value="${est}" aria-label="العدد الصحيح">
      <button class="btn" data-d="1">+1</button><button class="btn" data-d="10">+10</button>
    </div>
    <div class="row">
      <button class="btn primary" id="ok">اعتمد هذا العدد</button>
      <button class="btn" id="cancel">إلغاء</button>
    </div>`, (el, close) => {
    const v = el.querySelector('#v');
    el.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => { v.value = Math.max(0, (+v.value || 0) + +b.dataset.d); });
    el.querySelector('#cancel').onclick = () => { close(); finishUp(); };
    el.querySelector('#ok').onclick = () => {
      const n = Math.floor(+v.value);
      if (!(n >= 0)) { v.focus(); return; }
      const r = ctl.correct(n);
      close();
      toast(r.observed ? `صُحّح العدد، وعُدّلت سرعتك إلى ${sec(r.pace)} ث (كانت ${sec(r.oldPace)})` : 'صُحّح العدد');
      finishUp();
    };
  });
}
