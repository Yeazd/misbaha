// المعايرة: نقرة عند البدء ثم نقرة عند نهاية كل ذكر.
export const REPS = 5;

export const create = (reps = REPS) => ({ reps, taps: [] });

export function tap(c, t) {
  if (c.taps.length <= c.reps) c.taps.push(t);
  return c;
}

export const done = (c) => c.taps.length >= c.reps + 1;

export const intervals = (c) => c.taps.slice(1).map((t, i) => (t - c.taps[i]) / 1000);

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

// النقرات المعتبرة: نستبعد التردد الواضح (أطول من ضعف الوسيط)
function kept(c) {
  const iv = intervals(c);
  const m = median(iv);
  return iv.filter((x) => x <= m * 2);
}

export function average(c) {
  const k = kept(c);
  return k.length ? k.reduce((a, b) => a + b, 0) / k.length : null;
}

export const outliers = (c) => intervals(c).length - kept(c).length;
