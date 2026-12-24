// قدرات الجهاز: أزرار شاشة القفل، الهز، إبقاء الشاشة مضاءة، والتنبيه.
// كل قدرة تُكتشف قبل استخدامها، وتفشل بهدوء إن لم تتوفر.
// عند التغليف بـ Capacitor لاحقاً يُستبدل هذا الملف بإضافات أصلية دون المساس بالباقي.

const SR = 8000;                    // معدل العينات للمقاطع المولّدة
const chimePlayer = new Audio();     // مشغّل نغمة الهدف حين تكون الشاشة مفتوحة
const MAX_SCHEDULED_MS = 30 * 60e3; // أقصى مدة نجهّز فيها نغمة الهدف داخل المقطع

// ---------- توليد الصوت (WAV 8-bit) ----------
function wav(samples) {
  const buf = new ArrayBuffer(44 + samples.length);
  const v = new DataView(buf);
  const str = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, 'data'); v.setUint32(40, samples.length, true);
  new Uint8Array(buf, 44).set(samples);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

const silence = (sec) => new Uint8Array(Math.round(sec * SR)).fill(128);

function writeChime(samples, at) {
  const notes = [[660, 0], [880, 0.28], [1320, 0.56]];
  for (const [f, off] of notes) {
    const start = Math.round((at + off) * SR);
    const len = Math.round(0.5 * SR);
    for (let i = 0; i < len && start + i < samples.length; i++) {
      const env = Math.exp(-i / (SR * 0.15));
      samples[start + i] = 128 + Math.round(70 * env * Math.sin((2 * Math.PI * f * i) / SR));
    }
  }
}

const chimeUrl = (() => { let u; return () => { if (!u) { const s = silence(1.4); writeChime(s, 0.05); u = wav(s); } return u; }; })();
const silentLoopUrl = (() => { let u; return () => (u ||= wav(silence(5))); })();

// مقطع: صمت حتى موعد الهدف ثم نغمة. يعمل حتى والشاشة مقفلة لأنه صوت يُشغَّل فعلاً.
function scheduledTrack(msToTarget) {
  const pre = msToTarget / 1000;
  const s = silence(pre + 2);
  writeChime(s, pre);
  return wav(s);
}

// ---------- فتح الصوت من لمسة ----------
// الآيفون لا يسمح بتشغيل الصوت إلا من لمسة مباشرة. العد يبدأ بعد عدّ تنازلي (بلا لمسة)،
// فنشغّل عنصر الصوت المشترك صامتاً لحظة اللمس ليُسمح له بالتشغيل لاحقاً.
const sharedAudio = new Audio();
sharedAudio.setAttribute('playsinline', '');

export function unlockAudio() {
  try {
    sharedAudio.src = silentLoopUrl();
    sharedAudio.loop = true;
    const p = sharedAudio.play();
    p?.then(() => { if (!sharedAudio.dataset.busy) sharedAudio.pause(); }).catch(() => {});
    chimePlayer.src = chimeUrl();
    chimePlayer.muted = true;
    chimePlayer.play().then(() => { chimePlayer.pause(); chimePlayer.muted = false; chimePlayer.currentTime = 0; }).catch(() => { chimePlayer.muted = false; });
  } catch { /* تجاهل */ }
}

// ---------- أزرار شاشة القفل (Media Session) ----------
export class LockScreen {
  constructor({ onPlay, onPause, title }) {
    this.audio = sharedAudio;
    this.audio.dataset.busy = '1';
    this.onPlay = onPlay;
    this.onPause = onPause;
    this.title = title;
    this.trackUrl = null;
    this.chimeScheduled = false;
    this.active = false;
    // عنصر الصوت مشترك بين الجلسات، فنضع مستمع النهاية مرة واحدة ونوجهه للجلسة الحالية
    sharedAudio.owner = this;
    if (!sharedAudio.hasEndedListener) {
      sharedAudio.hasEndedListener = true;
      sharedAudio.addEventListener('ended', () => {
        // بعد نغمة الهدف نكمل بصمت متكرر لتبقى الأزرار ظاهرة
        const o = sharedAudio.owner;
        if (!o?.active) return;
        o.chimeScheduled = false;
        o.play(null);
      });
    }
    if ('mediaSession' in navigator) {
      const ms = navigator.mediaSession;
      try {
        ms.setActionHandler('play', () => this.onPlay());
        ms.setActionHandler('pause', () => this.onPause());
        ms.setActionHandler('stop', () => this.onPause());
      } catch { /* غير مدعوم */ }
    }
  }

