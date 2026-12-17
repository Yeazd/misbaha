// الشاشة الرئيسية: اختيار الذكر والعدد ثم البدء.
import * as store from '../store.js';
import * as ctl from '../controller.js';
import { TARGETS, PACE_MIN, PACE_MAX } from '../adhkar.js';
import { num, sec, perMinute, esc } from '../format.js';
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
  let sel = store.dhikr(st.lastDhikr) ? st.lastDhikr : st.adhkar[0]?.id;
  let target = st.lastTarget ?? 100;

  function render() {
    const today = store.todayTotals();
    const d = store.dhikr(sel);
    const isPreset = TARGETS.includes(target);
    root.innerHTML = `
      <section class="intro">
        <h1>مسبحة الوقت</h1>
        <p class="lead">اذكر وأنت منشغل بعملك، والتطبيق يقدّر العدد من سرعتك أنت.</p>
      </section>
      ${storageWarning(store.settings())}
      <h2>الذكر</h2>
      <div class="list" role="radiogroup" aria-label="الذكر">
        ${st.adhkar.map((x) => `
          <div class="item ${x.id === sel ? 'sel' : ''}">
            <button class="pick" role="radio" aria-checked="${x.id === sel}" data-id="${esc(x.id)}">
              <span class="t">${esc(x.text)}</span>
              <span class="m">${sec(x.pace)} ث · ${num(perMinute(x.pace))} في الدقيقة${x.calibrated ? ' · <b>معايَرة لك</b>' : ' · <i>افتراضية</i>'}${today[x.id] ? ` · اليوم ${num(today[x.id])}` : ''}</span>
            </button>
            <button class="edit" data-edit="${esc(x.id)}" aria-label="تعديل ${esc(x.text)}">تعديل</button>
          </div>`).join('')}
        <button class="btn ghost add" id="add">+ إضافة ذكر</button>
      </div>
      <h2>العدد</h2>
      <div class="chips" role="radiogroup" aria-label="العدد">
        ${TARGETS.map((t) => `<button class="chip" role="radio" aria-checked="${t === target}" data-t="${t}">${t ? num(t) : 'مفتوح'}</button>`).join('')}
        <label class="chip custom ${!isPreset ? 'on' : ''}">آخر
          <input id="ct" type="number" inputmode="numeric" min="1" max="100000" value="${!isPreset ? target : ''}" aria-label="عدد آخر"></label>
      </div>
      ${d && !d.calibrated ? `<p class="note">سرعة «${esc(d.text)}» افتراضية. المعايرة تستغرق نصف دقيقة وتجعل التقدير أدق بكثير.</p>` : ''}
      <div class="actions">
        <button class="btn primary big" id="start">ابدأ الذكر</button>
        <button class="btn" id="cal">${d?.calibrated ? 'أعد معايرة سرعتي' : 'عاير سرعتي لهذا الذكر'}</button>
      </div>`;

    root.querySelectorAll('[data-id]').forEach((b) => b.onclick = () => { sel = b.dataset.id; render(); });
    root.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { target = +b.dataset.t; render(); });
    root.querySelector('#ct').oninput = (e) => {
      const v = Math.floor(+e.target.value);
      if (v > 0) { target = v; root.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-checked', 'false')); e.target.parentElement.classList.add('on'); }
    };
    root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => editDhikr(b.dataset.edit));
    root.querySelector('#add').onclick = () => editDhikr(null);
    root.querySelector('#hideHint')?.addEventListener('click', () => { store.setSetting('hideInstallHint', true); render(); });
    root.querySelector('#cal').onclick = () => go('calibrate', { id: sel });
    root.querySelector('#start').onclick = async () => {
      if (!sel) return;
      const p = ctl.start(sel, target); // يجب أن يبدأ الصوت داخل النقرة نفسها
      go('session');
      await p;
    };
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
        else sel = store.addDhikr(text, pace).id;
        close(); render();
      };
      el.querySelector('#rm')?.addEventListener('click', () => {
        close();
        confirmBox(`حذف «${esc(d.text)}» من القائمة؟`, 'حذف', () => { store.removeDhikr(id); if (sel === id) sel = store.get().adhkar[0]?.id; render(); }, true);
      });
    });
  }

  render();
}
