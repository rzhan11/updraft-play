// Cache Storage is shared by every GitHub Pages project on this origin.
const scope = self.registration.scope
const prefix = 'updraft:' + scope + ':'
const version = prefix + 'e9641ad5c9d9ad877ce1031a0e38e9f4cd0921883ed86d2b3acb0d8042a9069f'
const tiles = new Set(["world/london/14/8186/5447.pbf","world/london/14/8186/5448.pbf","world/london/14/8187/5447.pbf","world/london/14/8187/5448.pbf","world/hong-kong/14/13387/7150.pbf","world/hong-kong/14/13387/7151.pbf","world/hong-kong/14/13388/7150.pbf","world/hong-kong/14/13388/7151.pbf","world/shanghai/14/13720/6693.pbf","world/shanghai/14/13720/6694.pbf","world/shanghai/14/13721/6693.pbf","world/shanghai/14/13721/6694.pbf","world/beijing/14/13488/6207.pbf","world/beijing/14/13488/6208.pbf","world/beijing/14/13489/6207.pbf","world/beijing/14/13489/6208.pbf","world/sydney/14/15073/9831.pbf","world/sydney/14/15073/9832.pbf","world/sydney/14/15074/9831.pbf","world/sydney/14/15074/9832.pbf","world/barcelona/14/8290/6117.pbf","world/barcelona/14/8290/6118.pbf","world/barcelona/14/8291/6117.pbf","world/barcelona/14/8291/6118.pbf"].map((tile) => new URL(tile, scope).href))
const assets = ['./', 'updraft.webmanifest', 'icon-192.png', 'icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(assets.map((path) => new Request(new URL(path, scope), { cache: 'reload' }))),
      ),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(prefix) && key !== version)
            .map((key) => caches.delete(key)),
        ),
      ),
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = ''
  const path = ['index.html', 'CityStudies.html'].some((alias) => url.href === scope + alias)
    ? scope
    : url.href
  // Cache only requested starter tiles included in this release. Private
  // packs and on-demand third-party tiles never enter the release cache.
  if (tiles.has(path)) {
    const save = fetch(event.request).then(async (response) => {
      if (response.ok && response.status === 200) {
        const copy = response.clone()
        await caches
          .open(version)
          .then((cache) => cache.put(path, copy))
          .catch(() => {})
      }
      return response
    })
    event.respondWith(
      save.catch(async (error) => {
        const cached = await caches.match(path, { cacheName: version })
        if (cached) return cached
        throw error
      }),
    )
    return
  }
  if (!assets.some((asset) => new URL(asset, scope).href === path)) return
  // Online navigations can pick up a release without interrupting a running game.
  event.respondWith(
    fetch(event.request).catch(async (error) => {
      const saved = await caches.match(path, { cacheName: version })
      if (saved && path === scope) {
        // Offline launch can precede the browser's online status settling.
        const headers = new Headers(saved.headers)
        headers.append('Server-Timing', 'updraftOffline')
        return new Response(saved.body, { headers })
      }
      if (saved) return saved
      throw error
    }),
  )
})
