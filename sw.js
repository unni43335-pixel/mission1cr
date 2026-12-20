const key='mission1cr-v2'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','index.html','app.js','journey.js','icons.js','style.css','manifest.json','180.png','192.png','512.png'])))
self.onfetch=e=>{if(new URL(e.request.url).origin===location.origin)e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true}))))}

self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==key).map(k=>caches.delete(k)))))
