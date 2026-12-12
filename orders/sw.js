const CACHE='ss-v149';
const ASSETS=[
  './','index.html','styles.css?v=147','app.js?v=149','bag-items.js?v=149','manifest.webmanifest','fa-tajawal.css','logo.jpg',
  'icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js',
  'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'
];
self.addEventListener('install',e=>{
  e.waitUntil(
    caches.open(CACHE)
      .then(c=>Promise.all(ASSETS.map(a=>c.add(new Request(a,{cache:'reload'})))))
      .then(()=>self.skipWaiting())
  );
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.hostname.endsWith('supabase.co'))return; // always live
  if(e.request.mode==='navigate'){
    e.respondWith(
      fetch(new Request(e.request,{cache:'no-cache'})).then(r=>{
        const cp=r.clone();caches.open(CACHE).then(c=>c.put('index.html',cp)).catch(()=>{});return r;
      }).catch(()=>caches.match('index.html'))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{
      const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp)).catch(()=>{});return r;
    }))
  );
});
