// التخزين المحلي: كل بيانات المستخدم في مفتاح واحد بإصدار، مع ترحيل بسيط عند تغيّر الشكل.
import { DEFAULT_ADHKAR } from './adhkar.js';

const KEY = 'misbaha:v1';
const HISTORY_CAP = 1000;

export const DEFAULT_SETTINGS = {
  lockScreen: true, // أزرار شاشة القفل عبر مشغّل صوت صامت
  chime: true,      // نغمة عند بلوغ الهدف
  vibrate: true,    // اهتزاز عند بلوغ الهدف (أندرويد)
  shake: false,     // هز الجوال للإيقاف المؤقت
  keepAwake: false, // إبقاء الشاشة مضاءة أثناء الجلسة
  holdSeconds: 5,   // مدة الضغط المطوّل التي تحوّل الإيقاف القصير إلى إيقاف كامل
  digits: 'latn',   // latn = 123 ، arab = ١٢٣
};

function fresh() {
  return {
    v: 1,
    adhkar: DEFAULT_ADHKAR.map((d) => ({ ...d, calibrated: false })),
    settings: { ...DEFAULT_SETTINGS },
    history: [],
    session: null,
    lastDhikr: DEFAULT_ADHKAR[0].id,
    lastTarget: 100,
  };
}

function migrate(s) {
  const f = fresh();
  const out = { ...f, ...s };
  out.settings = { ...f.settings, ...(s.settings || {}) };
  if (!Array.isArray(out.adhkar) || !out.adhkar.length) out.adhkar = f.adhkar;
  if (!Array.isArray(out.history)) out.history = [];
  return out;
}

let state = fresh();

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? migrate(JSON.parse(raw)) : fresh();
  } catch {
    state = fresh();
  }
  return state;
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* التخزين غير متاح */ }
}

export const get = () => state;
export const settings = () => state.settings;

export function setSetting(key, value) {
  state.settings[key] = value;
  save();
}

export const dhikr = (id) => state.adhkar.find((d) => d.id === id) || null;

export function updateDhikr(id, patch) {
  const d = dhikr(id);
  if (d) Object.assign(d, patch);
  save();
  return d;
}

export function addDhikr(text, pace) {
  const d = { id: 'c' + Date.now().toString(36), text, pace, calibrated: false, custom: true };
  state.adhkar.push(d);
  save();
  return d;
}

export function removeDhikr(id) {
  state.adhkar = state.adhkar.filter((d) => d.id !== id);
  if (state.lastDhikr === id) state.lastDhikr = state.adhkar[0]?.id;
  save();
}

export function setSession(s) {
  state.session = s;
  save();
}

export function addHistory(entry) {
  state.history.unshift(entry);
  if (state.history.length > HISTORY_CAP) state.history.length = HISTORY_CAP;
  save();
}

const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

// مجموع اليوم لكل ذكر: { dhikrId: count }
export function todayTotals() {
  const today = dayKey(Date.now());
  const out = {};
  for (const h of state.history) {
    if (dayKey(h.at) !== today) break; // السجل مرتب من الأحدث
    out[h.dhikrId] = (out[h.dhikrId] || 0) + h.count;
  }
  return out;
}

// نطلب من المتصفح ألا يحذف بياناتنا تلقائياً عند امتلاء الذاكرة أو طول الغياب.
// يعيد true إن كانت البيانات محمية.
export async function requestPersist() {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch { return false; }
}

// نسخة احتياطية نصية: الأذكار والمعايرات والإعدادات والسجل
export function exportData() {
  const { adhkar, settings: st, history } = state;
  return JSON.stringify({ app: 'misbaha', v: 1, at: Date.now(), adhkar, settings: st, history });
}

// يعيد عدد الأذكار المستعادة، أو يرمي خطأ إن لم يكن النص نسخة صالحة
export function importData(text) {
  const d = JSON.parse(text);
  if (d?.app !== 'misbaha' || !Array.isArray(d.adhkar)) throw new Error('bad backup');
  const adhkar = d.adhkar.filter((x) => x && typeof x.id === 'string' && typeof x.text === 'string' && +x.pace > 0);
  if (!adhkar.length) throw new Error('empty backup');
  state = migrate({ ...state, adhkar, settings: d.settings || state.settings, history: Array.isArray(d.history) ? d.history : state.history, session: null });
  save();
  return adhkar.length;
}

export function resetAll() {
  state = fresh();
  save();
}
