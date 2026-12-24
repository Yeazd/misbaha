// نقطة البداية: تحميل البيانات، التنقل بين الشاشات، وتسجيل عامل الخدمة للعمل دون إنترنت.
import * as store from './store.js';
import * as ctl from './controller.js';
import home from './views/home.js';
import dhikr from './views/dhikr.js';
import calibrate from './views/calibrate.js';
import verify from './views/verify.js';
import session from './views/session.js';
import finish from './views/finish.js';
import settings from './views/settings.js';

const views = { home, dhikr, calibrate, verify, session, finish, settings };
const root = document.getElementById('app');
let cleanup = null;

export function go(name, params = {}) {
  cleanup?.();
  cleanup = null;
  root.innerHTML = '';
  root.dataset.view = name;
  document.querySelectorAll('[data-nav]').forEach((b) => b.toggleAttribute('hidden', name === 'session' || name === b.dataset.nav));
  cleanup = views[name](root, params, go) || null;
  window.scrollTo(0, 0);
}

store.load();
store.requestPersist();
document.documentElement.dataset.digits = store.settings().digits;

document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => go(b.dataset.nav)));

// جلسة سابقة لم تنتهِ (أُغلق التطبيق أثناءها): نعود إليها والعدد ما زال صحيحاً
go(ctl.current() ? 'session' : 'home');

// بعد إعادة الفتح لا يُسمح بتشغيل الصوت إلا بعد لمسة، فنفعّل أزرار شاشة القفل عند أول لمسة
document.addEventListener('pointerdown', () => { if (ctl.current() && !ctl.lockActive()) ctl.attachDevices(); }, { once: true });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* غير متاح هنا (مثلاً داخل إطار) */ });
}
