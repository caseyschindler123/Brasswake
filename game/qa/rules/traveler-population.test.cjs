'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Adventurers = require('../../src/adventurers');

test('murderer personalities apply only from level 10 up', () => {
  for (const archetype of ['honorable','duelist','opportunist','bloodthirsty','bully']) {
    const profile={level:10,archetype};
    assert.equal(Adventurers.murderChance(profile,9),0,archetype);
    assert.ok(Adventurers.murderChance(profile,10)>0,archetype);
    assert.ok(Adventurers.murderChance(profile,11)>0,archetype);
  }
});

test('the roster has 216 distinct people and the 48 murderer levels', () => {
  const profiles=Adventurers.normalize(null,1).people.map(Adventurers.describe);
  const counts={};
  for(const profile of profiles)counts[profile.role]=(counts[profile.role]||0)+1;
  assert.deepEqual(counts,{adventurer:128,thief:16,bandit:16,murderer:48,hunter:8});
  assert.equal(new Set(profiles.map(profile=>profile.name)).size,216);
  const murderers=profiles.filter(profile=>profile.role==='murderer');
  assert.ok(murderers.every(profile=>profile.homeSite==='blackwake'));
  const bands=[10,20,30,40,50,60,69,70].map((high,i,levels)=>
    murderers.filter(profile=>profile.level<=high&&profile.level>(levels[i-1]||0)).length);
  assert.deepEqual(bands,[3,5,7,9,9,7,5,3]);
  for(const name of ['The Red Widow','Garrick Vane','Rook Tanner','Silas Crow'])
    assert.ok(murderers.some(profile=>profile.name===name),name);
});

test('a legacy traveler keeps their name and bank through migration and respawn', () => {
  const legacy=Adventurers.fresh(17,2,7);
  delete legacy.identityLife;
  Object.assign(legacy,{purse:83,bank:705,bag:[{key:'hide',n:5}],at:[9,10],stored:{meat:10}});
  const expected=Adventurers.describe(legacy);
  const people=[];
  people[17]=legacy;
  const current=Adventurers.normalize({v:1,clock:9,people},2).people[17];
  assert.deepEqual(Adventurers.describe(current),expected);
  assert.equal(current.identityLife,7);
  assert.ok(Adventurers.die(current,true));
  assert.equal(Adventurers.die(current,true),false);
  assert.equal(current.wait,600);
  assert.equal(Adventurers.remains(current).gold,83);
  assert.equal(current.purse,0);
  Adventurers.updateRemains(current,{gold:23});
  people[17]=current;
  const restored=Adventurers.normalize({v:2,clock:10,people},2).people[17];
  assert.equal(Adventurers.remains(restored).gold,23);
  const returned=Adventurers.respawn(restored);
  assert.equal(returned.life,8);
  assert.equal(returned.identityLife,7);
  assert.equal(returned.bank,705);
  assert.deepEqual(returned.stored,{meat:10});
  assert.equal(returned.purse,0);
  assert.deepEqual(returned.bag,[]);
  assert.deepEqual(Adventurers.describe(returned),expected);
});

test('a witness retains only three valid firsthand leads across normalization', () => {
  const roster=Adventurers.normalize(null,3);
  const witness=roster.people[0];
  witness.witnessMemory=Array.from({length:5},(_,index)=>({id:index+1,target:{id:'n:'+index,life:3},
    at:150+index,region:1,place:'Bilge Vaults, Floor 2',detail:'seen'}));
  witness.witnessMemory.push({id:8,target:{id:'n:4',life:-1}});
  const saved=Adventurers.normalize(roster,3).people[0];
  assert.deepEqual(saved.witnessMemory.map(entry=>entry.id),[3,4,5]);
  assert.ok(saved.witnessMemory.every(entry=>entry.place==='Bilge Vaults, Floor 2'));
});

test('a weighted outing draw respects category boundaries and removes duplicate sites', () => {
  const candidates=['dungeon','dungeon','field','dungeon','dungeon'].map((kind,index)=>
    [{kind,destination:index+1,floor:1}]);
  for(const [roll,destination] of [[0,1],[.3999,1],[.4001,2],[.6501,3],[.8501,4],[.9901,5]])
    assert.equal(Adventurers.chooseDestination(candidates,roll).destination,destination);
  assert.deepEqual(Adventurers.chooseDestination([[],candidates[0],[],candidates[0],[]],.99),candidates[0][0]);
  assert.equal(Adventurers.chooseDestination([[],[],[],[],[]],.5),null);
});

test('criminal admission enforces ceilings and cooldown while allowing safe passage', () => {
  const roster=Adventurers.normalize(null,3);
  const first=roster.people[160],second=roster.people[161],thief=roster.people[128];
  const safe=Adventurers.scene(1,0),beginner=Adventurers.scene(1,1),other=Adventurers.scene(1,2);
  first.scene=beginner;
  assert.ok(Adventurers.canEnter(roster,second,safe));
  assert.equal(Adventurers.canEnter(roster,second,beginner),false);
  assert.equal(Adventurers.canEnter(roster,thief,other),false);
  Adventurers.recordExit(roster,first,beginner);
  first.scene=0;
  assert.equal(Adventurers.canEnter(roster,second,beginner),false);
  roster.clock=90;
  assert.ok(Adventurers.canEnter(roster,second,beginner));
  const endgame=Adventurers.scene(8,0);
  first.scene=endgame;
  second.scene=endgame+1;
  assert.ok(Adventurers.canEnter(roster,thief,endgame+2));
  thief.scene=endgame+2;
  assert.equal(Adventurers.canEnter(roster,roster.people[129],endgame+3),false);
});

test('honor exclusions and retreat thresholds take effect at boundary levels', () => {
  const profiles=Adventurers.normalize(null,1).people.map(Adventurers.describe);
  const widow=profiles.find(profile=>profile.name==='The Red Widow');
  assert.equal(Adventurers.murderChance(widow,54),0);
  assert.equal(Adventurers.murderChance(widow,55),.05);
  assert.equal(Adventurers.murderChance(widow,70),.65);
  const adventurer={level:35,disposition:'pragmatic'};
  assert.deepEqual([20,21,30,31,39,40,49,50].map(level=>Adventurers.fightThreshold(adventurer,level)),
    [.1,.2,.2,.3,.3,.5,.5,1]);
  assert.equal(Adventurers.rescueChance('cowardly'),0);
});
