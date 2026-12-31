const PREFIX='aomori-';
const CACHE=PREFIX+'20261231125649';
const FILES=['./','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png'];
const WAIT_MS=4000;

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE)
    .then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))
    .then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});

// 화면: 네트워크 우선. 실패하거나 WAIT_MS 안에 답이 없으면 캐시.
function page(e){
  const cached=()=>caches.match('./',{cacheName:CACHE});
  const net=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{
    if(!r.ok)return (await cached())||r;
    const c=await caches.open(CACHE);
    await c.put('./',r.clone());
    return r;
  });
  e.waitUntil(net.catch(()=>{}));
  const slow=new Promise(ok=>setTimeout(ok,WAIT_MS)).then(cached).then(r=>r||net);
  return Promise.race([net.catch(async err=>{const r=await cached();if(r)return r;throw err}),slow]);
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  if(e.request.mode==='navigate'){e.respondWith(page(e));return}
  e.respondWith(caches.match(e.request,{cacheName:CACHE}).then(r=>r||fetch(e.request)));
});
