'use strict';
const cacheName='signal-studio-web-v30';
const paths=['./','./style.css?v=28','./app.js?v=30','./i18n.js?v=28','./link-target.js','./qr-payload.js?v=28','./scan-formats.js?v=29','./result-actions.js?v=28','./scan-log.js','./vendor/qrcode.js','./vendor/jsbarcode.js','./vendor/zxing.js','./mark-signal.svg','./manifest.webmanifest','./signal-icon-192.png','./signal-icon-512.png','./signal-maskable-512.png','./signal-touch-180.png','./intro-boot.js?v=28','./intro.js?v=6','./signal-particles.json?v=2','./vendor/three/three.module.min.js','./vendor/three/three.core.min.js'];
const assets=paths.map(path=>new URL(path,self.registration.scope).href);
const shell=assets[0];
const indexFile=new URL('./index.html',self.registration.scope).href;
async function isApp(response){
  if(!response?.ok||response.redirected||!(response.headers.get('content-type')||'').includes('text/html'))return false;
  return /<title>Karevo \| QR (?:&amp;|&) Barcode<\/title>/.test(await response.clone().text());
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const fetched=await Promise.all(assets.map(async url=>{
    const response=await fetch(url,{cache:'reload',credentials:'same-origin'});
    if(!response.ok||response.redirected||(url===shell&&!await isApp(response)))throw new Error('Offline assets not available');
    return [url,response];
  }));
  const cache=await caches.open(cacheName);
  await Promise.all(fetched.map(([url,response])=>cache.put(url,response)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('signal-studio-web-')&&k!==cacheName).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const {request}=event;
  if(request.method!=='GET')return;
  if(request.mode==='navigate'&&(request.url===shell||request.url===indexFile)){
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName);
      try{
        const response=await fetch(request);
        if([502,503,504].includes(response.status))return await cache.match(shell)||response;
        if(await isApp(response))await cache.put(shell,response.clone());
        return response;
      }catch{
        return await cache.match(shell)||Response.error();
      }
    })());
  }else if(request.url!==shell && assets.includes(request.url)){
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName);
      return await cache.match(request.url)||fetch(request);
    })());
  }
});
