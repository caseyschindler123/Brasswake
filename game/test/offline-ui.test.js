'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const source = readFileSync(require.resolve('../src/offline'), 'utf8');

function fixture({ supported = true, current = 'release-1', remote = current } = {}) {
  const window = new EventTarget();
  const requests = [];
  const signals = [];
  let activeVersion;
  const pending = [];
  const worker = {
    postMessage(message, [port]) {
      requests.push(message.type);
      if (message.type === 'download') pending.push(port);
      else port.send({ ready: !!activeVersion, version: activeVersion, bytes: 1000000 });
    }
  };
  class MessageChannel {
    constructor() {
      this.port1 = { close() {} };
      this.port2 = { send: data => this.port1.onmessage({ data }) };
    }
  }
  const document = {
    querySelector: () => ({ content: current })
  };
  window.caches = {};
  const environment = {
    document, window, CustomEvent, URL, AbortSignal, MessageChannel, isSecureContext: supported,
    location: { href:'https://example.test/Brasswake/' },
    navigator: { serviceWorker: { register: async () => ({}), ready: Promise.resolve({ active:worker }) } },
    fetch: async () => ({ ok:true, json:async () => ({ version:remote, bytes:1000000 }) }),
    setTimeout: () => 1, clearTimeout() {}
  };
  const offline = vm.runInNewContext(source + '\nOffline;', environment);
  function listener(event) { signals.push(event.detail); }
  window.addEventListener('brasswake-offline-status', listener);
  return {
    offline, requests, signals,
    detach: () => window.removeEventListener('brasswake-offline-status', listener),
    async port() {
      await new Promise(resolve => setImmediate(resolve));
      assert.ok(pending.length, 'A download request must be posted');
      return pending.shift();
    },
    setActive(version) { activeVersion = version; }
  };
}

test('Offline status events carry the current presentation and native listeners can detach', async () => {
  const { offline, requests, signals, detach } = fixture({ supported:false });
  assert.equal(offline.status().title, 'Checking offline copy…');
  assert.equal(offline.status().disabled, true);
  await offline.refresh();
  assert.equal(offline.status().title, 'Play anywhere');
  assert.equal(offline.status().disabled, true);
  assert.equal(signals.length, 1);
  assert.deepEqual(signals[0], offline.status());
  assert.equal(Object.isFrozen(signals[0]), true);
  await offline.refresh();
  assert.equal(signals.length, 1);
  detach();
  await offline.refresh();
  assert.deepEqual(requests, []);
  assert.equal(signals.length, 1);
});

test('registered presentation observes progress and reopen while using the existing download', async () => {
  const { offline, requests, signals, detach, port, setActive } = fixture({ remote:'release-2' });
  setActive('release-1');
  await offline.refresh();
  assert.equal(offline.status().label, 'Update offline copy');
  assert.equal(offline.status().disabled, false);
  assert.equal(offline.status().bytes, 1000000);
  assert.equal(offline.status().total, 1000000);
  const task = offline.download();
  const reply = await port();
  reply.send({ type:'progress', bytes:500000, total:1000000 });
  assert.match(offline.status().note, /0\.5 MB of 1\.0 MB/);
  assert.equal(offline.status().busy, true);
  assert.equal(offline.status().disabled, true);
  assert.equal(offline.status().bytes, 500000);
  assert.deepEqual(signals.at(-1), offline.status());
  const count = signals.length;
  detach();
  reply.send({ type:'done', ready:true, version:'release-2', bytes:1000000 });
  await task;
  assert.equal(signals.length, count);
  assert.equal(offline.status().label, 'Open downloaded game');
  assert.equal(offline.status().disabled, false);
  assert.equal(offline.status().bytes, 1000000);
  assert.equal(offline.status().total, 1000000);
  assert.equal(offline.reopen(), true);
  assert.equal(offline.status().busy, false);
  assert.deepEqual(requests, ['status', 'download']);
});


test('failed update and retry publish transitions while keeping the previous verified count', async () => {
  const { offline, signals, setActive, port } = fixture({ remote:'release-2' });
  setActive('release-1');
  await offline.refresh();
  const attempt = offline.download();
  const reply = await port();
  reply.send({ type:'progress', bytes:250000, total:2000000 });
  reply.send({ type:'error', error:'quota' });
  await attempt;
  assert.equal(signals.at(-1).label, 'Retry download');
  assert.equal(offline.status().title, 'Previous offline copy is safe');
  assert.equal(offline.status().bytes, 1000000);
  assert.equal(offline.status().total, 1000000);
  const retry = offline.download();
  assert.equal(signals.at(-1).label, 'Downloading…');
  assert.equal(signals.at(-1).bytes, 0);
  (await port()).send({ type:'done', ready:true, version:'release-2', bytes:2000000 });
  await retry;
  assert.equal(signals.at(-1).bytes, 2000000);
  assert.equal(signals.at(-1).total, 2000000);
});


test('a cold status check exposes the complete current copy without starting a download', async () => {
  const { offline, requests, setActive, signals } = fixture();
  setActive('release-1');
  assert.equal(offline.status().bytes, 0);
  await offline.refresh();
  const ready = offline.status();
  assert.equal(ready.title, 'Ready for offline play');
  assert.equal(ready.show, false);
  assert.equal(ready.bytes, 1000000);
  assert.equal(ready.bytes, ready.total);
  assert.equal(signals.at(-1).bytes, ready.bytes);
  assert.deepEqual(requests, ['status']);
});
