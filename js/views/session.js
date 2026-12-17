// شاشة الجلسة: العدد التقديري الكبير، وزرّا الإيقاف المؤقت والإنهاء.
import * as store from '../store.js';
import * as ctl from '../controller.js';
import { num, clock, duration, esc } from '../format.js';
import { beadRing, lightBeads, BEADS, toast } from '../ui.js';
import { LockScreen, vibrate } from '../device.js';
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
      <button class="btn primary huge" id="pp"><span class="fill" aria-hidden="true"></span><span class="lbl"></span></button>
      <button class="btn huge stop" id="stop">إنهاء</button>
    </div>
    <p class="hold-hint">اضغط مطوّلاً لإيقاف قصير، ثم ارفع إصبعك لتكمل. اضغط مرتين للإيقاف الكامل.</p>
    <button class="btn ghost" id="fix">تصحيح العدد</button>
    <ul id="caps" class="caps"></ul>`;

  const ring = root.querySelector('.ring');
  const $n = root.querySelector('#n');
  const $of = root.querySelector('#of');
  const $st = root.querySelector('#status');
  const $pp = root.querySelector('#pp');
  const $lbl = $pp.querySelector('.lbl');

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
    $lbl.textContent = hold.on ? 'ارفع إصبعك للمتابعة' : paused ? 'متابعة' : 'إيقاف مؤقت';
    let line = `${hold.on ? 'إيقاف قصير' : paused ? 'متوقف' : 'جارٍ'} · ${clock(t.activeMs)}`;
    if (s.targetHit) line += ' · بلغت الهدف';
    else if (t.msToTarget != null) line += ` · باقٍ نحو ${duration(t.msToTarget)}`;
    $st.textContent = line;
  }

  // زر الإيقاف: الضغط المطوّل يوقف العداد ما دام الإصبع على الزر، ويمتلئ شريط داخله.
  // إن رُفع الإصبع قبل امتلائه يكمل العداد، وإن امتلأ صار الإيقاف كاملاً.
  // الضغط مرتين متتاليتين يوقف إيقافاً كاملاً مباشرة. وإن كان متوقفاً فضغطة واحدة تكمل.
  const hold = { on: false, start: 0, timer: null, lastTap: 0, hintTimer: null };
  const DOUBLE_MS = 400;
  const TAP_MS = 300;

  function endHold(resume) {
    clearTimeout(hold.timer);
    hold.on = false;
    $pp.classList.remove('holding');
    if (resume) ctl.resume();
    update();
  }

  $pp.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { $pp.setPointerCapture(e.pointerId); } catch { /* غير مدعوم */ }
    if (!ctl.lockActive()) ctl.attachDevices().then(caps);
    const now = performance.now();
    const s = ctl.current();
    if (!s) return;
    if (s.status !== 'running') { ctl.resume(); update(); return; }
    if (now - hold.lastTap < DOUBLE_MS) { // ضغطتان: إيقاف كامل
      clearTimeout(hold.hintTimer);
      hold.lastTap = 0;
      ctl.pause(); vibrate(40); update();
      return;
    }
    ctl.pause();
    hold.on = true;
    hold.start = now;
    const ms = store.settings().holdSeconds * 1000;
    $pp.style.setProperty('--hold', `${ms}ms`);
    void $pp.offsetWidth; // ليبدأ الشريط من الصفر
    $pp.classList.add('holding');
    hold.timer = setTimeout(() => { endHold(false); vibrate([30, 60, 30]); toast('إيقاف كامل. اضغط «متابعة» حين تعود'); }, ms);
    update();
  });

  const release = () => {
    if (!hold.on) return;
    const held = performance.now() - hold.start;
    endHold(true);
    if (held < TAP_MS) { // ضغطة قصيرة: ننتظر الثانية، وإلا نذكّر بطريقة الاستعمال
      hold.lastTap = performance.now();
      clearTimeout(hold.hintTimer);
      hold.hintTimer = setTimeout(() => toast('اضغط مطوّلاً لإيقاف قصير، أو مرتين للإيقاف الكامل'), DOUBLE_MS + 50);
    }
  };
  $pp.addEventListener('pointerup', release);
  $pp.addEventListener('pointercancel', release);
  $pp.addEventListener('lostpointercapture', release);
  $pp.addEventListener('contextmenu', (e) => e.preventDefault());
  $pp.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); ctl.togglePause(); update(); }
  });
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

  return () => { clearTimeout(hold.timer); clearTimeout(hold.hintTimer); clearInterval(iv); off(); document.removeEventListener('visibilitychange', vis); };
}
