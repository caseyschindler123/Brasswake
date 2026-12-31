'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const Law = require('../../src/criminal_law');
const road = {scene:'surface'};
const player = {id:'p:one',life:0,role:'player',level:4};
const bandit = {id:'n:133',life:0,role:'bandit',level:61};
const traveler = id => ({id:'n:'+id,life:0,role:'adventurer',level:30});
const murderer = {id:'n:150',life:0,role:'murderer',level:70};

test('a quiet street skips the pursuit scan, while outstanding demands still respect pursuit',()=>{
  const src=require('node:fs').readFileSync(require.resolve('../../src/game.js'),'utf8');
  const law=Law.fresh();
  let scans=0,chasing=true,reads=0;
  const resume=require('node:vm').runInNewContext(src.slice(src.indexOf('  function resumeHumanDemand'),
    src.indexOf('  function humanCombatTick'))+'\nresumeHumanDemand',{
    F:null,activePursuit:()=>{scans++;return chasing;},registeredMenus:{current:()=>null},
    openingPresentation:()=>false,humanLaw:()=>law,humanRef:()=>{reads++;return player;},CriminalLaw:Law
  });
  resume();
  assert.equal(scans,0);
  law.demands.push({bandit,victim:traveler(2)});
  resume();
  assert.equal(scans,1);
  assert.equal(reads,0);
  chasing=false;
  resume();
  assert.equal(scans,2);
  assert.equal(reads,1);
});

test('deliberate attack and safe floors recheck legality before aggression', () => {
  const state=Law.fresh(), victim=traveler(1);
  assert.equal(Law.commit(state,player,victim,road),null);
  assert.equal(Law.commit(state,player,victim,{...road,confirmed:true,protected:true}),null);
  const strike=Law.commit(state,player,victim,{...road,confirmed:true});
  assert.equal(Law.status(state,player),'criminal');
  assert.equal(Law.eligibility(state,victim,player,road).lawful,true);
  assert.equal(Law.eligibility(state,traveler(2),{...player,level:10},road).lawful,false);
  assert.equal(Law.eligibility(state,traveler(2),player,road).reason,'murder-floor');
  Law.settleDeath(state,victim,{attacker:player,sourceId:strike.id});
  Law.settleDeath(state,victim,{attacker:player,sourceId:strike.id});
  assert.equal(state.people[player.id].lifetime,1);
});

test('level 10 is the first level at risk from criminal attacks and shakedowns', () => {
  for (const target of [player,traveler(1)]) for (const level of [9,10,11]) {
    const victim={...target,level};
    for (const attacker of [{...player,id:'p:attacker'},murderer]) {
      const state=Law.fresh();
      const strike=Law.commit(state,attacker,victim,{...road,confirmed:true});
      if (level===9) {
        assert.equal(strike,null);
        assert.deepEqual(state,Law.fresh());
      } else {
        assert.equal(strike.crime,'attack');
        assert.equal(Law.settleDeath(state,victim,{attacker,sourceId:strike.id}).murder,true);
      }
    }
    const state=Law.fresh(), deal=Law.shakedown(state,bandit,victim,road,0,.9);
    if (level===9) {
      assert.equal(deal,null);
      assert.deepEqual(state,Law.fresh());
    } else {
      assert.ok(deal);
      assert.equal(Law.answer(state,bandit,victim,deal.id,'refuse',50,road).result,'fight');
    }
  }
});

test('protection keeps theft, genuine self-defense and current-life bounty combat legal as before', () => {
  const state=Law.fresh(), innocent={...traveler(1),level:9};
  const theft=Law.commit(state,player,innocent,{...road,confirmed:true,crime:'theft'});
  assert.equal(theft.crime,'theft');
  assert.equal(Law.commit(state,player,innocent,{...road,confirmed:true}),null,'The thief cannot escalate to an attack.');
  const defense=Law.commit(state,innocent,player,road);
  assert.equal(defense.crime,'');
  assert.equal(Law.settleDeath(state,player,{attacker:innocent,sourceId:defense.id}).murder,false);

  const wanted={id:'n:128',life:0,role:'thief',level:4};
  const warrant=Law.propertyCrime(state,wanted,90);
  assert.equal(Law.commit(state,player,wanted,{...road,confirmed:true}),null);
  const claim=Law.commit(state,player,wanted,{...road,warrant:true});
  assert.equal(Law.settleDeath(state,wanted,{attacker:player,sourceId:claim.id,claimId:warrant.id,eligibleClaim:true}).reward,warrant.amount);
});

test('old incidents and saved quotes cannot harm or charge a protected life', () => {
  const old=Law.fresh(), eligible={...player,level:10}, protectedPlayer={...player,level:9}, bystander=traveler(4);
  const attack=Law.commit(old,murderer,eligible,road);
  const demand=Law.shakedown(old,bandit,eligible,road,0,.9);
  const others=Law.shakedown(old,bandit,bystander,road,0,.9);
  const state=Law.normalize(JSON.parse(JSON.stringify(old)));
  const before=structuredClone(state);
  assert.equal(Law.eligibility(state,murderer,protectedPlayer,road).ok,false);
  assert.deepEqual(Law.settleDeath(state,protectedPlayer,{attacker:murderer,sourceId:attack.id}),{murder:false,reward:0});
  assert.equal(Law.nextDemand(state,protectedPlayer),undefined);
  assert.equal(Law.pendingDemand(state,protectedPlayer,demand.id),undefined);
  for(const choice of ['pay','refuse','flee','attack'])
    assert.equal(Law.answer(state,bandit,protectedPlayer,demand.id,choice,50,road),null);
  assert.deepEqual(state,before);
  assert.equal(Law.nextDemand(state,eligible).id,demand.id);
  assert.equal(Law.pendingDemand(state,eligible,demand.id).id,demand.id);
  for (const badId of [undefined,null,String(demand.id),others.id,demand.id+.5,999]) {
    assert.equal(Law.pendingDemand(state,eligible,badId),undefined);
    assert.equal(Law.answer(state,bandit,eligible,badId,'pay',50,road),null);
  }
  assert.deepEqual(state,before);
  Law.tick(state,1,protectedPlayer);
  assert.equal(Law.nextDemand(state,eligible),undefined);
  assert.equal(Law.nextDemand(state,bystander).id,others.id);
  assert.equal(Law.incident(state,bandit,protectedPlayer,road.scene),undefined);
  assert.equal(Law.warrantFor(state,bandit),null);
  assert.equal(Law.status(state,protectedPlayer),'innocent');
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
