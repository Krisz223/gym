// Offline cache for the gym app. CACHE changes on every build so the new version installs.
const CACHE="gym-12b7be717d";
const FILES=["./","index.html","manifest.webmanifest","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png",
  "pics/Bench-press-1.png",
  "pics/Bench-press-2.png",
  "pics/Bicep-hammer-curl-1.png",
  "pics/Bicep-hammer-curl-2.png",
  "pics/Butterfly-machine-1.png",
  "pics/Butterfly-machine-2.png",
  "pics/Calves-press-on-leg-machine-1.png",
  "pics/Calves-press-on-leg-machine-2.png",
  "pics/Dumbbell-flys-1.png",
  "pics/Dumbbell-flys-2.png",
  "pics/Dumbbell-lateral-raises-1.png",
  "pics/Dumbbell-lateral-raises-2.png",
  "pics/Hack-squat-machine-1.png",
  "pics/Hammer-grip-incline-bench-press-1.png",
  "pics/Hammer-grip-incline-bench-press-2.png",
  "pics/Incline-chest-press-1.png",
  "pics/Incline-chest-press-2.png",
  "pics/Leg-extensions-1-672x1024.png",
  "pics/Leg-extensions-2-672x1024.png",
  "pics/Leg-press-1-1024x670.png",
  "pics/Leg-press-2-1024x670.png",
  "pics/Lying-leg-curl-machine-1.png",
  "pics/Lying-leg-curl-machine-2.png",
  "pics/Machine-bench-press-1.png",
  "pics/Machine-bench-press-2.png",
  "pics/Preacher-curl-with-machine-1.png",
  "pics/Preacher-curl-with-machine-2.png",
  "pics/Pull-ups-1.png",
  "pics/Pull-ups-2.png",
  "pics/Romanian-dead-lift-1.png",
  "pics/Romanian-dead-lift-2.png",
  "pics/Seated-ab-crunch-1.gif",
  "pics/Seated-ab-crunch-2.gif",
  "pics/Seated-ab-crunch-with-cable-1.png",
  "pics/Seated-ab-crunch-with-cable-2.png",
  "pics/Seated-cable-rows-1.png",
  "pics/Seated-cable-rows-2.png",
  "pics/Seated-calf-raise-1.gif",
  "pics/Seated-calf-raise-2.gif",
  "pics/Seated-leg-curl-1.png",
  "pics/Seated-leg-curl-2.png",
  "pics/Seated_one_leg_calf_raise_with_dumbbell_2.png",
  "pics/Smith-machine-dead-lifts-1.png",
  "pics/Smith-machine-dead-lifts-2.png",
  "pics/Squats-1.png",
  "pics/Squats-2.png",
  "pics/Squats-using-dumbbells-2.png",
  "pics/Squats_using_dumbbells_1.png",
  "pics/Standing-biceps-curl-with-cable-1.png",
  "pics/Standing-biceps-curl-with-cable-2.png",
  "pics/Standing-calf-raises-using-machine-1.png",
  "pics/Standing-calf-raises-using-machine-2.png",
  "pics/Triceps-extensions-using-machine-1.png",
  "pics/Triceps-extensions-using-machine-2.png",
  "pics/Triceps-pushdown-with-cable-1.png",
  "pics/Triceps-pushdown-with-cable-2.png",
  "pics/Wide-grip-lat-pull-down-1.png",
  "pics/Wide-grip-lat-pull-down-2.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const url=new URL(e.request.url);
  // the page itself: network first (new versions), cache when offline
  // other pages (morning.html) stay network-only, or they'd overwrite the cached app page
  if(e.request.mode==="navigate"&&!/\/(index\.html)?$/.test(url.pathname))return;
  if(e.request.mode==="navigate"){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put("index.html",c));return r}).catch(()=>caches.match("index.html")));return}
  // everything else (pictures, icons, Google Fonts): cache first, fill the cache as we go
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok||r.type==="opaque"){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r})));
});
