const CACHE = "vow-jour-v2";
const JOUR = /\/mariage\/[0-9a-f-]{36}\/(jour-j|jour|carte)\/?$|\/apercu\/jour-hors-ligne\/?$/;
const STATIC = /\/_next\/static\//;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-jour" || !Array.isArray(event.data.urls)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      for (const url of event.data.urls) {
        if (typeof url !== "string" || !url.startsWith(self.location.origin) && !url.startsWith("/")) continue;
        try {
          const response = await fetch(new Request(url, { credentials: "same-origin" }));
          if (response.ok) await cache.put(url, response);
        } catch {
          // Une ressource manquante n'empêche pas de garder les autres.
        }
      }
      event.source?.postMessage({ type: "cache-jour-done" });
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  const page = JOUR.test(url.pathname);
  const asset = STATIC.test(url.pathname);
  if (!page && !asset) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (asset) {
        const hit = await cache.match(event.request);
        if (hit) return hit;
      }
      try {
        const response = await fetch(event.request);
        if (response.ok) await cache.put(event.request, response.clone());
        return response;
      } catch {
        const cached = (await cache.match(event.request)) || (await cache.match(url.pathname)) || (await cache.match(url.href));
        if (cached) return cached;
        return new Response("Le jour J n'est pas encore enregistré sur cet appareil.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })(),
  );
});

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "Ringlink";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icon.svg",
      data: { url: data.url || "/nouveautes" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/nouveautes";
  event.waitUntil(self.clients.openWindow(url));
});
