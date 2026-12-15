// أدوات واجهة صغيرة: نافذة حوار داخل الصفحة، وحلقة الخرز، وإشعار عابر.
const $ = (sel, root = document) => root.querySelector(sel);
export { $ };

// نافذة حوار: html = المحتوى، bind(el, close) لربط الأحداث
export function dialog(html, bind) {
  const wrap = document.createElement('div');
  wrap.className = 'scrim';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  document.body.append(wrap);
  const close = () => wrap.remove();
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  bind?.(wrap.firstElementChild, close);
  wrap.querySelector('input, button:not([data-close])')?.focus();
  return close;
}

export function confirmBox(text, okLabel, onOk, danger = false) {
  dialog(`<p class="q">${text}</p>
    <div class="row"><button class="btn ${danger ? 'danger' : 'primary'}" id="ok">${okLabel}</button>
    <button class="btn" data-close>إلغاء</button></div>`,
  (el, close) => { el.querySelector('#ok').onclick = () => { close(); onOk(); }; });
}

let toastTimer;
export function toast(text) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

// حلقة من 33 خرزة؛ lit = عدد الخرزات المضاءة
export const BEADS = 33;
export function beadRing() {
  const r = 128, c = 150;
  let out = '';
  for (let i = 0; i < BEADS; i++) {
    const a = (i / BEADS) * 2 * Math.PI - Math.PI / 2;
    // نسير مع عقارب الساعة من الأعلى
    out += `<circle class="bead" cx="${(c + r * Math.cos(a)).toFixed(1)}" cy="${(c + r * Math.sin(a)).toFixed(1)}" r="10.5"/>`;
  }
  return `<svg class="ring" viewBox="0 0 300 300" aria-hidden="true">
    <circle class="string" cx="${c}" cy="${c}" r="${r}"/>${out}</svg>`;
}

export function lightBeads(svg, lit) {
  const beads = svg.querySelectorAll('.bead');
  beads.forEach((b, i) => b.classList.toggle('on', i < lit));
}
