// keeps the last good copy of the page on the phone, so it still opens with no signal on the course
const C='downshire-2',LIB='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./',LIB])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=e.request.url.split(/[?#]/)[0],page=e.request.mode==='navigate'&&[self.registration.scope,self.registration.scope+'index.html'].includes(u);if(e.request.method!=='GET'||!page&&u!==LIB)return;
 const key=page?'./':LIB,old=()=>caches.match(key),net=(page?fetch('./',{cache:'no-cache'}):fetch(e.request)).then(async r=>{if(r.ok){const c=await caches.open(C);await c.put(key,r.clone())}return r});e.waitUntil(net.catch(()=>{}));
 e.respondWith(page?Promise.race([net.catch(()=>null),new Promise(r=>setTimeout(r,4000))]).then(async r=>r||await old()||net):old().then(r=>r||net))});
