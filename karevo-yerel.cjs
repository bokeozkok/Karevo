'use strict';
const { createServer } = require('node:http');
const { createReadStream, statSync } = require('node:fs');
const { extname, resolve, sep } = require('node:path');
const root = resolve(__dirname, 'dist');
const mime = { '.html':'text/html; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.png':'image/png', '.svg':'image/svg+xml', '.json':'application/json', '.webmanifest':'application/manifest+json' };
createServer((req,res)=>{
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
  let name;
  try { name = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname); } catch { res.writeHead(400).end(); return; }
  const file = resolve(root, '.' + (name === '/' ? '/index.html' : name));
  if (!file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try {
    const s = statSync(file);
    if (!s.isFile()) throw Error('Not a file');
    res.writeHead(200, {'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':s.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if (req.method==='HEAD') { res.end(); return; }
    createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch { res.writeHead(404).end('Dosya bulunamadı'); }
}).listen(8765,'127.0.0.1',()=>console.log('Karevo: http://127.0.0.1:8765/'));
