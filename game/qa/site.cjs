'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {html:'text/html; charset=utf-8', js:'text/javascript', json:'application/json',
  webmanifest:'application/manifest+json', webp:'image/webp',jpg:'image/jpeg',png:'image/png',
  wav:'audio/wav',mp3:'audio/mpeg',woff2:'font/woff2',ttf:'font/ttf',svg:'image/svg+xml',gif:'image/gif'};
const workspace=require('./managed.cjs').current();
const standard=path.resolve(__dirname,'../dist');
// Direct npm builds still target game/dist. Preserve build -> dev/play.
const dist = workspace && !fs.lstatSync(standard,{throwIfNoEntry:false}) ? path.join(workspace.dir,'dist') : standard;
const site = 'https://caseyschindler123.github.io/Brasswake/';
function serve(port=0, root=dist, offlineManifest) {
  const server = http.createServer((req,res)=>{
    const reject = code=>res.writeHead(code).end();
    let file;
    try { file = decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
    catch {return reject(400);}
    if (!file.startsWith('/Brasswake/')) return reject(404);
    file = file.slice('/Brasswake/'.length)||'index.html';
    if(!/^[\w./-]+$/.test(file)||file.split('/').some(p=>!p||p.startsWith('.')))return reject(400);
    if(file==='offline-manifest.json' && offlineManifest){
      res.writeHead(200,{'Content-Type':types.json,'Cache-Control':'no-store'});
      return res.end(JSON.stringify(offlineManifest));
    }
    const full=path.join(root,file);
    fs.stat(full,(err,info)=>{
      if(err||!info.isFile())return reject(404);
      let start=0,end=info.size-1;
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
      if(range){
        start=Number(range[1]);
        if(range[2]) end=Math.min(end,Number(range[2]));
        if(start>end)return reject(416);
        res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+info.size);
      }
      res.writeHead(range?206:200,{'Content-Type':types[path.extname(file).slice(1)]||'application/octet-stream',
        'Accept-Ranges':'bytes','Content-Length':end-start+1,'Cache-Control':'no-cache'});
      if(req.method==='HEAD')return res.end();
      const stream=fs.createReadStream(full,{start,end});
      res.on('close',()=>stream.destroy());
      stream.on('error',()=>res.destroy()).pipe(res);
    });
  });
  return new Promise((resolve,reject)=>{
    server.on('error',reject);
    server.listen(port,'127.0.0.1',()=>resolve({url:'http://localhost:'+server.address().port+'/Brasswake/',
      close:()=>{server.close();server.closeAllConnections();}}));
  });
}
module.exports={serve,dist,site};
if(require.main===module) serve(4173).then(s=>console.log(s.url));
