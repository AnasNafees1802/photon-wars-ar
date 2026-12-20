const C='pw-v1',F=['./','index.html','dist/game.js','manifest.json','icon.svg','assets/v2/wpn_smg.glb','assets/v2/wpn_pistol.glb','assets/v2/wpn_pdw.glb','assets/v2/wpn_rifle.glb','assets/v2/wpn_shotgun.glb','assets/v2/wpn_sniper.glb','assets/v2/gren_frag.glb','assets/v2/gren_flash.glb'];
self.oninstall=e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))))};
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
self.onfetch=e=>e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request)));