  static get supported() { return 'mediaSession' in navigator; }

  setMeta(artist) {
    if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: this.title, artist, album: 'مسبحة الوقت',
        artwork: [{ src: new URL('icons/icon-512.png', location.href).href, sizes: '512x512', type: 'image/png' }],
      });
    } catch { /* تجاهل */ }
  }

  // msToTarget: null = بلا نغمة مجدولة
  async play(msToTarget) {
    this.active = true;
    if (this.trackUrl) { URL.revokeObjectURL(this.trackUrl); this.trackUrl = null; }
    const schedule = msToTarget != null && msToTarget < MAX_SCHEDULED_MS;
    if (schedule) {
      this.trackUrl = scheduledTrack(msToTarget);
      this.audio.src = this.trackUrl;
      this.audio.loop = false;
    } else {
      this.audio.src = silentLoopUrl();
      this.audio.loop = true;
    }
    this.chimeScheduled = schedule;
    try {
      await this.audio.play();
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      return true;
    } catch {
      this.chimeScheduled = false;
      return false;
    }
  }

  pause() {
    this.audio.pause();
    this.chimeScheduled = false;
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  }

  stop() {
    this.active = false;
    delete this.audio.dataset.busy;
    this.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    if (this.trackUrl) { URL.revokeObjectURL(this.trackUrl); this.trackUrl = null; }
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'none';
      navigator.mediaSession.metadata = null;
    }
  }

  get playing() { return !this.audio.paused; }
}

// ---------- الهز ----------
// يطلب إذن الحركة في الآيفون، ويجب أن يُستدعى من لمسة
export function askMotionPermission() {
  try { DeviceMotionEvent?.requestPermission?.().catch(() => {}); } catch { /* غير مدعوم */ }
}

export class Shake {
  constructor(onShake) {
    this.onShake = onShake;
    this.hits = [];
    this.last = 0;
    this.handler = (e) => this.handle(e);
    this.on = false;
  }

  static get supported() { return typeof DeviceMotionEvent !== 'undefined'; }

  // يجب أن تُستدعى من نقرة (الآيفون يطلب إذناً)
  async enable() {
    if (!Shake.supported) return 'unsupported';
    try {
      if (typeof DeviceMotionEvent.requestPermission === 'function') {
        const r = await DeviceMotionEvent.requestPermission();
        if (r !== 'granted') return 'denied';
      }
    } catch { /* بلا لمسة قد يرفض الطلب مع أن الإذن ممنوح سابقاً، فنستمع على أي حال */ }
    if (!this.on) window.addEventListener('devicemotion', this.handler);
    this.on = true;
    return 'ok';
  }

  disable() {
    window.removeEventListener('devicemotion', this.handler);
    this.on = false;
  }

  handle(e) {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    const mag = Math.hypot(a.x, a.y, a.z);
    if (mag < 24) return;
    const now = performance.now();
    this.hits = this.hits.filter((t) => now - t < 800);
    this.hits.push(now);
    if (this.hits.length >= 3 && now - this.last > 1500) {
      this.last = now;
      this.hits = [];
      this.onShake();
    }
  }
}

// ---------- إبقاء الشاشة مضاءة ----------
export class KeepAwake {
  constructor() {
    this.lock = null;
    this.want = false;
    document.addEventListener('visibilitychange', () => {
      if (this.want && document.visibilityState === 'visible') this.acquire();
    });
  }

  static get supported() { return 'wakeLock' in navigator; }

  async acquire() {
    this.want = true;
    if (!KeepAwake.supported || this.lock) return;
    try {
      this.lock = await navigator.wakeLock.request('screen');
      this.lock.addEventListener('release', () => { this.lock = null; });
    } catch { this.lock = null; }
  }

  release() {
    this.want = false;
    this.lock?.release().catch(() => {});
    this.lock = null;
  }
}

// ---------- التنبيه ----------

export function chime() {
  chimePlayer.src = chimeUrl();
  chimePlayer.play().catch(() => {});
}

export function vibrate(pattern = [250, 120, 250]) {
  try { navigator.vibrate?.(pattern); } catch { /* غير مدعوم */ }
}

export const tapFeedback = () => vibrate(15);
