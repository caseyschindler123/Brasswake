'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const {createHash} = require('node:crypto');

const scope = 'http://localhost/Brasswake/';
const path = file => scope + file;
const digest = text => createHash('sha256').update(text).digest('hex');
const worker = readFileSync(require.resolve('../../src/service-worker.js'), 'utf8');

// Execute the actual worker events with tiny deterministic releases. Network
// and CacheStorage are fakes here; the full installed bundle is a browser case.
function fixture() {
  const buckets = new Map(), listeners = {}, faults = {};
  const caches = {
    has: id => buckets.has(id), delete: id => buckets.delete(id),
    keys: () => [...buckets.keys()],
    open(id) {
      if (!buckets.has(id)) buckets.set(id, new Map());
      const entries = buckets.get(id);
      return {
        keys: () => [...entries.keys()].map(url => ({url})),
        match(url) {
          if (url===path('__offline_active') && faults.cold) {
            faults.cold=false;
            throw Error('storage not ready');
          }
          return entries.get(url)?.clone();
        },
        delete: url => entries.delete(url),
        put(url, response) {
          if (url === faults.full) throw new DOMException('Full', 'QuotaExceededError');
          entries.set(url, response.clone());
        }
      };
    }
  };
  let network = new Map();
  function publish(release, icon=release) {
    const data = {'index.html':'shell ' + release, 'vendor/sql-asm.js':'engine ' + release, 'art/icon.webp':icon};
    const files = Object.entries(data).map(([url, text]) => ({url, bytes:text.length, sha256:digest(text)}));
    const manifest = {version:digest(release), files, bytes:files.reduce((n,f) => n+f.bytes, 0)};
    network = new Map(Object.entries(data).map(([url,text]) => [path(url),text]));
    network.set(path('offline-manifest.json'), JSON.stringify(manifest));
    network.set(path('release.json'), JSON.stringify({commit:'a'.repeat(40),htmlSha256:digest(data['index.html'])}));
    return manifest.version;
  }
  const calls = [], connection = {};
  const self = {
    navigator: {connection},
    registration: {scope}, clients: {matchAll: () => [{id:'old'}, {id:'new'}]},
    addEventListener(type, fn) {listeners[type] = fn;}
  };
  function fetch(request, options) {
    const raw = String(request.url ?? request);
    const url = raw.split('?')[0];
    calls.push(raw);
    if (faults.respond) {
      const response = faults.respond(raw,options,network);
      if (response) return response;
    }
    if (url === path('offline-manifest.json') && calls.filter(v=>v===url).length===2 && faults.supersede)
      publish(faults.supersede);
    if (faults.offline || !network.has(url) || faults.drop === url) throw Error('network down');
    return new Response(faults.bad === url ? 'wrong!' : network.get(url));
  }
  vm.runInNewContext(worker, {self, caches, fetch, URL, AbortController, Response, Headers, crypto, setTimeout, clearTimeout});
  async function command(type, version, options={}) {
    const sent = [];
    let work;
    listeners.message({source:{id:'new',url:scope}, data:{type,version,...options},
      ports:[{postMessage: message => sent.push(message)}], waitUntil: p => {work = p;}});
    await work;
    return sent.at(-1);
  }
  function request(id, file, mode, signal) {
    let response;
    listeners.fetch({clientId:id, resultingClientId:id,
      request:{url:path(file),method:'GET',mode,signal}, respondWith: p => {response=p;}});
    return response;
  }
  const read = async (id,file='') => (await request(id,file,file?'cors':'navigate')).text();
  const navigate = (file='',signal) => request('new',file,'navigate',signal);
  return {buckets, faults, publish, command, read, calls, connection, navigate};
}

test('Online recovery bypasses stale history and validates the current HTML before running it', async () => {
  const {publish, navigate, faults, calls, buckets}=fixture();
  publish('B');
  faults.respond=(url,options)=>{
    // Bare fetch(event.request) may revive a three-day-old HTML and runtime.
    if(options?.cache!=='no-store'||!new URL(url).search)return new Response('shell A');
    if(new URL(url).pathname.endsWith('/index.html'))return new Response('shell B',
      {headers:{'Content-Encoding':'gzip','Content-Length':'123','Content-Type':'text/html'}});
  };
  for(const route of ['', 'index.html', '?refresh=123', 'index.html?practice=menu']){
    const response=await navigate(route);
    assert.equal(await response.text(),'shell B');
    assert.equal(response.headers.get('Content-Encoding'),null);
    assert.equal(response.headers.get('Cache-Control'),'no-store');
  }
  assert.equal(new Set(calls).size,8);
  assert.equal(calls.filter(url=>url.startsWith(path('release.json?'))).length,4);
  assert.ok(!calls.some(url=>/practice|refresh/.test(url)));
  assert.ok(![...buckets.values()].some(bucket=>bucket.has(path('__offline_active'))));
  for(const file of ['?visual_test=1','index.html?visual_test','release.json','other.html'])
    assert.equal(navigate(file),undefined);
});

