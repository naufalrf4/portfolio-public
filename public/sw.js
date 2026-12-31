/* Compatibility shim for browsers that still hold the pre-Astro registration. */
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(self.registration.unregister())
})
