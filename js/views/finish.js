// ملخص الجلسة بعد الإنهاء: حفظ، تصحيح، متابعة، أو تجاهل.
import * as ctl from '../controller.js';
import { num, duration, esc } from '../format.js';
import { toast, confirmBox } from '../ui.js';
import { openCorrect } from './correct.js';

export default function finish(root, _p, go) {
  if (!ctl.current()) return go('home');

  function render() {
    const s = ctl.summary();
    root.innerHTML = `
      <h1>تقبّل الله</h1>
      <p class="dhikr-text">${esc(s.text)}</p>
      <div class="result">
        <span class="big-num">${num(s.count)}</span><span class="unit">مرة تقريباً</span>
        <span class="sub">في ${duration(s.ms)}${s.target ? ` · الهدف ${num(s.target)}` : ''}</span>
      </div>
      <div class="actions">
        <button class="btn primary big" id="save">حفظ في السجل</button>
        <button class="btn" id="fix">العدد غير دقيق؟ صحّحه</button>
        <button class="btn" id="cont">متابعة الذكر</button>
        <button class="btn ghost" id="drop">تجاهل الجلسة</button>
      </div>`;
    root.querySelector('#save').onclick = () => { ctl.saveAndClose(); toast('حُفظت الجلسة'); go('home'); };
    root.querySelector('#fix').onclick = () => openCorrect(render);
    root.querySelector('#cont').onclick = () => { ctl.resume(); ctl.attachDevices(); go('session'); };
    root.querySelector('#drop').onclick = () => confirmBox('تجاهل هذه الجلسة دون حفظ؟', 'تجاهل', () => { ctl.discard(); go('home'); }, true);
  }
  render();
}
