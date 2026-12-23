const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash,webcrypto}=require('node:crypto');
const hash=x=>createHash('sha256').update(x).digest('hex');
const source=fs.readFileSync(path.join(__dirname,'../src/service-worker.js'),'utf8');

function harness(){
  const root='https://example.test/Brasswake/', handlers={}, stores=new Map(),remote=new Map(), requests=[];
  let offline=false,fail='',quota=false;
  const responses = new Map();
  const clients=[{id:'first',url:root},{id:'second',url:root}];
  const caches={
    has:async name=>stores.has(name), keys:async()=>[...stores.keys()],delete:async name=>stores.delete(name),
    open:async name=>{
      if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name),key=r=>typeof r==='string'?r:r.url;
      return {match:async r=>store.get(key(r))?.clone(),keys:async()=>[...store.keys()].map(url=>new Request(url)),
        delete:async r=>store.delete(key(r)),put:async(r,value)=>{if(quota&&name.endsWith(current.version))throw new DOMException('Full','QuotaExceededError');store.set(key(r),value.clone());}};
    }
  };
  let current;
  function release(label){
    const files=[['index.html','<html>'+label+'</html>'],['vendor/sql-asm.js','SQL '+label],['art/later.webp','ART '+label],['art/mu/music.mp3','MUSIC '+label]];
    current={version:hash(label),files:files.map(([url,body])=>({url,sha256:hash(body),bytes:Buffer.byteLength(body)}))};
    current.bytes=current.files.reduce((n,f)=>n+f.bytes,0);
    for(const[url,body]of files)remote.set(root+url,body);
    remote.set(root+'offline-manifest.json',JSON.stringify(current));return current;
  }
  const context=vm.createContext({URL,Request,Response,Headers,Set,Map,Promise,Uint8Array,AbortController,crypto:webcrypto,setTimeout,clearTimeout,caches,
    fetch:async request=>{const url=typeof request==='string'?request:request.url;requests.push(url);if(offline||url.endsWith(fail||'__nothing__'))throw Error('network');const status=responses.get(url)?.shift();return new Response(remote.get(url)||'Not found',{status:status||(remote.has(url)?200:404)});},
    self:{registration:{scope:root},skipWaiting:async()=>{},clients:{claim:async()=>{},matchAll:async()=>clients},addEventListener:(type,fn)=>handlers[type]=fn}});
  vm.runInContext(source,context);release('one');
  return {root,stores,remote,requests,release,responses,get current(){return current;},set offline(v){offline=v;},set fail(v){fail=v;},set quota(v){quota=v;},
    async message(type,version=current.version,id='first'){
      const messages=[];let promise;handlers.message({data:{type,version},source:{id,url:root},ports:[{postMessage:m=>messages.push(m)}],waitUntil:p=>promise=p});await promise;return messages;
    },
    async fetch(relative,{navigation=false,id='first',result='new',signal}={}){
      let response;handlers.fetch({request:{url:new URL(relative,root).href,method:'GET',signal,mode:navigation?'navigate':'cors'},clientId:id,resultingClientId:result,respondWith:p=>response=p});return response ? await response : null;
    }
  };
}

