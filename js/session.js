// محرك الجلسة: دوال نقية بلا واجهة. العدد يُحسب من الطوابع الزمنية،
// فيبقى صحيحاً ولو أُقفلت الشاشة أو أُغلق التطبيق ثم فُتح.
import { PACE_MIN, PACE_MAX } from './adhkar.js';

// pace بالثواني، target = 0 يعني بلا هدف، now = Date.now()
export function create({ dhikrId, pace, target, now }) {
  return {
    dhikrId,
    pace,
    target,
    status: 'running',   // running | paused
    startedAt: now,
    segStart: now,       // بداية المقطع الجاري (عند التشغيل)
    accMs: 0,            // زمن الذكر منذ آخر نقطة أساس (تصحيح أو بداية)
    prevMs: 0,           // زمن الذكر قبل آخر نقطة أساس
    baseCount: 0,        // العدد عند آخر نقطة أساس
    targetHit: false,
  };
}

// زمن الذكر الفعلي (بلا فترات التوقف) منذ آخر نقطة أساس
export function msSinceBase(s, now) {
  return s.accMs + (s.status === 'running' ? Math.max(0, now - s.segStart) : 0);
}

export const activeMs = (s, now) => s.prevMs + msSinceBase(s, now);

// العدد التقديري (كسري)
export const count = (s, now) => s.baseCount + msSinceBase(s, now) / (s.pace * 1000);

export function pause(s, now) {
  if (s.status !== 'running') return s;
  s.accMs += Math.max(0, now - s.segStart);
  s.status = 'paused';
  return s;
}

export function resume(s, now) {
  if (s.status === 'running') return s;
  s.segStart = now;
  s.status = 'running';
  return s;
}

// الزمن المتبقي لبلوغ الهدف بالملّي ثانية (null إن لم يكن هناك هدف أو بُلغ)
export function msToTarget(s, now) {
  if (!s.target) return null;
  const left = (s.target - count(s, now)) * s.pace * 1000;
  return left > 0 ? left : null;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// تصحيح العدد يدوياً. إذا كان الفرق كافياً نستنتج السرعة الفعلية ونمزجها بالسابقة.
// يعيد { pace, observed } حيث observed = السرعة المستنتجة أو null.
export function correct(s, now, actual) {
  const ms = msSinceBase(s, now);
  const delta = actual - s.baseCount;
  let observed = null;
  if (delta >= 10 && ms >= 5000) {
    const o = ms / 1000 / delta;
    // نرفض القيم البعيدة جداً (غالباً خطأ في الإدخال)
    if (o >= s.pace / 3 && o <= s.pace * 3) observed = o;
  }
  if (observed) {
    const w = delta / (delta + 60); // كلما طالت الفترة زادت الثقة بالقياس الجديد
    s.pace = clamp(s.pace * (1 - w) + observed * w, PACE_MIN, PACE_MAX);
  }
  s.prevMs += ms;
  s.accMs = 0;
  s.segStart = now;
  s.baseCount = actual;
  s.targetHit = !!s.target && actual >= s.target;
  return { pace: s.pace, observed };
}

// تغيير الهدف أثناء الجلسة. العدد لا يتأثر. إن كان الهدف الجديد دون العدد الحالي يُعدّ مبلوغاً بلا تنبيه.
export function setTarget(s, now, target) {
  s.target = target;
  s.targetHit = !!target && count(s, now) >= target;
  return s;
}

// تغيير السرعة أثناء الجلسة: يُعاد حساب كل ما مضى منذ آخر نقطة أساس بالسرعة الجديدة.
export function setPace(s, pace) {
  s.pace = clamp(pace, PACE_MIN, PACE_MAX);
  return s;
}
