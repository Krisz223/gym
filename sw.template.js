// Offline cache for the gym app. CACHE changes on every build so the new version installs.
const CACHE="gym-__VER__";
const FILES=["./","index.html","manifest.webmanifest","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png",
  __PICS__];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const url=new URL(e.request.url);
  // the page itself: network first, revalidated (GitHub sends max-age=600, which hid updates for 10 min), cache when offline
  // other pages (morning.html) stay network-only, or they'd overwrite the cached app page
  if(e.request.mode==="navigate"&&!/\/(index\.html)?$/.test(url.pathname))return;
  if(e.request.mode==="navigate"){e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put("index.html",c));return r}).catch(()=>caches.match("index.html")));return}
  // everything else (pictures, icons, Google Fonts): cache first, fill the cache as we go
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok||r.type==="opaque"){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r})));
});
