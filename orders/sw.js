const CACHE='ss-v179';
const CORE=['./','index.html','styles.css?v=166','app.js?v=179','bag-items.js?v=179','manifest.webmanifest'];
const EXTRA=['fa-tajawal.css','logo.jpg','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js',
  'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'];
const NETWORK_FIRST=['app.js','bag-items.js','styles.css','index.html','manifest.webmanifest'];
self.addEventListener('install',e=>{
  e.waitUntil(
    caches.open(CACHE)
      /* v163: كل ملف لوحده — لو واحد فشل مش بنفشل التركيب كله */
      .then(c=>Promise.allSettled([...CORE,...EXTRA].map(a=>c.add(new Request(a,{cache:'reload'})))))
      .then(()=>self.skipWaiting())
  );
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
function nf(req){
  return fetch(new Request(req,{cache:'no-cache'})).then(r=>{
    const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp)).catch(()=>{});return r;
  }).catch(()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||caches.match(req)));
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.hostname.endsWith('supabase.co'))return; // always live
  if(e.request.mode==='navigate'){
    e.respondWith(nf('index.html').catch(()=>caches.match('index.html')));
    return;
  }
  if(url.origin===location.origin&&NETWORK_FIRST.some(f=>url.pathname.endsWith(f))){
    e.respondWith(nf(e.request));
    return;
  }
  e.respondWith(
    caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{
      const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp)).catch(()=>{});return r;
    }))
  );
});
