// معلومات عن البيئة التي يعمل فيها التطبيق، لتنبيه المستخدم حين تكون بياناته عرضة للضياع.
const ua = navigator.userAgent;

export const isIOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// متصفح داخل تطبيق آخر (فيسبوك، إنستغرام، سناب، تيك توك...): بياناته غالباً لا تدوم
export const inAppBrowser = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly|Twitter|MicroMessenger|GSA\/|; wv\)/.test(ua);