test('download verifies the complete release and cold navigation/art/music work offline in a subdirectory',async()=>{
  const h=harness();assert.equal((await h.message('status')).at(-1).ready,false);
  const messages=await h.message('download');assert.equal(messages.at(-1).type,'done');assert.equal(messages.at(-1).ready,true);
  assert.equal(messages.filter(m=>m.type==='progress').at(-1).bytes,h.current.bytes);
  h.offline=true;assert.equal(await (await h.fetch('./?commit=ignored',{navigation:true})).text(),'<html>one</html>');
  assert.equal(await (await h.fetch('art/later.webp',{id:'new'})).text(),'ART one');
  assert.equal(await (await h.fetch('art/mu/music.mp3',{id:'new'})).text(),'MUSIC one');
  assert.equal(await h.fetch('../another-project/',{navigation:true}),null);
  assert.equal(await h.fetch('release.json'),null,'Release verification must always bypass offline assets');
});
test('interruption and quota failure preserve the working copy, and retry resumes verified files',async()=>{
  const h=harness();await h.message('download');const first=h.current.version;h.release('two');h.fail='art/later.webp';
  assert.equal((await h.message('download')).at(-1).type,'error');assert.equal((await h.message('status',first)).at(-1).version,first);
  h.fail='';h.quota=true;assert.equal((await h.message('download')).at(-1).error,'quota');h.quota=false;
  assert.equal((await h.message('download')).at(-1).version,h.current.version);
  assert.equal(h.requests.filter(u=>u.endsWith('vendor/sql-asm.js')).length,2,'A verified partial file is not downloaded again');
});
// Interrupt one cache operation in the synthetic worker. Never touch the live browser profile.
function interrupt(store,method,path,kind,once=true){
  const original=store[method].bind(store);
  let attempts=0;
  store[method]=(key,...args)=>{
    if(key===path && (++attempts===1 || !once)){
      if(kind==='missing')return undefined;
      throw new DOMException('Cache operation unavailable','InvalidStateError');
    }
    return original(key,...args);
  };
  return ()=>attempts;
}

test('cold navigation rechecks the complete active pack after a transient miss and a rejected network request',async t=>{
  for(const [path,method,kind] of [
    ['__offline_active','get','missing'],['__offline_active','get','error'],
    ['__offline_complete__','get','missing'],['index.html','get','missing'],['__offline_pin_new','set','error']
  ])await t.test(path+' '+kind,async()=>{
    const h=harness();await h.message('download');h.offline=true;
    const meta=[...h.stores.values()].find(c=>c.has(h.root+'__offline_active'));
    const pack=[...h.stores.values()].find(c=>c.has(h.root+'index.html'));
    const attempts=interrupt(path==='__offline_complete__'||path==='index.html'?pack:meta,method,h.root+path,kind);
    h.requests.length=0;
    const response=await h.fetch('./',{navigation:true});
    assert.equal(await response.text(),'<html>one</html>');
    assert.deepEqual(h.requests,[h.root],'one network request');
    assert.equal(attempts(),2);
    assert.equal(await meta.get(h.root+'__offline_pin_new').clone().json(),h.current.version);
  });
});

test('cold recovery rejects incomplete or unpinnable packs and never repeats network or asset requests',async t=>{
  for(const fault of ['pointer','asset','marker','index','pin'])await t.test(fault,async()=>{
    const h=harness();await h.message('download');h.offline=true;
    const meta=[...h.stores.values()].find(c=>c.has(h.root+'__offline_active'));
    const pack=[...h.stores.values()].find(c=>c.has(h.root+'index.html'));
    if(fault==='asset')pack.delete(h.root+'art/later.webp');
    if(fault==='marker')pack.delete(h.root+'__offline_complete__');
    if(fault==='index')interrupt(pack,'get',h.root+'index.html','missing',false);
    if(fault==='pin')interrupt(meta,'set',h.root+'__offline_pin_new','error',false);
    const attempts=interrupt(meta,'get',h.root+'__offline_active','error',fault!=='pointer');
    h.requests.length=0;
    await assert.rejects(h.fetch('index.html',{navigation:true}),/network/);
    assert.equal(attempts(),2);
    assert.equal(meta.has(h.root+'__offline_pin_new'),false);
    pack.delete(h.root+'art/later.webp');
    await assert.rejects(h.fetch('art/later.webp'),/network/);
    assert.deepEqual(h.requests,[h.root+'index.html',h.root+'art/later.webp']);
  });
});

test('a working online response wins after an unavailable active pointer',async()=>{
  const h=harness();await h.message('download');h.release('two');
  const meta=[...h.stores.values()].find(c=>c.has(h.root+'__offline_active'));
  const attempts=interrupt(meta,'get',h.root+'__offline_active','error');
  assert.equal(await(await h.fetch('index.html',{navigation:true})).text(),'<html>two</html>');
  assert.equal(attempts(),1);
  assert.equal(meta.has(h.root+'__offline_pin_new'),false);
});

