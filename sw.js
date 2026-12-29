// Keeps the whole app on the device so that it opens without internet. vite.config.ts fills in FILES when building.
// It only ever stores the app's own files: never notes, nor anything from another site.
const FILES = {
 "assets/core-CnP0-wGC.js": "0f08936921a59def549b85232bdb1586612f8b251239b7c84e5d622ec2ea22f5",
 "assets/dist-js-D7H4JMsg.js": "824edfec36e86ed2808505b08af92155de6b9242cd737bf191d2142bdb374b39",
 "assets/dist-js-Q1MTmtmV.js": "e867e2b0e58f401573b0cedaa95a3a3b811bfecd6f77f1489c327ac82d3e4c11",
 "assets/event-D7e9eHH2.js": "bfdc1243a986210aa5c4bbbaece977f0d4e9a0b3f8ff0bb373074e4d52e53166",
 "assets/index-CQ7bkyoY.js": "46dfcf1b66deeb46184b123d7acbc334211db80adc2cd68adacf22e3ddc02209",
 "assets/index-CYSm0V3V.css": "78db25622dc503566bcdf324f77c2f1872133cdeda3514bcd2462363247b0f06",
 "assets/index.esm-Cp4SdiAu.js": "4ab5f5ef540ebe59a89b66886470425a3526eba1c996ea0fb9a9772a6295f801",
 "assets/math-DdLzXmxH.woff2": "f61587198a950a4d5025074dbf0405332aa37a2071502e5352b6d9d77f89de29",
 "assets/pdf.worker.min-CIqJB0yW.mjs": "1e64c8240e54735ec5913b37acd5134747799cb8c6bb3777c70adbc01232d2aa",
 "assets/window-D3sYDxsc.js": "713b7da3f49f810971d208b33a6b68e9b9ccbde785d78f3ca205273edef43da8",
 "icons/192.png": "c17929e1bb6d78bad36e49ca12b2f96d6521db235fff06d38d3662b50198353f",
 "icons/512.png": "d30283a068f478d1e5e84e1edfee56b7bf523081d91f7cddf7a2a16451dc0328",
 "icons/maskable.png": "ca550cdb4ba86dba1360386fd734b27c7018c6bf91255c61b6ceabc9f54d65c4",
 "index.html": "93a1b5109e8377a883c2ea31f2171c79e20055c77da27535a8fa0c604b7bb3da",
 "licencias.md": "9ee1363b530cd507be648be5e8fa1d74dbdbdc2e9fec1d23c0ade4dcb40cd053",
 "manifest.webmanifest": "4b671f8be16e866c112034964682408ffa1ee26c2ae6d4c3ab404979731874c2",
 "ocr/LICENSE.txt": "95d03756355c512b82e0a72fa705505a72e323646fe41e852a656fff29acb1ec",
 "ocr/chars.txt": "2ade00d1129c30d2a933cb2e0cc19580c62dd90abe088da2f0ace46a99bb1068",
 "ocr/engine.wasm": "4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d",
 "ocr/math.bin": "382236ae8233d6e4196ec3f1809fa077c5facc2220614883ca17c30a4cc23e93",
 "ocr/rec.onnx": "7bc4e18bf482f851666d958235d53ad1a4fa645f491bca4ddebd1bc547116005"
}; // path -> SHA-256
const CACHE = 'apuntes-app';
const at = (path) => new URL(path, self.registration.scope).href;
const slot = (path) => `${at(path)}?sha=${FILES[path]}`;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

// A version is only accepted whole: each file is checked, and what has not changed is not downloaded again.
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  for (const path of Object.keys(FILES)) {
    if (await cache.match(slot(path))) continue;
    const r = await fetch(at(path), { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    const body = await r.arrayBuffer();
    if (hex(await crypto.subtle.digest('SHA-256', body)) !== FILES[path]) throw new Error(`${path}: from another version`);
    await cache.put(slot(path), new Response(body, { headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream' } }));
  }
})()));

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('message', (e) => {
  if (e.data === 'use-now') void self.skipWaiting();
  // files of older versions go once no other window can still need them
  if (e.data === 'tidy') e.waitUntil((async () => {
    if (self.registration.installing || self.registration.waiting || (await self.clients.matchAll({ includeUncontrolled: true })).length > 1) return;
    const cache = await caches.open(CACHE), keep = new Set(Object.keys(FILES).map(slot));
    for (const k of await cache.keys()) if (!keep.has(k.url)) await cache.delete(k);
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), scope = self.registration.scope;
  if (e.request.method !== 'GET' || !url.href.startsWith(scope)) return;
  const path = e.request.mode === 'navigate' ? 'index.html' : url.href.slice(scope.length).split(/[?#]/)[0];
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (FILES[path] && (await cache.match(slot(path)))) || (await cache.match(at(path), { ignoreSearch: true })) || fetch(e.request);
  })());
});
