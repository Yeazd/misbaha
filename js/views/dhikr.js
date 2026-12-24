// صفحة الذكر: تفتح من الرئيسية بلمسة واحدة، فيبدأ عدّ تنازلي ثم يبدأ العد تلقائياً.
// المعايرة الكاملة أو الرجوع يلغيان العدّ التنازلي، ولمس الدائرة يبدأ فوراً.
// الهدف يُغيَّر هنا أو أثناء العد من صفحة الجلسة.
import * as store from '../store.js';
import * as ctl from '../controller.js';
import { TARGETS } from '../adhkar.js';
import { num, sec, perMinute, esc } from '../format.js';
import { unlockAudio, askMotionPermission } from '../device.js';

const COUNTDOWN = 3;

// يُستدعى من اللمسة التي فتحت الصفحة: يسمح بالصوت والهز لاحقاً دون لمسة جديدة
export function prepareFromTap() {
  unlockAudio();
  if (store.settings().shake) askMotionPermission();
}

export default function dhikr(root, { id, auto = true }, go) {
  const d = store.dhikr(id);
  if (!d) return go('home');
  store.get().lastDhikr = id;
  store.save();
  let target = d.target ?? store.get().lastTarget ?? 100;
  let left = auto ? COUNTDOWN : 0;
  let timer = null;

  const stop = () => { clearInterval(timer); timer = null; };

  function begin() {
    stop();
    store.updateDhikr(id, { target });
    ctl.start(id, target);
    go('session');
  }

  function tick() {
    left -= 1;
    if (left <= 0) return begin();
    paintCount();
  }

  function restart() {
    stop();
    left = COUNTDOWN;
    paintCount();
    timer = setInterval(tick, 1000);
  }

  function paintCount() {
    const el = root.querySelector('#cd');
    if (!el) return;
    el.querySelector('.n').textContent = left > 0 ? num(left) : '▶';
    el.querySelector('.s').textContent = left > 0 ? 'يبدأ العد… المس للبدء الآن' : 'المس للبدء';
    el.classList.toggle('idle', left <= 0);
    el.style.setProperty('--p', left > 0 ? (COUNTDOWN - left) / COUNTDOWN : 1);
  }

  function render() {
    const isPreset = TARGETS.includes(target);
    root.innerHTML = `
      <button class="back" id="back">رجوع</button>
      <p class="dhikr-text">${esc(d.text)}</p>
      <p class="pace-line">${sec(d.pace)} ث للذكر · ${num(perMinute(d.pace))} في الدقيقة · ${d.calibrated ? '<b>معايَرة لك</b>' : '<i>سرعة افتراضية</i>'}</p>
      <button class="countdown" id="cd" aria-live="polite"><span class="n"></span><span class="s"></span></button>
      <h2>العدد</h2>
      <div class="chips" role="radiogroup" aria-label="العدد">
        ${TARGETS.map((t) => `<button class="chip" role="radio" aria-checked="${t === target}" data-t="${t}">${t ? num(t) : 'مفتوح'}</button>`).join('')}
        <label class="chip custom ${!isPreset ? 'on' : ''}">آخر
          <input id="ct" type="number" inputmode="numeric" min="1" max="100000" value="${!isPreset ? target : ''}" aria-label="عدد آخر"></label>
      </div>
      ${d.calibrated ? '' : '<p class="note">هذه سرعة افتراضية وقد لا تناسبك. اترك العد يبدأ، ثم اضغط «عاير الآن» وأنت تذكر، فيُعاد حساب الجلسة بسرعتك.</p>'}
      <div class="actions">
        <button class="btn ghost" id="cal">معايرة كاملة قبل البدء</button>
      </div>`;

    root.querySelector('#back').onclick = () => { stop(); go('home'); };
    root.querySelector('#cal').onclick = () => { stop(); go('calibrate', { id }); };
    root.querySelector('#cd').onclick = () => begin();
    root.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => {
      target = +b.dataset.t;
      store.updateDhikr(id, { target });
      root.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      root.querySelector('.chip.custom').classList.remove('on');
      root.querySelector('#ct').value = '';
    });
    const ct = root.querySelector('#ct');
    ct.onfocus = stop; // يكتب عدداً: نوقف العدّ حتى ينتهي
    ct.oninput = () => {
      const v = Math.floor(+ct.value);
      if (v > 0) {
        target = v;
        store.updateDhikr(id, { target });
        root.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-checked', 'false'));
        ct.parentElement.classList.add('on');
      }
    };
    ct.onkeydown = (e) => { if (e.key === 'Enter') { ct.blur(); restart(); } };
    paintCount();
  }

  render();
  if (auto) timer = setInterval(tick, 1000);
  return stop;
}