test('A rollout can resolve on one fresh retry. An unverifiable shell never executes',async()=>{
  const {publish, navigate, faults, calls}=fixture();
  publish('B');
  let old=true;
  faults.respond=url=>{
    if(old&&url.startsWith(path('index.html?'))){old=false;return new Response('shell A');}
  };
  assert.equal(await (await navigate()).text(),'shell B');
  assert.equal(new Set(calls).size,4);
  for(const [file,body,status] of [
    ['index.html','shell A',200],['index.html','<script>bad()</script>',404],
    ['release.json','{',200],['release.json',JSON.stringify({commit:'bad',htmlSha256:digest('shell B')}),200],
    ['release.json','redirect',302]
  ]){
    calls.length=0;
    faults.respond=url=>url.startsWith(path(file+'?'))&&new Response(body,{status});
    const response=await navigate();
    assert.equal(response.status,status===404?404:503);
    assert.equal(response.headers.get('Cache-Control'),'no-store');
    const text=await response.text();
    assert.match(text,/Try again/);
    assert.doesNotMatch(text,/script|shell [AB]/i);
    assert.ok(calls.length<=4);
  }
});

test('Canceled online launches abort pending work without recovering a different release',async()=>{
  const {publish, navigate, faults, calls}=fixture();
  publish('B');
  const control=new AbortController();
  control.abort();
  await assert.rejects(navigate('',control.signal),{name:'AbortError'});
  assert.equal(calls.length,0);
  const pending=new AbortController();
  faults.respond=(_,options)=>new Promise((resolve,reject)=>{
    options.signal.addEventListener('abort',()=>reject(options.signal.reason));
    queueMicrotask(()=>pending.abort());
  });
  await assert.rejects(navigate('',pending.signal),{name:'AbortError'});
  assert.equal(calls.length,2);
});

test('Only transport failure can reopen a verified pack after a cold storage failure', async()=>{
  const {publish, command, navigate, read, calls, faults}=fixture();
  const a=publish('A');
  await command('download',a);
  publish('B');
  calls.length=0;
  assert.equal(await (await navigate('?refresh=1')).text(),'shell A');
  assert.deepEqual(calls,[],'a verified offline launch needs no online receipt');
  faults.cold=true;
  faults.offline=true;
  assert.equal(await (await navigate()).text(),'shell A');
  assert.equal(await read('new','vendor/sql-asm.js'),'engine A');
  faults.offline=false;
  faults.cold=true;
  faults.bad=path('index.html');
  assert.equal((await navigate()).status,503);
  delete faults.bad;
  faults.cold=true;
  faults.respond=url=>url.startsWith(path('index.html?'))&&new Response('error',{status:502});
  assert.equal((await navigate()).status,502);
  assert.equal(await read('new'),'shell A','failed checks keep the installed pack');
});

test('Automatic preparation requires a complete installation and reuses only intact bytes', async () => {
  const {buckets, publish, command, read, calls, faults} = fixture();
  const a = publish('A', 'same');
  assert.equal((await command('prepare', a)).ready, false);
  assert.deepEqual(calls, [], 'no initial download');
  await command('download', a);
  assert.equal(await read('old'), 'shell A');
  const icon = path('art/icon.webp');
  const b = publish('B', 'same');
  faults.drop = icon;
  calls.length = 0;
  assert.equal((await command('prepare', a)).version, b);
  assert.ok(!calls.includes(icon), 'unchanged art must not use the network');
  assert.equal(await read('old','vendor/sql-asm.js'), 'engine A');
  assert.equal(await read('new'), 'shell B');
  assert.equal(await read('new','art/icon.webp'), 'same');
  const active = [...buckets.entries()].find(([name])=>name.endsWith(b))[1];
  active.set(icon, new Response('fake'));
  const c = publish('C', 'same');
  assert.equal((await command('prepare', b)).error, 'download');
  assert.equal(await read('new'), 'shell B', 'interruption keeps the active pointer');
  delete faults.drop;
  calls.length = 0;
  assert.equal((await command('prepare', b)).version, c);
  assert.deepEqual(calls,[path('offline-manifest.json'),icon,path('offline-manifest.json')], 'reuse verified partial files on resume');
  assert.equal(await read('new'), 'shell C');
  assert.equal(await read('new','art/icon.webp'), 'same');
  assert.equal(await read('old','vendor/sql-asm.js'), 'engine A');
});

