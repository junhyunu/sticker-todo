// 화면과 글꼴을 기기에 저장해 두고 바로 보여준다. 인터넷이 되면 뒤에서 새 버전을 받아
// 다음에 열 때 반영한다. 할 일 데이터는 localStorage에 있어 여기서 다루지 않는다.
const CACHE = 'todaydo-v1';
const SHELL = ['/', '/install.js', '/manifest.webmanifest', '/icons/icon-192.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Bowlby+One&display=swap';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net']; // jsDelivr: Pretendard

// 첫 방문에는 글꼴이 이 파일보다 먼저 받아지므로 따로 저장한다. 실패해도 설치는 계속한다.
async function cacheFonts(cache) {
  try {
    const res = await fetch(FONT_CSS, { mode: 'cors' });
    if (!res.ok) return;
    const css = await res.clone().text();
    await cache.put(FONT_CSS, res);
    const urls = [...css.matchAll(/\/\* latin \*\/[^}]*?url\((https:[^)]+)\)/g)].map((m) => m[1]);
    await cache.addAll([...new Set(urls)]);
  } catch (e) {}
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    await cacheFonts(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('todaydo-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin && !FONT_HOSTS.includes(url.hostname)) return;

  // 공유 링크에 ?utm= 같은 값이 붙어도 같은 화면으로 본다
  const key = req.mode === 'navigate' ? url.origin + url.pathname : req;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key);
    const fresh = fetch(req).then(async (res) => {
      if ((res.ok && !res.redirected) || res.type === 'opaque') await cache.put(key, res.clone());
      return res;
    });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return saved;
  })());
});
