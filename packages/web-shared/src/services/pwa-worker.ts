// The offline document is bundled with the worker, so it needs no cached pages or assets.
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
      color: CanvasText;
      background: Canvas;
    }
    main { width: min(100%, 24rem); }
    h1 { margin: 0; font-size: 1.75rem; }
    p { margin: 0.5rem 0 1.25rem; }
    a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 1rem;
      border: 1px solid currentColor;
      border-radius: 0.75rem;
      color: inherit;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <main>
    <h1>You’re offline</h1>
    <p>Reconnect to the internet and try again.</p>
    <a href="">Try again</a>
  </main>
</body>
</html>`;

const worker = `
const offlinePage = ${JSON.stringify(offlinePage)};

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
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
  if (request.method !== "GET" || request.mode !== "navigate" || request.destination !== "document") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Keep online responses and auth redirects intact. Never save app or account data here.
  event.respondWith(fetch(request).catch(() => new Response(offlinePage, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  })));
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
