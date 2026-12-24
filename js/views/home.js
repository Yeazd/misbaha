// الشاشة الرئيسية: قائمة الأذكار. لمسة على الذكر تفتح صفحته ويبدأ العد بعد عدّ تنازلي.
import * as store from '../store.js';
import { PACE_MIN, PACE_MAX } from '../adhkar.js';
import { num, esc } from '../format.js';
import { prepareFromTap } from './dhikr.js';
import { dialog, confirmBox } from '../ui.js';
import { isIOS, standalone, inAppBrowser } from '../env.js';

// تنبيه حين تكون المعايرة عرضة للضياع
function storageWarning(set) {
  if (inAppBrowser) return `<p class="warn"><b>أنت تفتح المسبحة داخل تطبيق آخر.</b> قد تضيع معايرتك وسجلك عند إغلاقه. افتح الرابط في ${isIOS ? 'Safari' : 'Chrome'} ثم ثبّتها على الشاشة الرئيسية.</p>`;
  if (standalone || set.hideInstallHint) return '';
  return `<p class="warn soft"><b>ثبّت المسبحة على الشاشة الرئيسية</b> لتبقى معايرتك محفوظة. ${isIOS ? 'في الآيفون يحفظ Safari والتطبيق المثبّت بياناتهما منفصلة، فعاير سرعتك من داخل التطبيق المثبّت، أو انقلها بالنسخة الاحتياطية من الإعدادات.' : 'من قائمة المتصفح اختر «تثبيت التطبيق».'} <button class="link" id="hideHint">إخفاء</button></p>`;
}

export default function home(root, _p, go) {
  const st = store.get();

  function render() {
    const today = store.todayTotals();
    root.innerHTML = `
      <section class="intro">
        <h1>مسبحة الوقت</h1>
        <p class="lead">المس الذكر فيبدأ العد بعد ثلاث ثوانٍ، بحسب سرعتك أنت.</p>
      </section>
      ${storageWarning(store.settings())}
      <div class="list">
        ${st.adhkar.map((x) => `
          <div class="item">
            <button class="pick" data-id="${esc(x.id)}">
              <span class="t">${esc(x.text)}</span>
              <span class="m">${x.target ? `الهدف ${num(x.target)}` : x.target === 0 ? 'عدد مفتوح' : ''}${x.target != null ? ' · ' : ''}${x.calibrated ? '<b>معايَرة لك</b>' : '<i>افتراضية</i>'}${today[x.id] ? ` · اليوم ${num(today[x.id])}` : ''}</span>
            </button>
            <button class="edit" data-edit="${esc(x.id)}" aria-label="تعديل ${esc(x.text)}">تعديل</button>
          </div>`).join('')}
        <button class="btn ghost add" id="add">+ إضافة ذكر</button>
      </div>`;

    root.querySelectorAll('[data-id]').forEach((b) => b.onclick = () => {
      prepareFromTap(); // يجب أن يكون داخل اللمسة ليعمل الصوت بعد العدّ التنازلي
      go('dhikr', { id: b.dataset.id });
    });
    root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => editDhikr(b.dataset.edit));
    root.querySelector('#add').onclick = () => editDhikr(null);
    root.querySelector('#hideHint')?.addEventListener('click', () => { store.setSetting('hideInstallHint', true); render(); });
  }

  function editDhikr(id) {
    const d = id ? store.dhikr(id) : null;
    dialog(`
      <h3>${d ? 'تعديل الذكر' : 'ذكر جديد'}</h3>
      <label class="field">نص الذكر<input id="tx" type="text" value="${esc(d?.text || '')}" maxlength="200"></label>
      <label class="field">زمن الذكر الواحد بالثواني<input id="pc" type="number" inputmode="decimal" step="0.05" min="${PACE_MIN}" max="${PACE_MAX}" value="${d?.pace ?? 1.5}"></label>
      <p class="hint">الأفضل أن تتركه وتستعمل المعايرة.</p>
      <div class="row">
        <button class="btn primary" id="sv">حفظ</button>
        ${d ? '<button class="btn danger" id="rm">حذف</button>' : ''}
        <button class="btn" data-close>إلغاء</button>
      </div>`, (el, close) => {
      el.querySelector('#sv').onclick = () => {
        const text = el.querySelector('#tx').value.trim();
        const pace = +el.querySelector('#pc').value;
        if (!text || !(pace >= PACE_MIN && pace <= PACE_MAX)) { el.querySelector(text ? '#pc' : '#tx').focus(); return; }
        if (d) store.updateDhikr(id, { text, ...(pace !== d.pace ? { pace, calibrated: false } : {}) });
        else store.addDhikr(text, pace);
        close(); render();
      };
      el.querySelector('#rm')?.addEventListener('click', () => {
        close();
        confirmBox(`حذف «${esc(d.text)}» من القائمة؟`, 'حذف', () => { store.removeDhikr(id); render(); }, true);
      });
    });
  }

  render();
}
