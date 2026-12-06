// Bump RELEASE whenever a shipped asset changes. The previous worker serves open clients until they close.
const RELEASE='1.0.1'
const PREFIX='myworklog:'+self.registration.scope+':'
const CACHE=PREFIX+RELEASE
const files=['index.html','app.js','views.js','icons.js','model.js','db.js','style.css','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png']
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE)
    await cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys()
    await Promise.all(keys.filter(k=>k.startsWith(PREFIX) && k!==CACHE).map(k=>caches.delete(k)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET' || !req.url.startsWith(self.registration.scope)) return
  const url=new URL(req.url)
  const relative=url.pathname.slice(new URL(self.registration.scope).pathname.length)
  const asset=req.mode==='navigate' && (relative==='' || relative==='index.html') ? 'index.html' : relative
  if(!files.includes(asset)) return
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(new URL(asset,self.registration.scope).href)) || fetch(req)))
})

