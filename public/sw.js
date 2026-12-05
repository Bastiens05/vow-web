const CACHE = "vow-jour-v2";
const JOUR = /\/mariage\/[0-9a-f-]{36}\/(jour-j|jour|carte)\/?$|\/apercu\/jour-hors-ligne\/?$/;
const STATIC = /\/_next\/static\//;

function offlinePage(pathname) {
  const wedding = pathname.match(/\/mariage\/([0-9a-f-]{36})\//i);
  const deroule = wedding ? `/mariage/${wedding[1]}/jour` : "/";
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hors ligne · Ringlink</title>
</head>
<body style="margin:0;background:#F4F5F7;color:#121417;font-family:Helvetica,Arial,sans-serif;">
<main style="max-width:24rem;margin:0 auto;padding:3rem 1.25rem;">
<p style="margin:0;font-size:1.75rem;font-weight:400;letter-spacing:-0.02em;line-height:1.2;">Pas encore disponible hors ligne</p>
<p style="margin:1rem 0 0;color:#3E4651;font-size:1rem;line-height:1.5;">Ouvrez cette page une fois avec le réseau pour la garder sur l'appareil.</p>
<a href="${deroule}" style="display:inline-flex;min-height:44px;align-items:center;margin-top:1.5rem;color:#1F4E79;font-size:1rem;">Voir le déroulé</a>
</main>
</body>
</html>`;
}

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
        return new Response(offlinePage(url.pathname), {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8" },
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
