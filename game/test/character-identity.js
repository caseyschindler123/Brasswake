'use strict';
const assert = require('node:assert/strict');
const api = require('../src/character_identity');
const roster = require('../src/character_roster');
const npc = require('../src/npc_appearance');
const named = name => api.resolve(npc.describe({name,kind:'guide',r:1}) || {combo:1},{name});
const registered = new Set();
for(const [id,row] of Object.entries(roster)){
  const look = api.resolve({combo:1},{castId:id,name:row[0]});
  if (row[16]) {assert.notEqual(look.id,id);continue;}
  assert.equal(look.id,id);
  assert.equal(look.sex,row[1]);
  assert.equal(look.shade,row[2]);
  assert.equal(look.cut,row[3]);
  assert.equal(look.build,row[12]);
  assert.equal(look.height,row[13]);
  assert.deepEqual([look.dye,look.trim],[row[5],row[6] || null]);
  if (look.named) registered.add(look.named);
}
assert.equal(Object.keys(roster).length,795);
assert.equal(registered.size,20);
assert.equal(named('Tamsin').named,'tamsin');
assert.equal(named('Reid Wagner').cut,'shaggy');
assert.equal(named('Sorrel Ashby').shade,'dark');
assert.equal(named('Tad Mossop').shade,'light');
assert.equal(named('Nessa Ward').shade,'dark');
assert.equal(named('Hale Verity').id,null);
assert.equal(named('Ilva Thorne').id,null);
assert.equal(named('The Council').id,'person/the-council');
assert.equal(named('Ysolt Karn').right,null);
assert.equal(named('Lew Cattail').right,null);
assert.equal(named('Tamsin the Tinker').id,null);
assert.equal(api.resolve({combo:1},{fieldId:'reid',r:7}).named,'reid-wagner');
assert.equal(api.resolve({combo:1},{kind:'npc',r:7,name:'Watch runner',venueId:'civic-7'}).sex,'w');
for (const [id,sex] of [['capital-patron-0-0','w'],['capital-patron-9-5','m']]){
  const e = {id,name:'Kes Ashford',kind:'venuefolk',r:8,venueId:'casino-8'};
  const look = api.resolve({combo:1},e);
  assert.equal(look.sex,sex);
  assert.equal(look.id,'extra/'+id);
  assert.deepEqual(api.resolve({combo:1},{...e,x:100,y:22,r:1}),look);
}
assert.equal(api.resolve({combo:1},{adventurer:{id:0,life:1,name:'Nell Reed'}}).id,null);
for(const name of ['Tamsin','Reid Wagner','Sorrel Ashby']){
  const at = r => api.resolve(npc.describe({name,r,kind:'guide'}),{name,r,kind:'guide'});
  assert.deepEqual(at(1),at(7));
}
assert.equal(api.resolve({combo:1,skin:0}).shade,'light');
assert.equal(api.resolve({combo:6,skin:3}).shade,'dark');
assert.equal(api.resolve({combo:6,hairstyle:'ponytail'}).cut,'gathered');
assert.equal(api.resolve({combo:10,armorGear:'armor-knights-plate'}).suit,'knight');
assert.equal(api.item({slot:'armor',equipment:{baseName:'Knight’s Plate'}}),'gear/armor-knight');
assert.equal(api.resolve({combo:1,gear:{weapon:'w14'}},{name:'Tamsin'}).right,'gear/w14');
assert.equal(api.resolve({combo:1,gear:{weapon:null}},{name:'Sorrel Ashby'}).right,null);
assert.equal(api.resolve({combo:1,wpn:24}).left,'gear/off-book');
assert.equal(api.resolve({combo:1,wpn:24}).right,null);
assert.equal(api.resolve({combo:1,gear:{head:'head-2'},armorGear:'ensemble-raised-hood'}).hat,'head-3');
assert.equal(api.resolve({combo:1,gear:{relic:'dojo-8'}}).hat,'dojo-8');
assert.equal(api.resolve({combo:1,gear:{head:'head-2',relic:'dojo-8'}}).hat,'steel');
assert.equal(api.resolve({combo:1},{species:'l31',kind:'guard'}).left,'gear/shield-wooden');
assert.equal(api.resolve({combo:1},{name:'Lew Cattail',training:true}).right,'gear/w8');
assert.equal(api.resolve({combo:1},{id:'extra/8/folk/world/dockworker/2',r:8,name:'Dockworker',kind:'folk'}).id,null);
const duplicate={name:'Dockworker',kind:'folk',r:8};
for (const [combo,shade] of [[1,'light'],[6,'dark']]) {
  const look=api.resolve({combo,skinTone:shade},duplicate);
  assert.equal(look.id,null);
  assert.equal(look.role,'extra/8/folk/world/dockworker');
  assert.equal(look.suit,'work');
  assert.equal(look.shade,shade);
  assert.equal(look.sex,combo>5?'w':'m');
}
assert.equal(api.resolve({combo:1},{name:'Floor Manager',kind:'casino',r:6}).id,'extra/6/casino/casino-6/croupier');
assert.equal(api.resolve({combo:1},{name:'Poker room schedule',kind:'capitalpoker'}).suit,'embroidered');
assert.equal(api.resolve({combo:1,wpn:1,wkind:'sword'},{name:'Reid Wagner',npcLook:{wpn:-1}}).right,'gear/w1');
console.log('795 casting rows, 20 named turns, archive, travel, encounter, equipment and legacy profiles passed.');
