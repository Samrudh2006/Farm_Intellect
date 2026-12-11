// Cache names carry the build id the page registered this worker with, so a new
// deploy always gets a new cache set and the activate handler can delete the old
// ones. Without that, a worker survives a deploy and keeps its stale shell.
const BUILD_ID = new URL(self.location.href).searchParams.get("v") || "dev";
const STATIC_CACHE = `farm-intellect-static-${BUILD_ID}`;
const RUNTIME_CACHE = `farm-intellect-runtime-${BUILD_ID}`;

// The HTML shell is deliberately not precached: precaching "/" is what pins a
// visitor to the build that was current when they first installed the worker.
// Paths are resolved against the registration scope, because this app is served
// from a sub-path on GitHub Pages where "/manifest.json" is a 404.
const APP_SHELL = ["manifest.json", "robots.txt"].map(
  (file) => new URL(file, self.registration.scope).href,
);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      // A missing precache entry must not block activation: that is how a worker
      // gets stuck waiting and the old one keeps serving the old shell.
      .then((cache) => cache.addAll(APP_SHELL).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          // Every cache this app has ever written starts with this prefix; keep
          // only the two that belong to the build currently running.
          .filter((key) => key.startsWith("farm-intellect-") && ![STATIC_CACHE, RUNTIME_CACHE].includes(key))
          .map((key) => caches.delete(key)),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const requestUrl = new URL(event.request.url);
  const isSameOrigin = requestUrl.origin === self.location.origin;
  const isSupabaseRequest = requestUrl.hostname.includes("supabase.co");
  const isFunctionRequest = requestUrl.pathname.includes("/functions/v1/");
  const isApiRequest = requestUrl.pathname.startsWith("/api/");

  // Never cache API/AI requests.
  if (isSupabaseRequest || isFunctionRequest || isApiRequest) return;

  // Always prefer fresh HTML when online, and bypass the HTTP cache while doing
  // it: the app shell is served with a short max-age, so a plain fetch can hand
  // back the previous build's index.html even though the network has the new one.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request, { cache: "no-store" })
        .then((response) => {
          const responseClone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(event.request, responseClone));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          return cached || caches.match("/");
        }),
    );
    return;
  }

  // Same-origin assets: network-first to avoid stale bundles.
  if (isSameOrigin) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const responseClone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(event.request, responseClone));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          throw new Error("Resource unavailable offline");
        }),
    );
  }
});
