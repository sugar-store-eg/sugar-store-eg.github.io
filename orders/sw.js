const CACHE='ss-v229';
const CORE=['./','index.html','styles.css','app.js','bag-items.js','manifest.webmanifest'];
const EXTRA=['fa-tajawal.css','logo.jpg','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png',
  'fonts/tajawal-400-1.woff2','fonts/tajawal-400-2.woff2','fonts/tajawal-500-1.woff2','fonts/tajawal-500-2.woff2',
  'fonts/tajawal-700-1.woff2','fonts/tajawal-700-2.woff2','fonts/tajawal-800-1.woff2','fonts/tajawal-800-2.woff2',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js'];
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
/* v226: الصفحة تفتح من الكاش فورًا لو الشبكة اتأخرت أكتر من 400 مللي — والتحديث بيوصل في الخلفية */
function nfNav(){
  return new Promise(res=>{
    let done=false;
    const cached=caches.match('index.html');
    const timer=setTimeout(()=>{cached.then(h=>{if(!done&&h){done=true;res(h);}});},400);
    nf('index.html').then(r=>{if(!done){done=true;clearTimeout(timer);res(r);}})
      .catch(()=>{cached.then(h=>{if(!done){done=true;clearTimeout(timer);res(h||new Response('',{status:504}));}});});
  });
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.hostname.endsWith('supabase.co'))return; // always live
  if(e.request.mode==='navigate'){
    e.respondWith(nfNav().catch(()=>caches.match('index.html')));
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
