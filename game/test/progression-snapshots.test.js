'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Saves = require('../src/progression_snapshots');

function storage(raw) {
  const store = new Map([[Saves.DEVICE_KEY,raw]]);
  return {getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)};
}
test('a new bundle preserves three original generations while normal autosaves leave history alone',()=>{
  const device=storage('{"original":1}');
  for (let i=1;i<=5;i++){
    const before=device.getItem(Saves.DEVICE_KEY);
    Saves.protect(device,before,String(i).repeat(64),1000+i);
    assert.equal(Saves.history(device).copies[0].raw,before);
    const current=JSON.stringify({original:i+1});
    device.setItem(Saves.DEVICE_KEY,current);
    Saves.protect(device,current,String(i).repeat(64),2000+i);
    assert.equal(Saves.history(device).copies[0].raw,before);
  }
  assert.deepEqual(Saves.history(device).copies.map(c=>JSON.parse(c.raw).original),[5,4,3]);
});
test('historical export preserves actor, slot and world before the ordinary upgrade and restore',()=>{
  const {fixtureAccount,fixtureCharacter}=require('./browser/progression-fixture');
  const account=fixtureAccount();
  account.world=1;
  for (const [i,name] of ['Original World','Recovered World'].entries()){
    account.worlds[i].slots[0]=fixtureCharacter({name,v:9});
    account.worlds[i].cur=account.worlds[i].main=0;
  }
  const raw=JSON.stringify(account);
  const device=storage(raw);
  Saves.protect(device,raw,'a'.repeat(64));
  const file=Buffer.from(Saves.history(device).copies[0].raw).toString('base64');
  const restored=Saves.accountFrom(JSON.parse(Buffer.from(file,'base64').toString()));
  assert.equal(restored.world,1);
  assert.equal(restored.worlds[1].slots[0].name,'Recovered World');
  assert.equal(restored.worlds[0].slots[0].name,'Original World');
  assert.equal(device.getItem(Saves.DEVICE_KEY),raw);
});
test('blocked, dropped, corrupt and competing history writes fail before replacing the current account',()=>{
  for(const mode of ['quota','drop','corrupt','race','stale']){
    const device=storage('original'), put=device.setItem;
    if (mode==='corrupt') put(Saves.DEVICE_KEY+'.before-update','{');
    device.setItem=(key,value)=>{
      if (mode==='quota') throw Error('quota');
      if (mode==='drop') return;
      put(key,value);
      if (mode==='race') put(Saves.DEVICE_KEY,'other tab');
    };
    assert.throws(()=>Saves.protect(device,mode==='stale'?'someone else':'original','a'.repeat(64)));
    assert.equal(device.getItem(Saves.DEVICE_KEY),mode==='race'?'other tab':'original');
  }
});
test('an interrupted update can resume without losing or duplicating the protected copy',()=>{
  const device=storage('original');
  Saves.protect(device,'original','a'.repeat(64));
  Saves.protect(device,'original','a'.repeat(64));
  assert.deepEqual(Saves.history(device).copies.map(c=>c.raw),['original']);
});

test('two dirty descendants of the same acknowledged snapshot require explicit selection', () => {
  const base = { id: 'verified-base-1', json: 'saved' };
  const left = { id: 'local-device-2', json: 'spent one item' };
  const right = { id: 'remote-device-2', json: 'sent item to alt' };
  assert.equal(Saves.transition({ local: left, remote: right, baseId: base.id }), 'conflict');
  assert.equal(Saves.transition({ local: left, remote: base, baseId: base.id }), 'upload');
  assert.equal(Saves.transition({ local: base, remote: Saves.descendant(right, base), baseId: base.id }), 'download');
  assert.equal(Saves.transition({ local: right, remote: right, baseId: base.id }), 'same');
  assert.equal(Saves.transition({ local: left, remote: null, baseId: base.id }), 'conflict');
});

test('a writer that verified before a racing sibling still detects divergence on its next read', () => {
  const base = { id: 'shared-base-01', json: 'before' };
  const left = Saves.descendant({ id: 'saved-device-a', json: 'claimed on A' }, base);
  const right = Saves.descendant({ id: 'saved-device-b', json: 'claimed on B' }, base);
  let cloudHead = base;
  const aRead = cloudHead;
  const bRead = cloudHead;
  const retained = new Map();
  retained.set(left.id, left); cloudHead = left;
  assert.equal(cloudHead.id,left.id);
  retained.set(right.id, right); cloudHead = right;
  assert.equal(cloudHead.id,right.id);
  assert.equal(aRead.id,bRead.id);
  assert.equal(Saves.transition({local: left, remote: cloudHead, baseId:left.id}), 'conflict');
  assert.deepEqual([retained.get(left.id).json, retained.get(right.id).json], ['claimed on A','claimed on B']);
});

test('only progression-era accounts enter the current snapshot reader',()=>{
  assert.equal(Saves.accountFrom({v:9,worlds:[]}),null);
  assert.equal(Saves.accountFrom({v:10,era:0}),null);
  assert.equal(Saves.accountFrom({v:10,era:1,worlds:[]}),null);
});
