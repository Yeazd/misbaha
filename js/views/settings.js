// الإعدادات، وطريقة التثبيت، والسجل.
import * as store from '../store.js';
import { num, duration, esc } from '../format.js';
import { confirmBox, toast } from '../ui.js';
import { LockScreen, Shake, KeepAwake } from '../device.js';

const OPTIONS = [
  ['lockScreen', 'أزرار شاشة القفل', 'يظهر التطبيق كمشغّل صوت صامت، فتعمل أزرار الإيقاف من شاشة القفل والسماعة. يعزف نغمة الهدف ولو كانت الشاشة مقفلة (للأهداف حتى 30 دقيقة).', () => LockScreen.supported],
  ['chime', 'نغمة عند بلوغ الهدف', '', () => true],
  ['vibrate', 'اهتزاز عند بلوغ الهدف', 'يعمل على أندرويد فقط.', () => 'vibrate' in navigator],
  ['shake', 'هزّ الجوال للإيقاف المؤقت', 'هزّة قوية ثلاث مرات. لا يعمل والشاشة مقفلة.', () => Shake.supported],
  ['keepAwake', 'إبقاء الشاشة مضاءة أثناء الذكر', 'يستهلك البطارية.', () => KeepAwake.supported],
];

const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

export default function settings(root, _p, go) {
  function render() {
    const set = store.settings();
    const hist = store.get().history.slice(0, 30);
    root.innerHTML = `
      <button class="back" id="back">رجوع</button>
      <h1>الإعدادات</h1>
      <div class="opts">
        ${OPTIONS.map(([k, title, hint, ok]) => `
          <label class="opt ${ok() ? '' : 'na'}">
            <span><b>${title}</b>${hint ? `<small>${hint}</small>` : ''}${ok() ? '' : '<small>غير متاح في هذا المتصفح.</small>'}</span>
            <input type="checkbox" role="switch" data-k="${k}" ${set[k] ? 'checked' : ''} ${ok() ? '' : 'disabled'}>
          </label>`).join('')}
        <label class="opt"><span><b>الأرقام</b></span>
          <select id="digits"><option value="latn">123</option><option value="arab">١٢٣</option></select></label>
      </div>

      ${standalone ? '' : `<h2>التثبيت على الشاشة الرئيسية</h2>
      <p>${isIOS ? 'في Safari اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».' : 'من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'} بعدها يعمل التطبيق دون إنترنت.</p>`}

      <h2>كيف يُحسب العدد؟</h2>
      <p>العدد = زمن الذكر الفعلي ÷ زمن الذكر الواحد. هو تقدير لا عدّ، ودقته بقدر دقة المعايرة وانتظامك. كلما صحّحت العدد بعد جلسة تعلّم التطبيق سرعتك الحقيقية. فترات الإيقاف المؤقت لا تُحسب.</p>

      <h2>السجل</h2>
      ${hist.length ? `<ul class="history">${hist.map((h) => `<li><span>${esc(h.text)}</span><b>${num(h.count)}</b><small>${new Date(h.at).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short', numberingSystem: set.digits })} · ${duration(h.ms)}</small></li>`).join('')}</ul>` : '<p class="hint">لا توجد جلسات محفوظة بعد.</p>'}

      <div class="actions"><button class="btn danger" id="reset">حذف كل البيانات</button></div>`;

    root.querySelector('#back').onclick = () => go('home');
    root.querySelectorAll('[data-k]').forEach((i) => i.onchange = () => store.setSetting(i.dataset.k, i.checked));
    const dg = root.querySelector('#digits');
    dg.value = set.digits;
    dg.onchange = () => { store.setSetting('digits', dg.value); document.documentElement.dataset.digits = dg.value; render(); };
    root.querySelector('#reset').onclick = () => confirmBox('حذف كل الأذكار المضافة والمعايرات والسجل؟', 'حذف الكل', () => { store.resetAll(); toast('حُذفت البيانات'); go('home'); }, true);
  }
  render();
}
