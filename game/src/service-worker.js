/* Opt-in, complete-release offline storage. Player saves never enter these caches. */
'use strict';
const ROOT = self.registration.scope;
const PREFIX = 'brasswake-offline-v1:' + new URL(ROOT).pathname + ':';
const META = PREFIX + 'meta', COMPLETE = new URL('__offline_complete__', ROOT).href;
const key = name => new URL('__offline_' + name, ROOT).href;
const versionOK = v => /^[a-f0-9]{64}$/.test(v || '');
// Bound the decoded size of new files. An offline installation is much larger.
const AUTO_BYTES = 32 * 1024 * 1024;
function constrained() {
  const link = self.navigator?.connection;
  return link?.saveData || link?.type === 'cellular' || ['slow-2g','2g','3g'].includes(link?.effectiveType);
}
let job = null;
async function read(name) { const r = await (await caches.open(META)).match(key(name)); return r ? r.json() : null; }
async function write(name, value) { await (await caches.open(META)).put(key(name), new Response(JSON.stringify(value), {headers:{'Content-Type':'application/json'}})); }
function validate(m) {
  if (!m || !versionOK(m.version) || !Array.isArray(m.files) || !m.files.length) throw new Error('manifest');
  const urls = new Set(); let bytes = 0;
  for (const f of m.files) {
    if (!/^(index\.html|manifest\.webmanifest|(?:art|vendor)\/[\w./-]+)$/.test(f.url) || f.url.split('/').includes('..') || urls.has(f.url) || !versionOK(f.sha256) || !Number.isSafeInteger(f.bytes) || f.bytes < 0) throw new Error('manifest');
    urls.add(f.url); bytes += f.bytes;
  }
  if (!urls.has('index.html') || !urls.has('vendor/sql-asm.js') || bytes !== m.bytes) throw new Error('manifest');
  return m;
}
async function complete(version) {
  if (!versionOK(version) || !(await caches.has(PREFIX + version))) return null;
  const cache = await caches.open(PREFIX + version), response = await cache.match(COMPLETE);
  if (!response) return null;
  const m = validate(await response.json()), paths = new Set((await cache.keys()).map(r => r.url));
  return m.version === version && m.files.every(f => paths.has(new URL(f.url, ROOT).href)) ? {cache, manifest:m} : null;
}
async function status(version, clientId) {
  if (clientId && versionOK(version)) await write('pin_' + clientId, version);
  const active = await read('active'), copy = await complete(active);
  return {ready:!!copy, version:copy ? active : null, bytes:copy ? copy.manifest.bytes : 0, canPrepare:true};
}
async function network(url) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 30000);
  try {
    const options = {cache:'no-store', signal:controller.signal};
    let response = await fetch(url, options);
    // A Pages edge can briefly return a gateway error for a single sound or
    // sprite in a pack. Retry that file within the original 30-second budget.
    for (const delay of [300, 1000]) {
      if (response.redirected || ![502,503,504].includes(response.status)) break;
      await response.body?.cancel();
      await new Promise(resolve => setTimeout(resolve, delay));
      response = await fetch(url, options);
    }
    if (!response.ok || response.redirected) throw new Error('network');
    const body = await response.arrayBuffer(), headers = new Headers(response.headers);
    headers.delete('Content-Encoding');
    headers.set('Content-Length', String(body.byteLength));
    return new Response(body,{status:response.status,headers});
  } finally { clearTimeout(timer); }
}
async function manifest() { return validate(await (await network(new URL('offline-manifest.json', ROOT).href)).json()); }
async function digest(buffer) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', buffer))].map(b=>b.toString(16).padStart(2,'0')).join(''); }
async function cleanup(previous) {
  const keep = new Set([await read('active'), previous]);
  const clients = await self.clients.matchAll({type:'window', includeUncontrolled:true}), live=new Set();
  for (const client of clients) {live.add(key('pin_' + client.id));keep.add(await read('pin_' + client.id));}
  const meta=await caches.open(META);
  for(const request of await meta.keys())if(request.url.startsWith(key('pin_'))&&!live.has(request.url))await meta.delete(request);
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== META && !keep.has(name.slice(PREFIX.length))) await caches.delete(name);
}
async function verified(response, file) {
  if (response?.status !== 200) return false;
  const body = await response.clone().arrayBuffer();
  return body.byteLength === file.bytes && await digest(body) === file.sha256;
}
async function download(send, automatic, expected) {
  const previous = await read('active'), installed = await complete(previous);
  const current = {type:'done', ready:!!installed, version:installed ? previous : null, bytes:installed?.manifest.bytes || 0};
  if (automatic && (!installed || constrained())) return {...current, deferred:true};
  const m = await manifest();
  if (automatic && expected && m.version !== expected) throw new Error('integrity');
  if (automatic && m.version === previous) return current;
  const reusable = new Map();
  if (installed && previous !== m.version) {
    for (const f of installed.manifest.files) reusable.set(f.url, f.sha256);
  }
  const changed = m.files.reduce((n,f) => n + (reusable.get(f.url) === f.sha256 ? 0 : f.bytes), 0);
  if (automatic && changed > AUTO_BYTES) return {...current, deferred:true};
  const cache = await caches.open(PREFIX + m.version);
  let remaining = AUTO_BYTES;
  let bytes = 0, count = 0, next = 0;
  send({type:'progress', bytes, total:m.bytes, count, files:m.files.length});
  /* Bounded concurrency; only verified full responses are retained, also on retry. */
  let failure;
  await Promise.all(Array.from({length:3}, async () => {
    while (next < m.files.length && !failure) {
      const f = m.files[next++], url = new URL(f.url, ROOT).href;
      try {
        if (!await verified(await cache.match(url), f)) {
          // Copy only reverified responses. Never remove a file from a live release.
          let response = reusable.get(f.url) === f.sha256 && await installed.cache.match(url);
          if (!await verified(response, f)) {
            if (automatic && (constrained() || f.bytes > remaining)) throw new Error('deferred');
            remaining -= f.bytes;
            response = await network(url);
            if (!await verified(response, f)) throw new Error('integrity');
          }
          await cache.put(url,response);
        }
        bytes += f.bytes; count++; send({type:'progress', bytes, total:m.bytes, count, files:m.files.length});
      } catch (e) { failure = e; }
    }
  }));
  if (failure?.message === 'deferred') return {...current, deferred:true};
  if (failure) throw failure;
  // A rollout can change while copying the pack. Keep the running release
  // if a later manifest or a competing worker already superseded this one.
  if (automatic && (await manifest()).version !== m.version) throw new Error('integrity');
  await cache.put(COMPLETE, new Response(JSON.stringify(m), {headers:{'Content-Type':'application/json'}}));
  if (!await complete(m.version)) throw new Error('storage');
  /* A single pointer changes only after the entire release is stored. */
  if (automatic && await read('active') !== previous) throw new Error('integrity');
  await write('active', m.version);
  await cleanup(previous).catch(()=>{});
  return {type:'done', ready:true, version:m.version, bytes:m.bytes};
}
async function transfer(automatic, send, expected) {
  if (!job) {
    const listeners = new Set();
    job = {listeners};
    job.promise = download(value => { for (const fn of listeners) fn(value); }, automatic, expected)
      .finally(() => {job=null;});
  }
  const current=job;
  if (send) current.listeners.add(send);
  try {
    const result=await current.promise;
    // A manual request may have joined a constrained background check.
    return !automatic && result.deferred ? transfer(false,send) : result;
  } finally { current.listeners.delete(send); }
}
self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => {
  const data=e.data || {}, port=e.ports[0];
  if (!port || !e.source || !e.source.url.startsWith(ROOT)) return;
  const send = value => { try { port.postMessage(value); } catch (_) {} };
  e.waitUntil((async () => {
    try {
      if (data.type === 'status') {
        const copy = await status(data.version, e.source.id);
        send({type:'done', ...copy});
        // Installed shells from before automatic updates only send status.
        // Keep the message event alive while staging for their next navigation.
        if (!data.canPrepare && copy.ready && versionOK(data.version)) await transfer(true).catch(()=>{});
        return;
      }
      if (data.type !== 'download' && data.type !== 'prepare') return;
      if (versionOK(data.version)) await write('pin_' + e.source.id, data.version);
      send(await transfer(data.type === 'prepare', send, data.expected));
    } catch (error) { send({type:'error', error:error.name === 'QuotaExceededError' ? 'quota' : error.message === 'integrity' ? 'integrity' : 'download'}); }
  })());
});
// Bind the shell and any new client pin to the same complete release.
async function offlineNavigation(clientId) {
  try {
    const version=await read('active'), copy=await complete(version);
    if (!copy) return;
    const index=await copy.cache.match(new URL('index.html', ROOT).href);
    if (index?.status !== 200) return;
    const file=copy.manifest.files.find(f=>f.url==='index.html');
    const body=await index.clone().arrayBuffer();
    if (body.byteLength !== file.bytes || await digest(body) !== file.sha256) return;
    if (clientId) await write('pin_' + clientId, version);
    return index;
  } catch (_) { /* Unavailable storage cannot establish a usable offline copy. */ }
}

