'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {site,dist}=require('./site.cjs');

const hex=/^[a-f0-9]{40}$/;
const digest=data=>createHash('sha256').update(data).digest('hex');
const commit=()=>process.env.BW_SOURCE || execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',cwd:__dirname}).trim();
const read=(file,base=dist)=>fs.readFileSync(path.join(base,file));

function verify(expected=commit(),base=dist,log=console.log){
  assert(hex.test(expected));
  const receipt=JSON.parse(read('release.json',base));
  assert.equal(receipt.commit,expected,'Wrong package revision');
  const manifest=JSON.parse(read('offline-manifest.json',base));
  const html=read('index.html',base);
  assert.equal(receipt.htmlSha256,digest(html),'Index changed');
  assert(/^[a-f0-9]{64}$/.test(manifest.version)&&html.includes(manifest.version),'Offline identity mismatch');
  const bundle=html.toString().match(/vendor\/game-([a-f0-9]{64})\.js/);
  assert(bundle,'Missing runtime bundle');
  const required=new Set(['index.html','manifest.webmanifest',bundle[0],'vendor/sql-asm.js','vendor/SQL-LICENSE',
    ...JSON.parse(read('manifest.webmanifest',base)).icons.map(i=>i.src)]);
  const hashes={};
  let bytes=0;
  for(const file of manifest.files){
    const name=file.url;
    assert(/^(index\.html|manifest\.webmanifest|(?:art|vendor)\/[\w./-]+)$/.test(name) &&
      !name.split('/').some(s=>!s || s.startsWith('.')) && !Object.hasOwn(hashes,name),'Unsafe or duplicate '+name);
    const data=read(name,base);
    assert.equal(data.length,file.bytes,name);
    hashes[name]=digest(data);
    assert.equal(hashes[name],file.sha256,name);
    bytes+=data.length;
    required.delete(name);
  }
  assert.equal(bytes,manifest.bytes);
  assert.equal(hashes[bundle[0]],bundle[1]);
  assert.deepEqual([...required],[]);
  for(const name of ['release.json','offline-manifest.json','service-worker.js'])hashes[name]=digest(read(name,base));
  assert.equal(hashes['service-worker.js'],digest(fs.readFileSync(path.resolve(__dirname,'../src/service-worker.js'))));
  const files=fs.readdirSync(base,{recursive:true,withFileTypes:true});
  assert(!files.some(f=>f.isSymbolicLink()),'Symlink in deployment');
  assert.deepEqual(files.filter(f=>f.isFile()).map(f=>path.relative(base,path.join(f.parentPath,f.name)).replaceAll('\\','/')).sort(),Object.keys(hashes).sort());
  const result={...receipt,packageSha256:digest(JSON.stringify(hashes)),bytes,files:Object.keys(hashes).length};
  log('Package',result);
  return result;
}
async function download(file){
  const response=await fetch(site+file+'?audit='+Date.now(),{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(45000)});
  assert.equal(response.status,200,file);
  return Buffer.from(await response.arrayBuffer());
}
async function live(){
  const receipt=JSON.parse(await download('release.json'));
  assert(hex.test(receipt.commit)&&/^[0-9a-f]{64}$/.test(receipt.htmlSha256));
  return receipt;
}
async function hosted(expected=commit()){
  const info=verify(expected);
  const receipt=await live();
  assert.equal(receipt.commit,expected,'Published version changed');
  assert.equal(receipt.htmlSha256,info.htmlSha256);
  const files=JSON.parse(read('offline-manifest.json')).files.map(f=>f.url);
  for(const file of ['index.html','manifest.webmanifest','offline-manifest.json','service-worker.js',
    'vendor/sql-asm.js',files.find(f=>f.startsWith('vendor/game-')),'art/app/icon-192.png']){
    assert.equal(digest(await download(file)),digest(read(file)),file+' served unexpected content');
  }
  assert.deepEqual(await live(),receipt);
  console.log('Published identity verified',expected);
}
function build(){
  const source=commit();
  assert(hex.test(source));
  assert(!process.env.BW_DIST && !process.env.BW_INLINE && !process.env.BW_ART_JS && !process.env.BW_WORLD_ART_JS,'Build overrides prohibited');
  execFileSync(process.execPath,['build.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,GITHUB_SHA:source,BW_DIST:dist},stdio:'inherit'});
  return verify(source);
}
module.exports={commit,hex,build,verify,hosted,live,digest,download};
