// المنسّق: يربط محرك الجلسة بالتخزين وقدرات الجهاز. الواجهة تتعامل معه فقط.
import * as S from './session.js';
import * as store from './store.js';
import { LockScreen, Shake, KeepAwake, chime, vibrate } from './device.js';

const listeners = new Set();
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = (evt) => listeners.forEach((fn) => fn(evt));

let lock = null;
let shake = null;
const awake = new KeepAwake();

export const current = () => store.get().session;
const persist = () => store.setSession(current());

function dhikrText(s) { return store.dhikr(s.dhikrId)?.text || ''; }

function trackTarget(s) {
  return store.settings().chime && !s.targetHit ? S.msToTarget(s, Date.now()) : null;
}

// تفعيل قدرات الجهاز (يُستدعى من نقرة المستخدم)
export async function attachDevices() {
  const s = current();
  if (!s) return;
  const set = store.settings();
  if (set.lockScreen && LockScreen.supported) {
    lock ||= new LockScreen({ title: dhikrText(s), onPlay: resume, onPause: pause });
    lock.title = dhikrText(s);
    lock.setMeta(statusLine(s));
    if (s.status === 'running') await lock.play(trackTarget(s));
  }
  if (set.shake && !shake) {
    shake = new Shake(() => togglePause());
    const r = await shake.enable();
    if (r !== 'ok') { shake = null; emit({ type: 'shake', result: r }); }
  }
  if (set.keepAwake) awake.acquire();
}

export function detachDevices() {
  lock?.stop();
  lock = null;
  shake?.disable();
  shake = null;
  awake.release();
}

export const lockActive = () => !!lock?.active;
export const shakeActive = () => !!shake?.on;

function statusLine(s) {
  return s.target ? `الهدف ${s.target}` : 'عدد مفتوح';
}

export async function start(dhikrId, target) {
  const d = store.dhikr(dhikrId);
  const s = S.create({ dhikrId, pace: d.pace, target, now: Date.now() });
  store.get().lastDhikr = dhikrId;
  store.get().lastTarget = target;
  store.setSession(s);
  emit({ type: 'start' });
  await attachDevices();
  emit({ type: 'devices' });
}

export function pause() {
  const s = current();
  if (!s || s.status !== 'running') return;
  S.pause(s, Date.now());
  lock?.pause();
  persist();
  emit({ type: 'pause' });
}

export function resume() {
  const s = current();
  if (!s || s.status === 'running') return;
  S.resume(s, Date.now());
  if (lock) lock.play(trackTarget(s));
  persist();
  emit({ type: 'resume' });
}

export function togglePause() {
  const s = current();
  if (!s) return;
  if (s.status === 'running') pause(); else resume();
}

// تصحيح العدد. يعيد { pace, observed, oldPace }
export function correct(actual) {
  const s = current();
  const oldPace = s.pace;
  const r = S.correct(s, Date.now(), actual);
  if (r.observed) {
    store.updateDhikr(s.dhikrId, { pace: Math.round(r.pace * 1000) / 1000, calibrated: true });
  }
  if (lock && s.status === 'running') lock.play(trackTarget(s));
  persist();
  emit({ type: 'correct' });
  return { ...r, oldPace };
}

// تغيير الهدف أثناء العد، ويُحفظ هدفاً لهذا الذكر في المرات القادمة
export function setTarget(target) {
  const s = current();
  if (!s) return;
  S.setTarget(s, Date.now(), target);
  store.updateDhikr(s.dhikrId, { target });
  store.get().lastTarget = target;
  if (lock) { lock.setMeta(statusLine(s)); if (s.status === 'running') lock.play(trackTarget(s)); }
  persist();
  emit({ type: 'retarget' });
}

// معايرة أثناء العد: السرعة الجديدة تُطبَّق على الجلسة كلها وتُحفظ للذكر
export function setPace(pace) {
  const s = current();
  if (!s) return;
  S.setPace(s, pace);
  store.updateDhikr(s.dhikrId, { pace: Math.round(s.pace * 1000) / 1000, calibrated: true });
  const now = Date.now();
  if (s.target) s.targetHit = S.count(s, now) >= s.target && s.targetHit; // إن نزل العدد دون الهدف بعد بلوغه، ننبّه مجدداً حين يبلغه
  if (lock && s.status === 'running') lock.play(trackTarget(s));
  persist();
  emit({ type: 'repace' });
}

// يُستدعى دورياً من الواجهة. يكتشف بلوغ الهدف وينبّه.
export function tick() {
  const s = current();
  if (!s) return null;
  const now = Date.now();
  const c = S.count(s, now);
  if (s.target && !s.targetHit && c >= s.target) {
    s.targetHit = true;
    persist();
    const set = store.settings();
    const visible = document.visibilityState === 'visible';
    // إن كانت النغمة مجدولة داخل مقطع شاشة القفل فقد عزفها، فلا نكررها
    if (set.chime && visible && !lock?.chimeScheduled) chime();
    if (set.vibrate) vibrate();
    emit({ type: 'target' });
  }
  return { count: c, activeMs: S.activeMs(s, now), msToTarget: S.msToTarget(s, now) };
}

// إنهاء الجلسة: يوقفها ويعيد الملخص دون حفظ في السجل
export function finish() {
  const s = current();
  if (!s) return null;
  const now = Date.now();
  S.pause(s, now);
  detachDevices();
  persist();
  emit({ type: 'finish' });
  return summary();
}

export function summary() {
  const s = current();
  if (!s) return null;
  const now = Date.now();
  return {
    dhikrId: s.dhikrId,
    text: dhikrText(s),
    count: Math.floor(S.count(s, now)),
    ms: S.activeMs(s, now),
    target: s.target,
    startedAt: s.startedAt,
  };
}

export function saveAndClose() {
  const sum = summary();
  if (sum && sum.count > 0) store.addHistory({ ...sum, at: Date.now() });
  store.setSession(null);
  emit({ type: 'closed' });
}

export function discard() {
  detachDevices();
  store.setSession(null);
  emit({ type: 'closed' });
}
