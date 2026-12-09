// The build substitutes a release digest. Only the public, token-free shell is cached.
const scope = self.registration.scope
const prefix = "architect-flight-school:" + scope + ":"
const version = prefix + "__BUILD_DIGEST__"
const offline = new URL("architect-flight-school.html", scope).href
const assets = [
  "architect-flight-school.html",
  /* PLATE_PACKS */
  "app.webmanifest",
  "icons/flight-180.png",
  "icons/flight-192.png",
  "icons/flight-512.png",
].map((p) => new URL(p, scope).href)
self.addEventListener("message", (event) => {
  const message = event.data
  if (message?.type !== "check-offline-edition" || !Array.isArray(message.files)) return
  if (
    message.files.every(
      (file) => typeof file === "string" && assets.includes(new URL(file, scope).href)
    )
  )
    event.source?.postMessage({ type: "offline-edition-ready" })
})
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      // Limit simultaneous chapter downloads on mobile. Activate only after every
      // chapter is present, so an interrupted update keeps the previous edition.
      const todo = [...assets]
      await Promise.all(
        Array.from({ length: 4 }, async () => {
          while (todo.length) {
            const url = todo.shift()
            await cache.add(new Request(url, { cache: "reload" }))
          }
        })
      )
      await self.skipWaiting()
    })()
  )
)
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key)
      await self.clients.claim()
    })()
  )
)
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url)
  if (req.method !== "GET" || url.origin !== self.location.origin) return
  // Pairing credentials must always come from the live classroom. A disconnected
  // WebKit PWA may still report navigator.onLine while the Mac is unreachable.
  if (url.href === new URL("api/session", scope).href) {
    event.respondWith(
      fetch(req).catch(
        () => new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } })
      )
    )
    return
  }
  const home = new URL(scope).pathname
  if (
    req.mode === "navigate" &&
    [home, home + "index.html", new URL(offline).pathname].includes(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(req, { signal: AbortSignal.timeout(4500) })
          if (response.status < 500) return response
          return (await (await caches.open(version)).match(offline)) ?? response
        } catch {
          return (await (await caches.open(version)).match(offline)) ?? Response.error()
        }
      })()
    )
  } else if (assets.includes(url.href)) {
    event.respondWith((async () => (await (await caches.open(version)).match(req)) ?? fetch(req))())
  }
})
