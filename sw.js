// Offline-Cache für 4 Years. Bei Änderungen am Spiel VERSION hochzählen.
const VERSION='v4';
const SHELL=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png',
  'fonts/fredoka.woff2','fonts/dancing-script.woff2',
  'img/auto-gelb.webp','img/auto-rot.webp','img/auto-tuerkis.webp','img/bluetenbusch.webp','img/boot.webp','img/bus.webp','img/busch.webp','img/felsen.webp','img/herz-drei.webp','img/herz-gold.webp','img/herz.webp','img/himmel.webp','img/hotel.webp','img/laterne.webp','img/leuchtturm.webp','img/liege.webp','img/olive.webp','img/palme-klein.webp','img/palme.webp','img/roller.webp','img/schild.webp','img/start.webp','img/t-asphalt.webp','img/t-sand.webp','img/t-weg.webp','img/t-wiese.webp','img/turm.webp','img/van.webp','img/villa.webp','img/zaun.webp','img/zypresse.webp'];
const MEDIA=["media/video01.mp4","media/video02.mp4","media/video03.mp4","media/video04.mp4","media/video05.mp4","media/video06.mp4","media/video07.mp4","media/video08.mp4","media/video09.mp4","media/video10.mp4","media/video11.mp4","media/video12.mp4","media/video13.mp4","media/video14.mp4"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==VERSION)await caches.delete(k);
  await self.clients.claim();
  const c=await caches.open(VERSION);           // Videos im Hintergrund nachladen
  for(const u of MEDIA){try{if(!await c.match(u)){const r=await fetch(u);if(r.ok)await c.put(u,r)}}catch(_){}}
})())});
// Safari spielt Videos nur mit Range-Antworten (206) ab, daher aus dem Cache zuschneiden.
async function ranged(req,res){
  const m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');
  const buf=await res.arrayBuffer(),n=buf.byteLength;
  let a=m&&m[1]?+m[1]:0,b=m&&m[2]?+m[2]:n-1; if(m&&!m[1]&&m[2]){a=n-+m[2];b=n-1}
  b=Math.min(b,n-1);
  return new Response(buf.slice(a,b+1),{status:206,headers:{'Content-Type':'video/mp4','Content-Range':`bytes ${a}-${b}/${n}`,'Content-Length':String(b-a+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.pathname.includes('/clay/'))return; // Testseite: nicht cachen
  if(url.origin===location.origin&&url.pathname.endsWith('.mp4')){
    e.respondWith((async()=>{
      const c=await caches.open(VERSION),key=new URL(url.pathname,location.href).href;
      let res=await c.match(key);
      if(!res){const r=await fetch(key);if(!r.ok)return r;await c.put(key,r.clone());res=r}
      return req.headers.has('range')?ranged(req,res):res;
    })());return;
  }
  if(req.mode==='navigate'){ // Netz zuerst, damit Updates ankommen; offline aus dem Cache
    e.respondWith(fetch(req).then(r=>{if(r.ok){const cp=r.clone();e.waitUntil(caches.open(VERSION).then(c=>c.put('index.html',cp)))}return r}).catch(()=>caches.match('index.html')));return;
  }
  e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{
    if(r.ok||r.type==='opaque'){const cp=r.clone();caches.open(VERSION).then(c=>c.put(req,cp))}return r;
  })));
});
