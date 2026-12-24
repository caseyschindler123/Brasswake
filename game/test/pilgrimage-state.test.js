'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const Worlds = require('../src/character_worlds');
const Snapshots = require('../src/progression_snapshots');
const State = require('../src/pilgrimage_state');
const Deletion = require('../src/deletion_rules');
const {execFileSync} = require('node:child_process');
const vm = require('node:vm');
const rules = Object.fromEntries(['campaign','competition','expeditions'].map(id => [id,{
  normalize: raw => raw || {v:1}, normalizeWorld: raw => raw || {v:1}
}]));
function roster() {
  const account = Worlds.fresh();
  account.worlds.forEach((world,index) => {
    world.cur = world.main = 0;
    world.slots = world.slots.map((_,i) => ({
      uid:'person-'+index+'-'+i, name:'Pat', progression:{era:1}, gold:120, inv:[{id:'i'+i}]
    }));
  });
  return account;
}
const json = o => JSON.parse(JSON.stringify(o));
function fixture() {
  const account = State.migrate(roster(),rules), actor = account.slots[0];
  const owner = {account, actor}, saved = [];
  const options = {
    ticket: State.prepare(account,actor,'win',{region:1}), current:()=>owner,
    project:s=>({...s}), now:()=>55,
    stage({player,shared,personal},ticket) {
      player.gold += 10;
      personal.campaign.pending = ticket.outcomeId;
      shared.expeditions.author = player.uid;
      return {ok:true};
    },
    write:raw=>saved.push(JSON.parse(raw))
  };
  return {account,actor,owner,options,saved};
}

test('all fifteen characters round trip without sharing personal records or moving inventory',()=>{
  const account = roster(), original = json(account);
  State.migrate(account,rules);
  for (const [index,world] of account.worlds.entries()) {
    world.pilgrimage.expeditions.mark = index;
    for (const [i,s] of world.slots.entries()) {
      s.pilgrimage.campaign.pending = s.uid;
      assert.deepEqual(s.inv,original.worlds[index].slots[i].inv);
    }
  }
  const second = State.migrate(Worlds.normalize(Snapshots.accountFrom(json(account))),rules);
  assert.deepEqual(json(second),json(account));
});
test('the verified prior reader preserves additive world and character data',()=>{
  const {account,options} = fixture();
  assert.ok(State.commit(options).ok);
  const old = execFileSync('git',['show','b39a0ae9:game/src/character_worlds.js'],{encoding:'utf8'});
  const reader = vm.runInNewContext(old+'\nCharacterWorlds',{require:require('node:module').createRequire(require.resolve('../src/character_worlds'))});
  const reopened = Worlds.normalize(Snapshots.accountFrom(json(reader.normalize(json(account)))));
  assert.deepEqual(json(reopened),json(account));
});
test('unknown versions, duplicate owners and records in a different world fail before import',()=>{
  for (const corrupt of [
    w=>w.pilgrimage.v++, w=>w.pilgrimage.competition.v++,
    w=>w.slots[0].pilgrimage.expeditions.owner='wrong',
    w=>w.slots[0].pilgrimage.campaign.v++,
    w=>w.slots[0].pilgrimage.competition.latest={entrantId:'other'},
    w=>w.slots[0].pilgrimage.campaign.slips={'M-09':{eventId:'unverified'}}, w=>w.slots[1].pilgrimage.worldId++,
    w=>w.slots[1].pilgrimage.uid='another', w=>delete w.pilgrimage,
    w=>{w.slots[1]=json(w.slots[0]);}
  ]) {
    const {account} = fixture();
    corrupt(account.worlds[0]);
    assert.equal(Snapshots.accountFrom(json(account)),null);
  }
});
test('a failed write leaves the original bytes and reward available, retry and replay settle once',()=>{
  const {options,account,actor,saved} = fixture(), before = json(account);
  const failure = State.commit({...options,write(){throw Error('quota');}});
  assert.equal(failure.reason,'write');
  assert.deepEqual(json(account),before);
  assert.ok(State.commit(options).ok);
  assert.equal(saved.length,1);
  assert.deepEqual(json(account),saved[0]);
  assert.equal(actor.gold,130);
  assert.equal(actor.pilgrimage.campaign.pending,'win');
  assert.equal(account.worlds[0].pilgrimage.expeditions.author,actor.uid);
  assert.equal(State.commit(options).reason,'stale');
  assert.equal(saved.length,1);
});
test('recheck after staging rejects switching, replacing, deleting and stale sessions',()=>{
  for(const change of [
    ({account})=>Worlds.select(account,1), ({account})=>account.cur=1,
    ({account})=>account.slots[0].uid='replacement', ({owner})=>owner.actor={...owner.actor},
    ({account})=>account.worlds[0]=Worlds.freshWorld(), ({owner})=>owner.account=Worlds.normalize(json(owner.account))
  ]) {
    const f = fixture();
    const result = State.commit({...f.options,stage(draft,ticket) {
      change(f);
      return f.options.stage(draft,ticket);
    }});
    assert.equal(result.reason,'stale');
    assert.equal(f.saved.length,0);
    assert.equal(f.actor.gold,120);
  }
});
test('deleting the author keeps household credit, reusing a slot leaves the new character independent',()=>{
  const {options,account,actor} = fixture();
  assert.ok(State.commit(options).ok);
  const ticket = Deletion.advance(Deletion.begin(account,'character',0),account);
  assert.ok(Deletion.commit(ticket,account,'Pat',Worlds.freshWorld));
  const replacement = {uid:'new',progression:{era:1}};
  account.slots[0]=replacement;
  State.migrate(account,rules);
  assert.equal(account.main,-1);
  assert.equal(replacement.pilgrimage.campaign.pending,undefined);
  assert.equal(account.worlds[0].pilgrimage.expeditions.author,actor.uid);
});
