const CACHE='inippli-v12-titulo-dele';
const FILES=['./','index.html','app.js','manifest.webmanifest','icon.png','apple-touch-icon.png',
 'assets/mesh.js','assets/splash.jpg','assets/title-covered.jpg','assets/title-adult.jpg',
 'assets/tex-covered.jpg','assets/tex-adult.jpg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.url.includes('.mp3'))return; // sons sempre da rede/cache do navegador
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
