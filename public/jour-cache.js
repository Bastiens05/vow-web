if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data?.type === "cache-jour-done") document.documentElement.dataset.jourCached = "1";
  });
  navigator.serviceWorker.register("/sw.js").then(async () => {
    const ready = await navigator.serviceWorker.ready;
    const urls = new Set([location.href]);
    for (const link of document.querySelectorAll('link[rel="stylesheet"], link[rel="preload"]')) {
      if (link.href) urls.add(link.href);
    }
    for (const entry of performance.getEntriesByType("resource")) {
      try {
        const url = new URL(entry.name);
        if (url.origin !== location.origin) continue;
        if (url.pathname.startsWith("/_next/static/")) urls.add(url.href);
      } catch {
        // Ignore les entrées sans URL.
      }
    }
    ready.active?.postMessage({ type: "cache-jour", urls: [...urls] });
  });
}
