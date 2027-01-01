const CACHE='ss-v233';
const CORE=['./','index.html','manifest.webmanifest'];
const EXTRA=['fa-tajawal.css','styles.css','logo.jpg','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png',
  'fonts/tajawal-400-1.woff2','fonts/tajawal-400-2.woff2','fonts/tajawal-500-1.woff2','fonts/tajawal-500-2.woff2',
  'fonts/tajawal-700-1.woff2','fonts/tajawal-700-2.woff2','fonts/tajawal-800-1.woff2','fonts/tajawal-800-2.woff2'];
/* v232: ملفات التطبيق بقت تفتح من الكاش فورًا — رقم النسخة في الرابط (?v=) هو اللي بيمنع أي نسخة قديمة */
const CACHE_FIRST=['app.js','bag-items.js','styles.css','vendor/supabase.min.js'];
self.addEventListener('install',e=>{
  e.waitUntil(
    caches.open(CACHE)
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
/* v232: الصفحة تفتح من الكاش على طول، والتحديث بيوصل في الخلفية (التطبيق نفسه بيتأكد من النسخة بعد ٤ ثواني) */
function navSwr(){
  return caches.match('index.html').then(hit=>{
    const fresh=nf('index.html').catch(()=>null);
    return hit||fresh;
  });
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.hostname.endsWith('supabase.co'))return; // always live
  if(e.request.mode==='navigate'){
    e.respondWith(navSwr().catch(()=>caches.match('index.html')));
    return;
  }
  if(url.origin===location.origin&&CACHE_FIRST.some(f=>url.pathname.endsWith(f))){
    e.respondWith(caches.match(e.request).then(hit=>hit||nf(e.request)));
    return;
  }
  e.respondWith(
    caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{
      const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp)).catch(()=>{});return r;
    }))
  );
});
