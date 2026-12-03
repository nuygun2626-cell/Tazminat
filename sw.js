// Çevrimdışı çalışma: uygulama dosyaları ve Python (Pyodide) telefonda saklanır.
const SURUM = "202612031723";
const UYGULAMA = "tazminat-" + SURUM;
const PYODIDE = "tazminat-pyodide-0.26.4";
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
const DOSYALAR = ["./", "index.html", "manifest.webmanifest", "ikon-180.png", "ikon-512.png", "uygulama.zip?v=" + SURUM];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(UYGULAMA).then((c) => c.addAll(DOSYALAR)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ad) => Promise.all(ad.filter((x) => x !== UYGULAMA && x !== PYODIDE).map((x) => caches.delete(x))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const istek = e.request;
  if (istek.method !== "GET") return;
  const url = istek.url;
  if (url.startsWith(PYODIDE_URL)) {                       // Python: bir kez indir, hep sakla
    e.respondWith(caches.open(PYODIDE).then(async (c) => {
      const var_ = await c.match(istek, {ignoreVary: true});
      if (var_) return var_;
      const y = await fetch(istek);
      if (y.ok || y.type === "opaque") c.put(istek, y.clone());
      return y;
    }));
    return;
  }
  if (new URL(url).origin !== self.location.origin) return;
  if (istek.mode === "navigate") {                         // sayfa: önce ağ (güncelleme), yoksa saklanan
    e.respondWith(fetch(istek).then((y) => { caches.open(UYGULAMA).then((c) => c.put("index.html", y.clone())); return y; })
      .catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(istek).then((var_) => var_ || fetch(istek).then((y) => {
    if (y.ok) caches.open(UYGULAMA).then((c) => c.put(istek, y.clone()));
    return y;
  })));
});
