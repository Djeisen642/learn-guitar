// Retires the service worker the app used to run at this address. Without it,
// everyone who has opened the app before keeps getting the old copy from cache
// and never reaches the page that forwards them.

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Only this app's caches: other sites share the github.io address.
    const ours = (await caches.keys()).filter((k) => /^(chordgrip|chord-practice)-/.test(k));
    await Promise.all(ours.map((k) => caches.delete(k)));
    // Taking over makes a just-opened old copy reload itself (js/updates.js),
    // and that reload is what lands on the forwarding page.
    await self.clients.claim();
    await self.registration.unregister();
  })());
});
