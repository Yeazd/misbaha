// تنسيق الأرقام والأوقات، وتهريب النص قبل إدراجه في HTML.
import { settings } from './store.js';

const nf = {};
function fmt(digits) {
  return (nf[digits] ||= new Intl.NumberFormat(digits === 'arab' ? 'ar-SA-u-nu-arab' : 'ar-u-nu-latn', { maximumFractionDigits: 2 }));
}

export const num = (n) => fmt(settings().digits).format(n);

export function clock(ms) {
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const p = (x) => String(x).padStart(2, '0');
  const str = h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
  return settings().digits === 'arab' ? str.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : str;
}

export function duration(ms) {
  const min = Math.round(ms / 60000);
  if (min < 1) return 'أقل من دقيقة';
  if (min === 1) return 'دقيقة';
  if (min === 2) return 'دقيقتان';
  if (min <= 10) return `${num(min)} دقائق`;
  if (min < 60) return `${num(min)} دقيقة`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${num(h)} س و${num(m)} د` : `${num(h)} ساعة`;
}

export const perMinute = (pace) => Math.round(60 / pace);
export const sec = (pace) => num(Math.round(pace * 100) / 100);

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