// On recovery WebKit can resurrect an expired history response, including
// its script. Never forward that request or start the game to check its age.
// A new Response keeps the player's original route, including Practice.
function retryPage(status=503) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Brasswake</title><style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#2b1c11;color:#fff0cb;text-align:center;font:17px system-ui}
    main{padding:20px}h1{font:34px Georgia}a{display:inline-block;padding:14px 24px;background:#dbb368;color:#2b1c11;border-radius:8px}
    </style><main><h1>Brasswake</h1><p>Couldn’t verify the game. Check your connection and try again.</p>
    <a href="">Try again</a></main></html>`,{status,headers:{
      'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"
    }});
}

async function onlinePair(signal) {
  const controller=new AbortController(), stop=()=>controller.abort();
  const timer=setTimeout(stop,15000);
  signal?.addEventListener('abort',stop,{once:true});
  try {
    const nonce=crypto.getRandomValues(new Uint32Array(3)).join('-');
    async function get(file) {
      const url=new URL(file,ROOT);
      url.searchParams.set('verify',nonce);
      const response=await fetch(url.href,{cache:'no-store',redirect:'manual',signal:controller.signal});
      if(response.status!==200||response.redirected) {
        await response.body?.cancel().catch(()=>{});
        return {status:response.status};
      }
      return {response,body:await response.arrayBuffer()};
    }
    // Preserve HTTP failures even when the other request loses its connection.
    const pair=await Promise.allSettled([get('index.html'),get('release.json')]);
    const invalid=pair.find(result=>result.status==='fulfilled'&&!result.value.response);
    if(invalid)return invalid.value;
    const failed=pair.find(result=>result.status==='rejected');
    if(failed)return {failure:failed.reason};
    const [html,receipt]=pair.map(result=>result.value);
    try {
      const {commit,htmlSha256}=await new Response(receipt.body).json();
      if(typeof commit==='string'&&/^[a-f0-9]{40}$/.test(commit)&&versionOK(htmlSha256)&&await digest(html.body)===htmlSha256){
        const headers=new Headers(html.response.headers);
        headers.delete('Content-Encoding');
        headers.set('Content-Length',String(html.body.byteLength));
        headers.set('Cache-Control','no-store');
        return {response:new Response(html.body,{headers})};
      }
    } catch (_) { /* Malformed or unverifiable release. */ }
    return {};
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',stop);
  }
}

async function navigate(event) {
  const {signal}=event.request, id=event.resultingClientId;
  function checkPending() {
    if(signal?.aborted)throw signal.reason||new Error('Navigation canceled');
  }
  checkPending();
  const index=await offlineNavigation(id);
  checkPending();
  if(index)return index;
  // A rollout can replace one file between requests. Retry the pair once.
  for(let attempt=0;attempt<2;attempt++){
    const result=await onlinePair(signal);
    checkPending();
    if(result.response)return result.response;
    if('failure' in result) {
      // A cold storage failure can be transient. Only a transport failure
      // warrants a second check, never an HTTP error or an invalid receipt.
      if(attempt)return retryPage();
      const recovered=await offlineNavigation(id);
      checkPending();
      if(recovered)return recovered;
      throw result.failure;
    }
    if(result.status>=400&&result.status<500)return retryPage(result.status);
    if(attempt)return retryPage(result.status>=500?result.status:503);
  }
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), base = new URL(ROOT);
  if (e.request.method !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
  const relative = url.pathname.slice(base.pathname.length), navigation = e.request.mode === 'navigate' && (relative === '' || relative === 'index.html');
  if (!navigation && !/^(art|vendor)\//.test(relative) && relative !== 'manifest.webmanifest') return;
  /* Local diagnostic fixtures must keep their normal server responses. */
  if (url.searchParams.has('visual_test')) return;
  if (navigation) return e.respondWith(navigate(e));
  e.respondWith((async () => {
    try {
      const pin = e.clientId && await read('pin_' + e.clientId);
      const version = pin || await read('active');
      if (versionOK(version)) {
        const cache=await caches.open(PREFIX + version), response=await cache.match(new URL(relative, ROOT).href);
        if (response) return response;
      }
    } catch (_) { /* Storage access can fail even when the network is available. */ }
    return fetch(e.request);
  })());
});
