// Offline support. Same-origin files: serve from cache, refresh in the background.
// Fonts and the Python runtime (Pyodide on jsDelivr): cache on first use, then serve from cache.
const VERSION = "stackdrill-v2-1";
const SHELL = [
  "./", "./index.html", "./runner-worker.js", "./manifest.webmanifest",
  "./data/base.js", "./data/hard-python-data.js", "./data/hard-ops-cloud-ai-aws.js", "./data/coding.js",
  "./icon-192.png", "./apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const RUNTIME_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    // Stale-while-revalidate: instant from cache, update for next launch.
    e.respondWith(caches.open(VERSION).then(async cache => {
      const cached = await cache.match(req, {ignoreSearch: true});
      const fresh = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
      return cached || (await fresh) || cache.match("./index.html");
    }));
    return;
  }

  if (RUNTIME_HOSTS.includes(url.hostname)) {
    // Cache-first: versioned CDN files never change.
    e.respondWith(caches.open(VERSION + "-runtime").then(async cache => {
      const cached = await cache.match(req);
      if (cached) return cached;
      const res = await fetch(req);
      if (res.ok || res.type === "opaque") cache.put(req, res.clone());
      return res;
    }));
  }
});
