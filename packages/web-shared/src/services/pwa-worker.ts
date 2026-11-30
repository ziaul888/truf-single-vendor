// The offline document is bundled with the worker, so it needs no cached pages or assets.
// It is styled in the portal's Pitch colours so an offline open still feels like the app.
const offlinePage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="light dark">
  <title>You’re offline</title>
  <style>
    body {
      box-sizing: border-box;
      min-height: 95dvh;
      margin: 0;
      display: grid;
      place-items: center;
      padding: max(1.5rem, env(safe-area-inset-top)) max(1.5rem, env(safe-area-inset-right))
        max(1.5rem, env(safe-area-inset-bottom)) max(1.5rem, env(safe-area-inset-left));
      font: 1rem/1.5 system-ui, sans-serif;
      color: #f4f7f4;
      background: #0b2612;
    }
    main { width: min(100%, 24rem); }
    h1 { margin: 0; font-size: 1.75rem; }
    p { margin: 0.5rem 0 1.25rem; opacity: 0.85; }
    a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 1rem;
      border-radius: 0.75rem;
      color: #0b2612;
      background: #e5bb2e;
      font-weight: 700;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <main>
    <h1>You’re offline</h1>
    <p>Reconnect to the internet and try again. Pages you’ve already opened will load from the app while you’re offline.</p>
    <a href="">Try again</a>
  </main>
</body>
</html>`;

const worker = `
const offlinePage = ${JSON.stringify(offlinePage)};

// Versioned caches so a new deploy drops the old shell instead of serving it.
const STATIC_CACHE = "turfops-static-v1";
const PAGES_CACHE = "turfops-pages-v1";
const MAX_CACHED_PAGES = 10;
// The venue icon is the only asset the shell needs before any page loads; a missing
// icon must never break install, so each URL is cached best-effort.
const SHELL_ASSETS = ["/app-icon?size=192", "/app-icon?size=512"];

async function trimPagesCache() {
  const cache = await caches.open(PAGES_CACHE);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_CACHED_PAGES))) {
    await cache.delete(key);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    Promise.allSettled(
      SHELL_ASSETS.map((url) =>
        caches.open(STATIC_CACHE).then((cache) => cache.add(url))
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((name) => name !== STATIC_CACHE && name !== PAGES_CACHE).map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("push", (event) => {
  let message;
  try {
    message = event.data?.json();
  } catch {
    return;
  }
  if (!message || typeof message.title !== "string" || typeof message.body !== "string") return;
  event.waitUntil(self.registration.showNotification(message.title, {
    body: message.body,
    tag: typeof message.tag === "string" ? message.tag : undefined,
    data: { path: message.path },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = event.notification.data?.path;
  if (typeof path !== "string" || !path.startsWith("/")) return;
  const url = new URL(path, self.location.origin);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    const existing = clients.find((client) => client.url === url.href);
    return existing ? existing.focus() : self.clients.openWindow(url.href);
  }));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Versioned app assets and images/fonts are immutable or venue-branded: serve the
  // cached copy instantly and refresh it in the background.
  const isStaticAsset = url.pathname.startsWith("/_next/static/")
    || request.destination === "image" || request.destination === "font"
    || request.destination === "style" || request.destination === "script";
  const isNavigation = request.mode === "navigate" || request.destination === "document";
  if (isNavigation) {
    // Navigation: network first so bookings and slots are never stale. A successful
    // page is kept so the installed app still opens its shell offline; on failure
    // the cached page wins, and only then the branded offline page.
    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          event.waitUntil(
            caches.open(PAGES_CACHE).then((cache) => cache.put(request, copy)).then(trimPagesCache)
          );
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: false });
        if (cached) return cached;
        return new Response(offlinePage, {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
        });
      })
    );
    return;
  }
  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy)));
          }
          return response;
        }).catch(() => cached);
        return cached || network;
      })
    );
  }
});
`;

export function GET() {
  return new Response(worker, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
