'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const Law = require('../../src/criminal_law');
const road = {scene:'surface'};
const player = {id:'p:one',life:0,role:'player',level:4};
const bandit = {id:'n:133',life:0,role:'bandit',level:61};
const traveler = id => ({id:'n:'+id,life:0,role:'adventurer',level:30});
const murderer = {id:'n:150',life:0,role:'murderer',level:70};

test('deliberate attack and safe floors recheck legality before aggression', () => {
  const state=Law.fresh(), victim=traveler(1);
  assert.equal(Law.commit(state,player,victim,road),null);
  assert.equal(Law.commit(state,player,victim,{...road,confirmed:true,protected:true}),null);
  const strike=Law.commit(state,player,victim,{...road,confirmed:true});
  assert.equal(Law.status(state,player),'criminal');
  assert.equal(Law.eligibility(state,victim,player,road).lawful,true);
  assert.equal(Law.eligibility(state,traveler(2),player,road).lawful,false);
  Law.settleDeath(state,victim,{attacker:player,sourceId:strike.id});
  Law.settleDeath(state,victim,{attacker:player,sourceId:strike.id});
  assert.equal(state.people[player.id].lifetime,1);
});

test('rescue slots and rights bind to the incident, floor and life', () => {
  const state=Law.fresh(), victim=traveler(1), helpers=[2,3,4].map(traveler);
  Law.commit(state,murderer,victim,road);
  assert.equal(Law.joinDefense(state,helpers[0],murderer,victim,road),true);
  assert.equal(Law.joinDefense(state,helpers[1],murderer,victim,road),true);
  assert.equal(Law.joinDefense(state,helpers[2],murderer,victim,road),false);
  assert.equal(Law.joinDefense(state,player,murderer,victim,road),true);
  assert.equal(Law.joinDefense(state,player,murderer,{...victim,life:1},road),false);
});

test('redemption uses the acting character and preserves history', () => {
  const state=Law.fresh();
  for(let i=0;i<5;i++){
    const victim=traveler(i);
    const blow=Law.commit(state,player,victim,{...road,confirmed:true});
    Law.settleDeath(state,victim,{attacker:player,sourceId:blow.id});
  }
  for(let i=0;i<120;i++)Law.tick(state,60,{...player,id:'p:two'});
  assert.equal(Law.status(state,player),'murderer');
  for(let i=0;i<119;i++)Law.tick(state,60,player);
  Law.tick(state,59,player);
  assert.equal(Law.status(state,player),'murderer');
  Law.tick(state,1,player);
  assert.equal(Law.status(state,player),'wanted');
  assert.equal(state.people[player.id].lifetime,5);
});

test('historical warrants issue once and do not fabricate current leads', () => {
  const state=Law.fresh(), second={...murderer,id:'n:151'};
  Law.initialWarrants(state,[traveler(1),murderer,second]);
  const first=Law.warrantFor(state,murderer);
  assert.equal(first.amount,15000);
  assert.equal(Law.warrantFor(state,second),null);
  const restored=Law.normalize(structuredClone(state));
  Law.initialWarrants(restored,[second]);
  assert.deepEqual(Law.warrantFor(restored,murderer),first);
  assert.equal(Law.warrantFor(restored,second),null);
  assert.deepEqual(restored.sightings,[]);
  assert.deepEqual(restored.reports,[]);
});

test('one funded bounty settles once and does not fund a replacement life', () => {
  const state=Law.fresh();
  for(let i=0;i<41;i++){
    const victim=traveler(i);
    const blow=Law.commit(state,murderer,victim,road);
    Law.settleDeath(state,victim,{attacker:murderer,sourceId:blow.id});
  }
  const w=Law.warrantFor(state,murderer);
  assert.equal(w.amount,45000);
  assert.equal(Law.warrantFor(state,{...murderer,life:1}),null);
  const attack=Law.commit(state,player,murderer,road);
  const before=Law.normalize(structuredClone(state));
  const uncredited=Law.settleDeath(before,murderer,{attacker:player,eligibleClaim:true,claimId:w.id});
  assert.equal(uncredited.reward,0,'A selected warrant cannot pay for an unrelated death.');
  const stale=Law.settleDeath(state,{...murderer,life:1},{attacker:player,sourceId:attack.id,eligibleClaim:true,claimId:w.id});
  assert.equal(stale.reward,0);
  assert.deepEqual(Law.settleDeath(state,murderer,{attacker:player,sourceId:attack.id,eligibleClaim:true,claimId:w.id}),
    {murder:false,reward:45000,retired:w.id});
  assert.equal(Law.settleDeath(state,murderer,{attacker:player,eligibleClaim:true,claimId:w.id}).reward,0);
});

test('shakedown demand uses victim level and the saved short-offer roll', () => {
  assert.equal(Law.demandAmount(player.level,1),5);
  assert.equal(Law.demandAmount(31,0),100);
  const victim={...player,level:31};
  for (const [offered,roll,wants] of [[100,.99,'paid'],[80,.79,'paid'],[80,.8,'fight'],
    [50,.49,'paid'],[50,.5,'fight'],[0,0,'fight']]) {
    const seeded=Law.fresh();
    const deal=Law.shakedown(seeded,bandit,victim,road,0,roll);
    const state=Law.normalize(JSON.parse(JSON.stringify(seeded)));
    assert.equal(deal.amount,100);
    assert.deepEqual(Law.answer(state,bandit,victim,deal.id,'pay',offered,road),
      {result:wants,gold:wants==='paid'?offered:0});
    assert.equal(Law.answer(state,bandit,victim,deal.id,'pay',100,road),null);
    assert.equal(Law.shakedown(state,bandit,victim,road,0,0),null);
  }
});
