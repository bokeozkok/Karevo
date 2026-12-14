'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{runInNewContext}=require('node:vm'),{readFile}=require('node:fs/promises'),{join,resolve,sep}=require('node:path');
const origin='https://test.invalid/',root=resolve(__dirname,'../dist');
test('web manifest icons are present and its install URLs are relative',async()=>{
 const m=JSON.parse(await readFile(join(root,'manifest.webmanifest'),'utf8'));
 a.equal(m.name,'Karevo');a.equal(m.id,'./');a.equal(m.scope,'./');a.equal(m.start_url,'./');
 for(const f of m.icons) a((await readFile(join(root,f.src))).length>0);
});
test('worker installs using only packaged assets and serves cached HTML and JS offline',async()=>{
 const handlers={},entries=new Map(),loads=[];let offline=false,fail503=false,claimed=false;
 const scope=new URL(origin),cache={put:async(u,r)=>entries.set(String(u.url||u),r.clone()),match:async u=>entries.get(String(u.url||u))?.clone()};
 const type={'.html':'text/html; charset=utf-8'};
 const {extname}=require('node:path');
 const requestURL=u=>String(u.url||u);
 const self={registration:{scope:origin},clients:{claim:async()=>{claimed=true;}},skipWaiting:async()=>{},addEventListener:(n,f)=>handlers[n]=f};
 runInNewContext(await readFile(join(root,'sw.js'),'utf8'),{self,URL,Response,Promise,caches:{open:async()=>cache,keys:async()=>[],delete:async()=>{}},fetch:async u=>{
   if(offline)throw Error('offline');
   if(fail503)return new Response('unavailable',{status:503});
   const target=new URL(requestURL(u),scope);a.equal(target.origin,scope.origin);
   const p=resolve(root,'.'+(target.pathname==='/'?'/index.html':target.pathname));a(p.startsWith(root+sep));loads.push(target.href);
   return new Response(await readFile(p),{headers:{'content-type':type[extname(p)]||'application/octet-stream'}});
 }});
 const event=async name=>{let task;handlers[name]({waitUntil:p=>task=p});await task;};
 const response=(url,mode)=>new Promise(resolve=>handlers.fetch({request:{url,method:'GET',mode},respondWith:resolve}));
 await event('install');await event('activate');a(claimed);a.equal(loads.length,entries.size);a(loads.length>20);
 const js=loads.find(url=>url.includes('/app.js?'));
 a(js);
 fail503=true;const r=await response(origin,'navigate');a.equal(r.status,200);a.match(await r.text(),/<title>Karevo/);
 offline=true;const r2=await response(origin+'index.html','navigate');a.match(await r2.text(),/<title>Karevo/);
 const script=await response(js,'same-origin');a(script.ok);a((await script.text()).length>1000);
});
