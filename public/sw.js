const JOUR = /\/mariage\/[0-9a-f-]{36}\/(jour-j|jour|carte)\/?$/;
const STATIC = /\/_next\/static\//;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  const page = JOUR.test(url.pathname);
  const asset = STATIC.test(url.pathname);
  if (!page && !asset) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open("vow-jour-v1");
      if (asset) {
        const hit = await cache.match(event.request);
        if (hit) return hit;
      }
      try {
        const response = await fetch(event.request);
        if (response.ok) await cache.put(event.request, response.clone());
        return response;
      } catch {
        const cached = (await cache.match(event.request)) || (await cache.match(url.pathname));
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
