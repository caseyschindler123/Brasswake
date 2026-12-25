'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const Bounty = require('../../src/menu_bounty');
const Registry = require('../../src/menu_registry');
const NpcAppearance = require('../../src/npc_appearance');

function menu(model) {
  const calls = [];
  const provider = Bounty.create({
    read: () => model,
    route: destination => {calls.push(destination);return {status:'ok'};},
    apply: action => {calls.push(action);return {status:'ok'};}
  });
  return {provider,calls};
}

test('bounty menu registers the board, dossier, inspection and shakedown', () => {
  const {provider} = menu({});
  const registry = Registry.create();
  for (const page of provider.pages) registry.register(page);
  registry.validate();
  assert.deepEqual(registry.list().map(page => page.id),
    ['bounty.board','bounty.dossier','bounty.inspect','bounty.shakedown']);
  assert.match(registry.get('bounty.shakedown').exitPolicy.guard().reason,/answer the bandit/);
});

test('bounty filters can expose an active thief without opening a filtered-out warrant', () => {
  const {provider,calls} = menu({rows:[
    {id:204,name:'The murderer',category:'murderers'},
    {id:128,name:'The thief',category:'thieves',active:true}
  ]});
  const entry = {pageId:'bounty.board',section:'active'};
  assert.deepEqual(provider.view(entry).rows.map(row => row.label),['The thief']);
  assert.equal(provider.dispatch('bounty.review','204',entry).status,'rejected');
  assert.equal(provider.dispatch('bounty.review','128',entry).status,'ok');
  assert.deepEqual(calls,[{type:'push',pageId:'bounty.dossier',params:{warrantId:'128'}}]);
});

test('partial payment uses the quoted revision and cannot reuse a stale control', () => {
  const offer = {id:'bounty.offer',target:'darius',revision:2,label:'Offer 50 gold (50% chance)'};
  const {provider,calls} = menu({actions:[offer],gold:50});
  const entry = {pageId:'bounty.shakedown'};
  const control = provider.view(entry).dock.actions[0];
  assert.equal(control.label,offer.label);
  offer.revision = 3;
  assert.equal(provider.dispatch(control.id,control.targetId,entry).status,'rejected');
  assert.equal(calls.length,0);
  assert.equal(provider.dispatch(control.id,provider.view(entry).dock.actions[0].targetId,entry).status,'ok');
  assert.equal(calls[0].revision,3);
});

test('a migrated adventurer retains their appearance after respawning', () => {
  const actor = {kind:'adventurer',name:'Bess Reed',r:1,adventurer:{id:2,life:4,region:1}};
  const before = NpcAppearance.describe(actor);
  actor.adventurer = {...actor.adventurer,life:5,identityLife:4};
  assert.deepEqual(NpcAppearance.describe(actor),before);
  assert.ok(NpcAppearance.describe({kind:'townwatch',name:'Watch guard',r:1}));
});
