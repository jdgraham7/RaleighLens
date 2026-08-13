// ── Site Service Worker ──────────────────────────────────────────
// Caches the app shell (all 4 pages + manifest + icons) so the site
// installs, launches fast, and works offline for the static shell.
// Bump CACHE_NAME whenever you deploy a change to force clients to
// fetch the new version.

const CACHE_NAME = "site-shell-v4";

const APP_SHELL = [
  "./index.html",
  "./forum.html",
  "./dashboard.html",
  "./story.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

// Install: pre-cache the app shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

// Activate: clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch: cache-first for same-origin app-shell files, network-only for
// everything else (ArcGIS JS API/CDN, basemap tiles, the Dashboard and
// StoryMap iframes, Firebase) since those are large, dynamic, or need
// live auth/data.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const isSameOrigin = url.origin === self.location.origin;

  if (!isSameOrigin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        const responseClone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
        return response;
      }).catch(() => cached);
    })
  );
});
