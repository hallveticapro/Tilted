const CACHE_PREFIX = `tilted-shell:${self.registration.scope}:`;
const CACHE_NAME = CACHE_PREFIX + "__CACHE_VERSION__";
const SHELL_ASSETS = ["__SHELL_ASSETS__"];
const shellUrls = new Set(SHELL_ASSETS.map((path) => new URL(path, self.registration.scope).href));
const indexUrl = new URL("index.html", self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(Array.from(shellUrls, (url) => new Request(url, {
        cache: /-[\w-]{8}\.(js|css|webp|woff2)$/.test(url) ? "default" : "no-cache",
      }))),
    ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  url.search = "";
  url.hash = "";
  const isEntry = request.mode === "navigate" &&
    (url.href === self.registration.scope || url.href === indexUrl);
  if (!isEntry && !shellUrls.has(request.url)) return;

  const key = isEntry ? indexUrl : request.url;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(key);
    return cached ?? fetch(request);
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    event.waitUntil(self.skipWaiting());
  }
});