test('Concurrent auto checks share one transfer, reject a superseded release and later retire its partial files', async () => {
  const {buckets, calls, faults, publish, command, read}=fixture();
  const a=publish('A');
  await command('download',a);
  const b=publish('B');
  calls.length=0;
  faults.supersede='C';
  const jobs=await Promise.all([command('prepare',a,{expected:b}),command('prepare',a,{expected:b})]);
  assert.deepEqual(jobs.map(r=>r.error),['integrity','integrity']);
  assert.equal(calls.filter(v=>v===path('index.html')).length,1);
  assert.equal(calls.filter(v=>v===path('offline-manifest.json')).length,2);
  assert.equal(await read('old'),'shell A');
  assert.equal((await command('prepare',a,{expected:b})).error,'integrity');
  assert.equal(await read('new'),'shell A');
  const partial=[...buckets.keys()].find(name=>name.endsWith(b));
  assert.ok(partial);
  delete faults.supersede;
  assert.equal((await command('prepare',a)).version,digest('C'));
  assert.equal(buckets.has(partial),false);
  assert.equal(await read('new'),'shell C');
  assert.equal(await read('old','vendor/sql-asm.js'),'engine A');
});

test('Installed legacy clients migrate on their existing status check without a forced reload', async () => {
  const {publish, command, read, connection} = fixture();
  const a = publish('A');
  await command('download', a);
  assert.equal(await read('old'), 'shell A');
  publish('B');
  connection.saveData = true;
  assert.equal((await command('status', a)).version, a);
  assert.equal(await read('new'), 'shell A');
  connection.saveData = false;
  assert.equal((await command('status', a)).version, a);
  assert.equal(await read('new'), 'shell B');
  assert.equal(await read('old','vendor/sql-asm.js'), 'engine A');
});

test('Automatic preparation defers large transfers, cellular and slow links, manual download remains available', async () => {
  const {publish, command, connection, calls, read} = fixture();
  const a = publish('A');
  await command('download', a);
  const b = publish('B', 'x'.repeat(32*1024*1024));
  calls.length = 0;
  for (const [key,value] of [['type','cellular'], ['effectiveType','3g'], ['saveData',true]]) {
    connection[key] = value;
    assert.equal((await command('prepare', a)).deferred, true);
    delete connection[key];
  }
  assert.deepEqual(calls, []);
  assert.equal((await command('prepare', a)).deferred, true);
  assert.deepEqual(calls,[path('offline-manifest.json')]);
  assert.equal(await read('new'), 'shell A');
  connection.saveData = true;
  assert.equal((await command('download', a)).version, b);
  assert.equal(await read('new'), 'shell B');
});

test('Worker keeps the previous offline release through interruption, integrity failure and quota exhaustion', async () => {
  const {faults, publish, command, read} = fixture();
  const a = publish('A');
  assert.equal((await command('download')).version, a);
  assert.equal(await read('old'), 'shell A');
  const b = publish('B');
  for (const [fault, reason] of [['drop','download'], ['bad','integrity'], ['full','quota']]) {
    faults[fault] = path('vendor/sql-asm.js');
    assert.equal((await command('download')).error, reason);
    delete faults[fault];
    faults.offline = true;
    assert.equal((await command('status')).version, a);
    assert.equal(await read('old'), 'shell A');
    assert.equal(await read('old', 'vendor/sql-asm.js'), 'engine A');
    faults.offline = false;
  }
  const results = await Promise.all([command('download'), command('download')]);
  assert.deepEqual(results.map(r => r.version), [b, b]);
  faults.offline = true;
  assert.equal(await read('new'), 'shell B');
  assert.equal(await read('new', 'vendor/sql-asm.js'), 'engine B');
  assert.equal(await read('old', 'vendor/sql-asm.js'), 'engine A');
});

test('Offline navigation rejects a corrupted shell and an incomplete pack after installation', async () => {
  const {buckets, faults, publish, command, read} = fixture();
  publish('A');
  await command('download');
  const active = [...buckets.values()].find(bucket => bucket.has(path('index.html')));
  active.set(path('index.html'), new Response('shell X'));
  faults.offline = true;
  await assert.rejects(read('new'), /network down/);
  faults.offline = false;
  assert.equal((await command('download')).type, 'done');
  faults.offline = true;
  assert.equal(await read('new'), 'shell A');
  active.delete(path('art/icon.webp'));
  assert.equal((await command('status')).ready, false);
  await assert.rejects(read('new'), /network down/);
});
