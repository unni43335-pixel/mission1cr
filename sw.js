const KEY='mission1cr-v6'
const FILES=['./','index.html','app.js?v=6','journey.js?v=6','icons.js','style.css?v=6','manifest.json?v=5','180.png?v=5','192.png?v=5','512.png?v=5','unni-avatar.png?v=5','dona-avatar.png?v=5','journey-poster.png?v=5','journey.mp4?v=5']
self.addEventListener('install',e=>e.waitUntil(caches.open(KEY).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mission1cr-')&&k!==KEY).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{const request=e.request,u=new URL(request.url);if(request.method!=='GET'||u.origin!==location.origin)return
 e.respondWith((async()=>{
  const cache=await caches.open(KEY)
  if(request.headers.has('Range')){const whole=await cache.match(request,{ignoreSearch:true});if(whole){const bytes=await whole.arrayBuffer(),range=/bytes=(\d+)-(\d*)/.exec(request.headers.get('Range'));if(range){const start=+range[1],end=range[2]?Math.min(+range[2],bytes.byteLength-1):bytes.byteLength-1;if(start>=bytes.byteLength||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}});return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':whole.headers.get('Content-Type')||'video/mp4','Content-Range':`bytes ${start}-${end}/${bytes.byteLength}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}})}}return fetch(request)}
  try{const response=await fetch(request);if(response.ok)cache.put(request,response.clone()).catch(()=>{});return response}catch{const saved=await cache.match(request,{ignoreSearch:true});if(saved)return saved;if(request.mode==='navigate'){const index=await cache.match('index.html');if(index)return index}return new Response('Offline',{status:503})}
 })())
})
