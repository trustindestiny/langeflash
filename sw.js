const V='lf-v29';
const SHELL=['./','index.html','style.css','app.js','manifest.json','data/index.json','icons/icon-192.png','icons/icon-512.png','icons/icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const p=new URL(r.url).pathname;
  // Uygulama kodu ve sayfa: önce internet (her zaman en yeni sürüm), yoksa önbellek
  const fresh=r.mode==='navigate'||/\.(html|js|css|webmanifest)$|manifest\.json$|index\.json$|\/$/.test(p);
  e.respondWith(caches.open(V).then(async c=>{
    if(fresh){
      try{const res=await fetch(r,{cache:'no-cache'});if(res.ok)c.put(r,res.clone());return res}
      catch(err){return (await c.match(r))||(await c.match('index.html'))}
    }
    const hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net;
  }));
});