test('the launch shell must match the manifest before any client pin is created',async()=>{
  for(const bad of [new Response('<html>one</html>',{status:500}),new Response('cut'),new Response('<html>bad</html>')]){
    const h=harness();await h.message('download');h.offline=true;
    const meta=[...h.stores.values()].find(c=>c.has(h.root+'__offline_active'));
    const pack=[...h.stores.values()].find(c=>c.has(h.root+'index.html'));
    pack.set(h.root+'index.html',bad);
    await assert.rejects(h.fetch('./',{navigation:true}),/network/);
    assert.equal(meta.has(h.root+'__offline_pin_new'),false);
  }
});

test('navigation recovery uses the newly active version without repinning the previous tab',async()=>{
  const h=harness();await h.message('download');const old=h.current.version;
  const meta=[...h.stores.values()].find(c=>c.has(h.root+'__offline_active'));
  h.release('two');await h.message('download',old);h.offline=true;
  const active=meta.get(h.root+'__offline_active');
  meta.set(h.root+'__offline_active',new Response(JSON.stringify(old)));
  const oldPack=[...h.stores.entries()].find(([name])=>name.endsWith(old))[1];
  const get=oldPack.get.bind(oldPack);
  oldPack.get=key=>{
    if(key===h.root+'index.html'){
      meta.set(h.root+'__offline_active',active);
      return undefined;
    }
    return get(key);
  };
  assert.equal(await(await h.fetch('./',{navigation:true})).text(),'<html>two</html>');
  assert.equal(await(await h.fetch('vendor/sql-asm.js',{id:'first'})).text(),'SQL one');
  assert.equal(await(await h.fetch('vendor/sql-asm.js',{id:'new'})).text(),'SQL two');
});

test('HTTP errors, cancelled launches and visual fixtures do not trigger recovery',async()=>{
  for(const status of [404,503,'cancel']){
    const h=harness();await h.message('download');
    const meta=[...h.stores.values()].find(c=>c.has(h.root+'__offline_active'));
    const attempts=interrupt(meta,'get',h.root+'__offline_active','missing');
    assert.equal(await h.fetch('./?visual_test=1',{navigation:true}),null);
    if(status==='cancel'){
      h.offline=true;
      await assert.rejects(h.fetch('./',{navigation:true,signal:AbortSignal.abort()}),/network/);
    }else{
      h.responses.set(h.root+'index.html',[status]);
      assert.equal((await h.fetch('index.html',{navigation:true})).status,status);
    }
    assert.equal(attempts(),1);
    assert.equal(meta.has(h.root+'__offline_pin_new'),false);
  }
});

