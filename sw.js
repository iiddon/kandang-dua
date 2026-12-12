const CACHE='kandang-dua-v7';
const CORE=['./','index.html','app.js','themes.js','gen.js','tema-hidup.js','worker.js','manifest.json','icon.svg','icon-192.png','icon-512.png','apple-touch-icon.png','favicon-32.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE).catch(()=>{})));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('kandang-dua-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const isDoc=r.mode==='navigate';
  e.respondWith(fetch(isDoc?new Request(r.url,{cache:'no-store'}):r).then(res=>{
    if(res&&res.ok&&(r.url.startsWith(self.location.origin)||r.url.includes('fonts.g'))){const cp=res.clone();caches.open(CACHE).then(c=>c.put(isDoc?'index.html':r,cp));}
    return res;
  }).catch(()=>caches.match(isDoc?'index.html':r,{ignoreSearch:true}).then(m=>m||caches.match(r))));
});
