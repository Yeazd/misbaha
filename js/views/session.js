// شاشة الجلسة: العدد التقديري الكبير، وزرّا الإيقاف المؤقت والإنهاء.
import * as store from '../store.js';
import * as ctl from '../controller.js';
import { num, clock, duration, esc } from '../format.js';
import { beadRing, lightBeads, BEADS, toast } from '../ui.js';
import { LockScreen } from '../device.js';
import { openCorrect } from './correct.js';

export default function session(root, _p, go) {
  const s0 = ctl.current();
  if (!s0) return go('home');
  const d = store.dhikr(s0.dhikrId);

  root.innerHTML = `
    <p class="dhikr-text">${esc(d?.text || '')}</p>
    <div class="counter big">${beadRing()}
      <div class="center">
        <output id="n" class="count" aria-live="off"></output>
        <span id="of" class="sub"></span>
      </div>
    </div>
    <p id="status" class="status" aria-live="polite"></p>
    <div class="controls">
      <button class="btn primary huge" id="pp"></button>
      <button class="btn huge stop" id="stop">إنهاء</button>
    </div>
    <button class="btn ghost" id="fix">تصحيح العدد</button>
    <ul id="caps" class="caps"></ul>`;

  const ring = root.querySelector('.ring');
  const $n = root.querySelector('#n');
  const $of = root.querySelector('#of');
  const $st = root.querySelector('#status');
  const $pp = root.querySelector('#pp');

  function caps() {
    const set = store.settings();
    const items = [];
    if (set.lockScreen && LockScreen.supported) items.push(ctl.lockActive() ? 'أزرار الإيقاف ظاهرة في شاشة القفل وسماعة البلوتوث' : 'المس الشاشة لتفعيل أزرار شاشة القفل');
    if (set.shake) items.push(ctl.shakeActive() ? 'هزّ الجوال للإيقاف المؤقت أو المتابعة' : 'الهز غير متاح على هذا الجهاز أو لم يُسمح به');
    root.querySelector('#caps').innerHTML = items.map((t) => `<li>${t}</li>`).join('');
  }

  function update() {
    const s = ctl.current();
    if (!s) return;
    const t = ctl.tick();
    const c = Math.floor(t.count);
    $n.textContent = num(c);
    $of.textContent = s.target ? `من ${num(s.target)} تقريباً` : 'تقريباً';
    lightBeads(ring, s.target ? Math.round(BEADS * Math.min(1, t.count / s.target)) : (c % BEADS) + (c > 0 && c % BEADS === 0 ? BEADS : 0));
    ring.classList.toggle('done', !!s.targetHit);
    const paused = s.status !== 'running';
    root.dataset.state = paused ? 'paused' : 'running';
    $pp.textContent = paused ? 'متابعة' : 'إيقاف مؤقت';
    let line = `${paused ? 'متوقف' : 'جارٍ'} · ${clock(t.activeMs)}`;
    if (s.targetHit) line += ' · بلغت الهدف';
    else if (t.msToTarget != null) line += ` · باقٍ نحو ${duration(t.msToTarget)}`;
    $st.textContent = line;
  }

  $pp.onclick = () => { ctl.togglePause(); if (!ctl.lockActive()) ctl.attachDevices().then(caps); update(); };
  root.querySelector('#stop').onclick = () => { ctl.finish(); go('finish'); };
  root.querySelector('#fix').onclick = () => openCorrect(update);

  const off = ctl.onChange((e) => {
    if (e.type === 'target') toast('بلغت الهدف، تقبّل الله');
    if (e.type === 'shake') toast('لم يُسمح باستخدام الهز');
    if (e.type === 'devices' || e.type === 'shake') caps();
    update();
  });
  const iv = setInterval(update, 200);
  const vis = () => { update(); caps(); };
  document.addEventListener('visibilitychange', vis);
  update(); caps();

  return () => { clearInterval(iv); off(); document.removeEventListener('visibilitychange', vis); };
}
