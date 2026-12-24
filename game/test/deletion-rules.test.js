const {test}=require('node:test'),assert=require('node:assert/strict');
const Worlds=require('../src/character_worlds'),Delete=require('../src/deletion_rules');
const fixture=()=>{const a=Worlds.fresh();for(let i=0;i<3;i++){a.worlds[i].slots[0]={name:'Ada',inv:[{id:'keepsake'}]};a.worlds[i].cur=a.worlds[i].main=0;a.worlds[i].homes=[{id:'home'+i}];}return a;};
test('character requires both distinct confirmations and the exact typed name',()=>{const a=fixture(),first=Delete.begin(a,'character',0);assert.equal(Delete.commit(first,a,'Ada',Worlds.freshWorld),false);const second=Delete.advance(first,a);assert.equal(Delete.commit(second,a,'DELETE',Worlds.freshWorld),false);assert.equal(Delete.commit(second,a,'Ada',Worlds.freshWorld),true);assert.equal(a.slots[0],null);assert.equal(a.main,-1);assert.equal(a.cur,-1);assert.equal(a.homes[0].id,'home0');assert.equal(a.worlds[1].slots[0].name,'Ada');assert.equal(Delete.commit(second,a,'Ada',Worlds.freshWorld),false);});
test('world deletion clears only the selected fixed household',()=>{const a=fixture();a.world=1;const untouched=JSON.stringify(a.worlds[0]),ticket=Delete.advance(Delete.begin(a,'world'),a);assert.equal(Delete.commit(ticket,a,'DELETE WORLD 1',Worlds.freshWorld),false);assert.equal(Delete.commit(ticket,a,'DELETE WORLD 2',Worlds.freshWorld),true);assert.equal(a.worlds.length,3);assert.ok(a.worlds[1].slots.every(c=>c===null));assert.deepEqual(a.worlds[1].homes,[]);assert.equal(JSON.stringify(a.worlds[0]),untouched);assert.equal(a.worlds[2].slots[0].name,'Ada');});
test('switching worlds, replacing account or target invalidates pending deletion',()=>{for(const mutation of [a=>{a.world=1;},a=>{a.worlds[0].slots[0]={name:'Ada'};},a=>{a.worlds[0]=Worlds.freshWorld();}]){const a=fixture(),ticket=Delete.advance(Delete.begin(a,'character',0),a);mutation(a);assert.equal(Delete.commit(ticket,a,'Ada',Worlds.freshWorld),false);}const a=fixture(),ticket=Delete.advance(Delete.begin(a,'world'),a);assert.equal(Delete.commit(ticket,Worlds.normalize(JSON.parse(JSON.stringify(a))),'DELETE WORLD 1',Worlds.freshWorld),false);});

test('deleting a secondary slot preserves same-name characters in every other slot and world', () => {
  const account = Worlds.fresh();
  for (const [wi, world] of account.worlds.entries()) {
    for (let i = 0; i < world.slots.length; i++) {
      world.slots[i] = {name: 'Ada', uid: 'hero-' + wi + '-' + i, gold: 10 * wi + i};
    }
    world.main = 0;
    world.cur = 3;
    world.homes = [{id: 'house-' + wi}];
  }
  account.world = 1;
  const expected = JSON.parse(JSON.stringify(account));
  expected.worlds[1].slots[3] = null;
  expected.worlds[1].cur = -1;
  const ticket = Delete.advance(Delete.begin(account, 'character', 3), account);
  assert.equal(Delete.commit(ticket, account, 'Ada', Worlds.freshWorld), true);
  assert.deepEqual(JSON.parse(JSON.stringify(account)), expected);
  assert.equal(Delete.commit(ticket, account, 'Ada', Worlds.freshWorld), false);
  assert.deepEqual(JSON.parse(JSON.stringify(account)), expected);
});
