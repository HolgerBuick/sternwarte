// Netz zuerst, damit neue Stände sofort ankommen; ohne Netz aus dem Speicher. Bei neuen Dateien: Liste und Nummer ändern.
const C = 'sternwarte-18', DATEIEN = ['./', 'stil.css', '/baukasten/aussehen.js', '/baukasten/stand.js', '/baukasten/menue.js', '/baukasten/drehen.js', 'manifest.webmanifest', 'js/app.js', 'js/szene.js', 'js/bahnen.js', 'js/schiffe.js', 'js/baukasten.js', 'js/rechnen.js', 'js/himmel.js', 'js/sicht.js', 'js/nordweisung.js', 'js/iss.js', 'js/modelle.js', 'js/wecker.js', 'daten/sterne.json', 'daten/namen.json', 'bilder/mars-hoehe.jpg', 'lib/satellite.min.js', 'lib/satellite-LICENSE', 'lib/d3-celestial-LICENSE',
  'lib/three.module.min.js', 'lib/three.core.min.js', 'lib/OrbitControls.js', 'lib/three-LICENSE', 'daten/himmel.json', 'daten/apollo11.json', 'daten/artemis1.json', 'daten/artemis2.json', 'daten/bahnen.json',
  'bilder/sat/aqua.jpg', 'bilder/sat/envisat.jpg', 'bilder/sat/fermi.jpg', 'bilder/sat/landsat.jpg', 'bilder/sat/sentinel-1.jpg', 'bilder/sat/sonnensegel.jpg', 'bilder/sat/sentinel-2.jpg', 'bilder/sat/terra.jpg', 'bilder/sat/xrism.jpg', 'bilder/sonne.jpg', 'bilder/merkur.jpg', 'bilder/venus.jpg', 'bilder/erde.jpg', 'bilder/mars.jpg', 'bilder/jupiter.jpg', 'bilder/saturn.jpg', 'bilder/uranus.jpg', 'bilder/neptun.jpg', 'bilder/sterne.jpg', 'bilder/pluto.jpg', 'bilder/io.jpg', 'bilder/europa-mond.jpg', 'bilder/ganymed.jpg', 'bilder/kallisto.jpg', 'bilder/titan.jpg', 'bilder/enceladus.jpg', 'bilder/triton.jpg', 'bilder/charon.jpg', 'bilder/phobos.jpg',
  'bilder/saturnring.png', 'bilder/mond.jpg', 'bilder/mond-hoehe.jpg', 'bilder/icon-192.png', 'bilder/icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache:'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  // nur eigene alte Speicher löschen, andere Apps teilen sich die Adresse
  for (const k of await caches.keys()) if (k.startsWith('sternwarte-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(a => { if (a.ok) { const k = a.clone(); caches.open(C).then(c => c.put(u.pathname, k)); } return a; })
    .catch(async () => { const c = await caches.open(C); return (await c.match(u.pathname)) || (e.request.mode === 'navigate' && await c.match('./')) || Response.error(); }));
});
// Meldungen vom Wecker (server/wecker.mjs)
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.titel || 'Sternwarte', { body:m.text || '', icon:'bilder/icon-192.png', badge:'bilder/icon-192.png' }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.openWindow('./')); });
