// الإعدادات، وطريقة التثبيت، والسجل.
import * as store from '../store.js';
import { num, duration, esc } from '../format.js';
import { confirmBox, toast, dialog } from '../ui.js';
import { isIOS, standalone } from '../env.js';
import { LockScreen, Shake, KeepAwake } from '../device.js';

const OPTIONS = [
  ['lockScreen', 'أزرار شاشة القفل', 'يظهر التطبيق كمشغّل صوت صامت، فتعمل أزرار الإيقاف من شاشة القفل والسماعة. يعزف نغمة الهدف ولو كانت الشاشة مقفلة (للأهداف حتى 30 دقيقة).', () => LockScreen.supported],
  ['chime', 'نغمة عند بلوغ الهدف', '', () => true],
  ['vibrate', 'اهتزاز عند بلوغ الهدف', 'يعمل على أندرويد فقط.', () => 'vibrate' in navigator],
  ['shake', 'هزّ الجوال للإيقاف المؤقت', 'هزّة قوية ثلاث مرات. لا يعمل والشاشة مقفلة.', () => Shake.supported],
  ['keepAwake', 'إبقاء الشاشة مضاءة أثناء الذكر', 'يستهلك البطارية.', () => KeepAwake.supported],
];


function exportBackup() {
  const text = store.exportData();
  dialog(`<h3>نسخة بياناتك</h3>
    <p class="hint">احفظ هذا النص في الملاحظات أو أرسله لنفسك، ثم الصقه في «استعادة من نسخة».</p>
    <textarea id="bk" class="bk" readonly rows="6"></textarea>
    <div class="row"><button class="btn primary" id="cp">نسخ</button><button class="btn" data-close>إغلاق</button></div>`, (el) => {
    const ta = el.querySelector('#bk');
    ta.value = text;
    el.querySelector('#cp').onclick = async () => {
      try { await navigator.clipboard.writeText(text); toast('نُسخت البيانات'); }
      catch { ta.focus(); ta.select(); toast('حدّد النص وانسخه يدوياً'); }
    };
  });
}

function importBackup(done) {
  dialog(`<h3>استعادة من نسخة</h3>
    <p class="hint">الصق نص النسخة هنا. ستحل معايراتها وسجلها محل الموجود الآن.</p>
    <textarea id="bk" class="bk" rows="6" dir="ltr"></textarea>
    <div class="row"><button class="btn primary" id="ok">استعادة</button><button class="btn" data-close>إلغاء</button></div>`, (el, close) => {
    el.querySelector('#ok').onclick = () => {
      try {
        const n = store.importData(el.querySelector('#bk').value.trim());
        close(); toast(`استُعيدت البيانات (${num(n)} ذكر)`); done();
      } catch { toast('هذا النص ليس نسخة صالحة'); }
    };
  });
}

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
        <label class="opt"><span><b>مدة الضغط المطوّل للإيقاف</b><small>إن رفعت إصبعك قبلها يكمل العداد، وإن أكملتها صار الإيقاف كاملاً.</small></span>
          <select id="hold">${[3, 5, 7, 10].map((n) => `<option value="${n}">${num(n)} ث</option>`).join('')}</select></label>
      </div>

      <h2>نسخة احتياطية</h2>
      <p>انسخ معايرتك وسجلك لتنقلها إلى جهاز آخر أو إلى التطبيق المثبّت، أو لتحفظها عندك.</p>
      <div class="row"><button class="btn" id="exp">نسخ بياناتي</button><button class="btn" id="imp">استعادة من نسخة</button></div>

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
    const hold = root.querySelector('#hold');
    hold.value = set.holdSeconds;
    hold.onchange = () => store.setSetting('holdSeconds', +hold.value);
    root.querySelector('#exp').onclick = exportBackup;
    root.querySelector('#imp').onclick = () => importBackup(render);
    root.querySelector('#reset').onclick = () => confirmBox('حذف كل الأذكار المضافة والمعايرات والسجل؟', 'حذف الكل', () => { store.resetAll(); toast('حُذفت البيانات'); go('home'); }, true);
  }
  render();
}
