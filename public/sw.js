const CACHE_NAME = 'ordue-pwa-v2'
const scope = self.registration.scope

const shellFiles = [
  scope,
  `${scope}index.html`,
  `${scope}manifest.webmanifest`,
  `${scope}favicon.svg`,
  `${scope}icons/icon-192.png`,
  `${scope}icons/icon-512.png`,
]

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        shellFiles.map((file) =>
          fetch(file)
            .then((response) => (response.ok ? cache.put(file, response) : null))
            .catch(() => null),
        ),
      ),
    ),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      ),
    ]),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(`${scope}index.html`, copy))
          }
          return response
        })
        .catch(async () => {
          return (
            (await caches.match(`${scope}index.html`)) ||
            (await caches.match(scope)) ||
            new Response('ORDUE is offline.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          )
        }),
    )
    return
  }

  if (url.pathname.includes('/assets/') || /\.(?:png|svg|webmanifest|css|js)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
  }
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = event.notification.data?.url || scope
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => 'focus' in client)
      if (existing) {
        existing.navigate(target)
        return existing.focus()
      }
      return self.clients.openWindow(target)
    }),
  )
})

self.addEventListener('push', (event) => {
  let payload = { title: 'ORDUE', body: '你有一個新的提醒。' }
  try {
    if (event.data) payload = { ...payload, ...event.data.json() }
  } catch {
    // Keep the default notification.
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: `${scope}icons/icon-192.png`,
      badge: `${scope}icons/icon-192.png`,
      data: { url: payload.url || scope },
    }),
  )
})
