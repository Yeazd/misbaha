// عامل الخدمة: يحفظ التطبيق كاملاً على الجهاز ليعمل دون إنترنت.
// عند أي تعديل في الملفات ارفع رقم الإصدار ليتحدث التطبيق عند المستخدمين.
const VERSION = 'misbaha-v3';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/env.js', 'js/adhkar.js', 'js/store.js', 'js/session.js', 'js/calibration.js',
  'js/device.js', 'js/controller.js', 'js/format.js', 'js/ui.js',
  'js/views/home.js', 'js/views/dhikr.js', 'js/views/calibrate.js', 'js/views/verify.js', 'js/views/session.js',
  'js/views/correct.js', 'js/views/finish.js', 'js/views/settings.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// ملفات التطبيق: من الذاكرة أولاً ثم تحديثها في الخلفية. الخطوط: تُحفظ عند أول تحميل.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const net = fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
    }),
  );
});
