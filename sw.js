// Cache Storage is shared by every GitHub Pages project on this origin.
const scope = self.registration.scope
const prefix = 'updraft:' + scope + ':'
const version = prefix + '33b89a03f21f846d5fe1637e7dba81f59d504978d08de3400580f15c357bf1d0'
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
  if (!assets.some((asset) => new URL(asset, scope).href === path)) return
  // Online navigations can pick up a release without interrupting a running game.
  event.respondWith(
    fetch(event.request).catch(async (error) => {
      const saved = await caches.match(path, { cacheName: version })
      if (saved) return saved
      throw error
    }),
  )
})