test('update activation keeps older tabs on their original assets and reopens the new release',async()=>{
  const h=harness();await h.message('download');const first=h.current.version;await h.message('status',first,'second');h.release('two');
  await h.message('download',first);h.offline=true;
  assert.equal(await(await h.fetch('art/later.webp',{id:'second'})).text(),'ART one');
  assert.equal(await(await h.fetch('./',{navigation:true,result:'third'})).text(),'<html>two</html>');
  assert.equal(await(await h.fetch('vendor/sql-asm.js',{id:'third'})).text(),'SQL two');
});
test('a pack retries temporary gateway errors for the affected file and stops after three attempts',async()=>{
  const h=harness(), url=h.root+'art/later.webp';
  h.responses.set(url,[503,502]);
  assert.equal((await h.message('download')).at(-1).ready,true);
  assert.equal(h.requests.filter(u=>u===url).length,3);
  assert.equal(h.requests.filter(u=>u===h.root+'vendor/sql-asm.js').length,1);
  const previous=h.current.version;
  h.release('two');
  h.responses.set(url,[504,503,503]);
  assert.equal((await h.message('download')).at(-1).type,'error');
  assert.equal(h.requests.filter(u=>u===url).length,6);
  assert.equal((await h.message('status')).at(-1).version,previous);
  h.responses.set(url,[404]);
  assert.equal((await h.message('download')).at(-1).type,'error');
  assert.equal(h.requests.filter(u=>u===url).length,7);
});
test('missing cache entries remove readiness and a retry repairs them',async()=>{
  const h=harness();await h.message('download');const assetCache=[...h.stores.values()].find(c=>c.has(h.root+'art/later.webp'));
  assetCache.delete(h.root+'art/later.webp');assert.equal((await h.message('status')).at(-1).ready,false);
  await h.message('download');assert.equal((await h.message('status')).at(-1).ready,true);
  assetCache.set(h.root+'art/later.webp',new Response('damaged stored bytes'));
  await h.message('download');assert.equal(await(await h.fetch('art/later.webp')).text(),'ART one');
});
test('hash mismatch and unsafe manifests never advertise a complete download',async()=>{
  const h=harness();h.remote.set(h.root+'art/later.webp','wrong art');assert.equal((await h.message('download')).at(-1).error,'integrity');
  assert.equal((await h.message('status')).at(-1).ready,false);
  const m=h.release('two');m.files[0].url='../other/index.html';h.remote.set(h.root+'offline-manifest.json',JSON.stringify(m));
  assert.equal((await h.message('download')).at(-1).type,'error');assert.equal((await h.message('status')).at(-1).ready,false);
});
test('built offline manifest covers actual assets, SQL and fonts with correct integrity and size',()=>{
  const dist=path.resolve(__dirname,'..',process.env.BW_DIST||'dist'),manifest=JSON.parse(fs.readFileSync(path.join(dist,'offline-manifest.json')));
  const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
  assert.ok(html.includes('content="'+manifest.version+'"'));
  const script=html.match(/<script defer src="(vendor\/game-([a-f0-9]{64})\.js)"><\/script>/);
  assert.ok(script,'The hosted shell references the versioned game script');
  assert.equal(manifest.files.find(f=>f.url===script[1])?.sha256,script[2]);
  const runtime=fs.readFileSync(path.join(dist,script[1]),'utf8');
  assert.match(runtime,/script\.src='vendor\/sql-asm\.js'/);assert.doesNotMatch(html,/<(?:script|link)[^>]+(?:src|href)="https?:/);
  let size=0;for(const f of manifest.files){const bytes=fs.readFileSync(path.join(dist,f.url));assert.equal(hash(bytes),f.sha256,f.url);assert.equal(bytes.length,f.bytes,f.url);size+=bytes.length;}
  assert.equal(size,manifest.bytes);assert.ok(manifest.files.some(f=>/^art\/mu\/.+\.mp3$/.test(f.url)));
  const game=path.resolve(__dirname,'..');
  const sourceArt=fs.readdirSync(path.join(game,'art'),{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>path.relative(game,path.join(e.parentPath,e.name)).split(path.sep).join('/')).sort();
  // Only the historical W34 comparison set may be excluded. Pin its exact
  // path list so extending a build filter cannot silently drop new assets.
  const {characterAsset}=require('../character-package.cjs');
  const archived=sourceArt.filter(url=>!characterAsset(url));
  assert.equal(archived.length,3552);
  assert.equal(hash(archived.join('\n')),'f448744ab61a45c5e3bc50b3a726c9fd2b54531d6b6c4e6deaefd6ac73975fc3');
  const current=sourceArt.filter(characterAsset);
  const installed=fs.readdirSync(path.join(dist,'art'),{recursive:true,withFileTypes:true})
    .filter(e=>e.isFile()).map(e=>path.relative(dist,path.join(e.parentPath,e.name)).split(path.sep).join('/')).sort();
  assert.deepEqual(installed,current,'Only active art may ship');
  assert.deepEqual(manifest.files.filter(f=>f.url.startsWith('art/')).map(f=>f.url).sort(),current,'Every current art file is available offline');
  const {isRetiredArt}=require('../retired-art');
  assert.deepEqual(sourceArt.filter(isRetiredArt),[]);
  for(const url of ['art/p/DG01_1.webp','art/p/G18_1.webp','art/mount/horse.webp','art/heads/man.webp']){
    assert.equal(fs.existsSync(path.join(dist,url)),false,url);
  }
  assert.ok(manifest.files.some(f=>f.url==='vendor/fonts/IBMPlexMono-Regular.ttf'));
  assert.ok(manifest.files.some(f=>f.url==='vendor/sql-asm.js'));
  assert.ok(fs.readFileSync(path.join(dist,'vendor/sql-asm.js')).equals(fs.readFileSync(require.resolve('sql.js/dist/sql-asm.js'))));
});
