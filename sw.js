const C='na-v6',F=['./','index.html','dist/game.js','manifest.json','icon.svg','assets/v2/wpn_smg.glb','assets/v2/wpn_pistol.glb','assets/v2/wpn_pdw.glb'];
self.oninstall=e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))};
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C).map(x=>caches.delete(x)))));
self.onfetch=e=>e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request)));
