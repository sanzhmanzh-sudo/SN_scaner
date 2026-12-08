// Собирается автоматически: список файлов и версия подставляются при сборке.
const VERSION = '76fbb1d34cd9';
const FILES = ["./","config.js","decode.worker-BeRjkjVg.js","icon-180.png","icon-192.png","icon-512.png","icon-mask.png","index-C8YxjQUj.css","index-CunsS38Y.js","jetbrains-mono-latin-700-normal-BYuf6tUa.woff2","jetbrains-mono-latin-700-normal-D3wTyLJW.woff","manifest.webmanifest","zxing_reader-DphUacma.wasm"];
const CACHE = 'sn-scanner-' + VERSION;
const ROOT = new URL('./', self.location).href;
const abs = (p) => new URL(p, ROOT).href;

self.addEventListener('install', (e) => {
  // Либо скачано всё, либо новая версия не ставится и работает прежняя
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(abs(f), { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Предыдущую версию храним: её страница могла открыться за мгновение до обновления
    const old = (await caches.keys()).filter((k) => k.startsWith('sn-scanner-') && k !== CACHE);
    for (const k of old.slice(0, -1)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'activate') self.skipWaiting();
  if (e.data === 'check') {
    e.waitUntil((async () => {
      const c = await caches.open(CACHE);
      const all = await Promise.all(FILES.map((f) => c.match(abs(f))));
      e.ports[0].postMessage(all.every(Boolean));
    })());
  }
});

self.addEventListener('fetch', (e) => {
  const { request: r } = e;
  if (r.method !== 'GET' || !r.url.startsWith(ROOT)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const key = r.mode === 'navigate' ? ROOT : r.url.split(/[?#]/)[0];
    const hit = await c.match(key);
    if (key === abs('config.js')) {
      // Мгновенно из кеша, а новую версию берём к следующему запуску
      const fresh = fetch(new Request(key, { cache: 'no-store' })).then(async (x) => { if (x.ok) await c.put(key, x.clone()); return x; });
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      return fresh;
    }
    return hit || (await caches.match(key)) || fetch(r);
  })());
});
