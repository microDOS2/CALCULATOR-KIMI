const CACHE = "channel-calculator-v3";
const APP_SHELL = ["./manifest.webmanifest", "./icon.svg"];

self.addEventListener("install", (event) => {
  // Never precache HTML: navigations must always prefer the newest deployment.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
      self.clients.claim(),
    ])
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "WARM_APP_SHELL") return;

  const assets = Array.isArray(event.data.assets)
    ? [...new Set(event.data.assets.filter((url) => {
        if (typeof url !== "string") return false;
        try {
          return new URL(url, self.location.href).origin === self.location.origin;
        } catch {
          return false;
        }
      }))]
    : [];

  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    // Runtime warm-up only: HTML is deliberately not install-precached.
    const html = await fetch("./index.html", { cache: "no-store" });
    if (html.ok) await cache.put("./index.html", html);

    await Promise.all(assets.map(async (url) => {
      const response = await fetch(url, { cache: "no-cache" });
      if (response.ok) await cache.put(url, response);
    }));
  }));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put("./index.html", copy)));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match("./index.html");
          return cached || new Response("This app is offline and has not been cached yet. Reconnect and reload.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request, { ignoreVary: true }).then((cached) => {
      // Hashed build assets are immutable, so a cached asset is safe to use.
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
        }
        return response;
      });
    })
  );
});
