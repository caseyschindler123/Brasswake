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
        match: url => entries.get(url)?.clone(),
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
    return manifest.version;
  }
  const calls = [], connection = {};
  const self = {
    navigator: {connection},
    registration: {scope}, clients: {matchAll: () => [{id:'old'}, {id:'new'}]},
    addEventListener(type, fn) {listeners[type] = fn;}
  };
  function fetch(request) {
    const url = request.url ?? request;
    calls.push(url);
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
  async function read(id, file = '') {
    let response;
    listeners.fetch({clientId:id, resultingClientId:id,
      request:{url:path(file),method:'GET',mode:file?'cors':'navigate'}, respondWith: p => {response=p;}});
    return (await response).text();
  }
  return {buckets, faults, publish, command, read, calls, connection};
}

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
