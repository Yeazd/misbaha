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

export function resetAll() {
  state = fresh();
  save();
}
