'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Bar = require('../../src/player/quickbar');
const Inventory = require('../../src/inventory/quickbar_inventory');
const Menu = require('../../src/interface/menu_quickbar');
const Techniques = require('../../src/techniques');

test('Held shortcuts project costs, contextual odds and actual stack effects without guessing HP',()=>{
  const cut=Techniques.get('swords.cross-cut');
  assert.deepEqual(Menu.detailLines(cut),['1.7× sword damage','7 stamina']);
  assert.deepEqual(Menu.detailLines({id:'item',healing:12}),['Restores 12 HP']);
  assert.deepEqual(Menu.detailLines({id:'item',healing:true,remaining:2}),['Ready in 2.0s']);
  assert.ok(Menu.detailLines({id:'snoop',odds:'37% unnoticed'}).includes('37% unnoticed'));
  assert.ok(!Menu.detailLines({id:'snoop',reason:'Choose a traveler.'}).some(line=>line.includes('%')));
});

test('Each ability and support action maps to a unique artwork cell, never a slot-derived placeholder',()=>{
  const ids=['swords','axes','maces','fencing','archery','magery'].map(skill=>'basic.'+skill)
    .concat(Techniques.catalog.map(d=>d.id),'backstab','hide','steal','snoop','bandage','draught','recover','brace');
  assert.equal(ids.length,97);
  const seen=new Set();
  const slot={ownerDocument:{createElement:()=>({dataset:{},style:{},setAttribute(){}})},
    replaceChildren(node){this.child=node;}};
  for(const id of ids){
    const key=Menu.actionIcon(id);
    assert(Menu.paintAction(slot,key),id);
    const {style,dataset}=slot.child;
    assert.equal(dataset.actionArt,id);
    assert.match(style.backgroundImage,/ability-icons\/icons[1-4]\.webp/);
    assert.match(style.backgroundPosition,/^(0|25|50|75|100)% (0|25|50|75|100)%$/);
    const cell=style.backgroundImage+' '+style.backgroundPosition;
    assert(!seen.has(cell),'Reused icon '+id);
    seen.add(cell);
    if(id==='magery.fireball')assert.match(cell,/icons1\.webp.*100% 0%/);
    if(id==='recover')assert.match(cell,/icons4\.webp.*75% 100%/);
  }
  const before=slot.child;
  for(const id of ['unknown','constructor','__proto__','../icons1.webp',0,null]){
    assert.equal(Menu.actionIcon(id),null);
    assert(!Menu.paintAction(slot,id));
    assert.equal(slot.child,before,'Unknown keys cannot change another icon');
  }
});
const ref = (kind,id) => ({kind,id});
const cut = ref('action','swords.cross-cut'), hide = ref('skill','hide');
const tonic = ref('item','tonics'), bandage = ref('item','bandages');
const legacy = () => ({
  techniques:{v:1,learned:{'swords.cross-cut':true},equipped:[null,'swords.cross-cut','swords.cross-cut','bad'], supply:'draught'},
  offense:{technique:{remaining:11.9}},healingRecovery:{remaining:0.1},hideSlot:3,tonics:0,inv:[],eq:{}
});

test('Legacy gaps, first learned position and depleted supplies migrate once without touching clocks',()=>{
  const s=legacy();
  Bar.normalize(s);
  assert.deepEqual(s.quickbar,{v:1,slots:[null,cut,null,hide,tonic,null,null,null]});
  const restored = JSON.parse(JSON.stringify(s));
  Bar.normalize(restored);
  assert.deepEqual(restored,s);
  assert.equal(s.tonics,0);
  assert.equal(s.offense.technique.remaining,11.9);
  assert.equal(s.healingRecovery.remaining,.1);
  s.quickbar.slots.fill(null);
  Bar.normalize(s);
  assert.deepEqual(Bar.slots(s),Array(8).fill(null),'An intentional empty bar is authoritative.');
  const future={...legacy(),quickbar:{v:99,slots:[]}};
  assert.equal(Bar.normalize(future),null);
  assert.equal(future.quickbar.v,99);
  assert.equal(Bar.change(future,0,cut,()=>true),false);
});
test('A conflicting Hide never destroys the learned move. Clear one slot without compaction.',()=>{
  const s=legacy();
  s.hideSlot=1;
  Bar.normalize(s);
  assert(s.quickbar.conflict);
  assert.deepEqual(Bar.slots(s)[1],cut);
  assert(Bar.change(s,7,hide,()=>true));
  assert(!s.quickbar.conflict);
  assert(Bar.change(s,4,hide,()=>true));
  assert.deepEqual(Bar.slots(s),[null,cut,null,null,hide,null,null,tonic]);
  assert(Bar.swap(s,4,1));
  assert(Bar.change(s,1,null));
  assert.deepEqual(Bar.slots(s),[null,null,null,null,cut,null,null,tonic]);
  for(const bad of [8,Infinity,3.2,false,-1,'4'])assert.equal(Bar.change(s,bad,null),false);
  for(const bad of [ref('action','basic.magery'),ref('skill','magery'),ref('skill','stealth'),ref('item','wallet'),
    ref('skill','__proto__'),ref('item','bag'),{kind:'item',id:12}])assert.equal(Bar.change(s,7,bad,()=>true),false);
  assert.equal(Bar.change(s,7,cut,()=>false),false);
  assert.deepEqual(Bar.slots(s)[7],tonic);
  assert.equal(Bar.slots(s).length,8);
});
test('Steal, Snoop and Tame keep separate skill tiles and survive a character reload',()=>{
  const s=legacy();
  const c={shadows:false,describe:id=>({reason:id==='tame'?'Select an animal.':''}),icon:({id})=>id};
  Bar.normalize(s);
  for(const [slot,id,rank] of [[0,'steal','stealing'],[2,'snoop','snooping'],[5,'tame','taming']]){
    const tile=Menu.skill(s,id,c);
    assert.equal(Bar.skills[id],rank);
    assert.equal(tile.actions.find(a=>a.id==='bind').reason,undefined);
    assert.match(tile.actions.find(a=>a.id==='use').reason,id==='tame'?/animal/:/shadow scroll in your Bag.*Thievery Tome/);
    assert(Bar.change(s,slot,tile.binding,()=>true));
  }
  const copy=JSON.parse(JSON.stringify(s));
  Bar.normalize(copy);
  assert.deepEqual(Bar.slots(copy),Bar.slots(s));
  assert.deepEqual(Bar.slots(copy)[5],ref('skill','tame'));
  assert.equal(Bar.change(copy,7,ref('skill','wildtame'),()=>true),false);
  assert(!Bar.bound(legacy(),'skill','tame'));
  c.shadows=true;
  assert.equal(Menu.skill(s,'steal',c).actions.find(a=>a.id==='use').reason,undefined);
});
test('Loading, switching heroes, inactivity and combat entry relock. Deliberate re-editing is possible.',()=>{
  const lock=Bar.lock(), a={}, b={};
  assert(lock.locked(a,false,0));
  lock.set(a,false,100,false);
  assert(!lock.locked(a,false,60099));
  assert(lock.locked(a,false,60100));
  lock.set(a,false,61000,false);
  assert(lock.locked(a,true,61001));
  lock.set(a,true,61002,false);
  assert(!lock.locked(a,true,61003));
  assert(lock.locked(b,true,61004));
});
test('Exact weapon custody survives a temporary absence. No matching-name substitution or cross-hero inventory.',()=>{
  const s=legacy(), c={book:item=>item.book,gearIcon:item=>item.ic};
  Bar.normalize(s);
  const item={id:'one',name:'Bronze',w:'swords',slot:'weapon',ic:'sword'};
  s.inv.push(item,{...item,id:'two'});
  const target=Inventory.fromBag('gear','one');
  assert(Bar.change(s,6,target,r=>!!Inventory.resolve(s,r,c)));
  assert(Bar.bound(s,'weapon','one'));
  assert(!Bar.bound(s,'weapon','two'));
  s.inv.shift();
  Bar.normalize(s);
  assert.equal(Inventory.resolve(s,Bar.slots(s)[6],c),null);
  assert.equal(Inventory.resolve(legacy(),target,c),null);
  s.inv.push(item);
  assert.equal(Inventory.resolve(s,Bar.slots(s)[6],c).item,item);
  const book={id:'book',book:true,slot:'shield',ic:'spell'};
  s.inv.push(book);
  s.eq={shield:'book',weapon:'one'};
  assert.equal(Inventory.resolve(s,ref('weapon','book'),c).active,false);
  delete s.eq.weapon;
  assert.equal(Inventory.resolve(s,ref('weapon','book'),c).active,true);
});
test('Mushroom restrictions and catch custody follow the actual stack, including consumption, packing and refill.',()=>{
  const s=legacy(), fish={id:'pike',catchId:'landing-9'}, samples={'specimen:fungus-stag':{key:'stag',use:'Vision',name:'Stag'}};
  Object.assign(s,{meat:1,bandages:2,gscr:1,food:{fish:3},farmGoods:{'specimen:fungus-stag':1,'crop:carrot':2}});
  const c={book:()=>false,food:{meat:['Meat',5,'meat'],fish:['Fish',12,'fish'],paper:['Paper',0,'paper']},
    foodCount:id=>s.food[id]||s[id]||0,stock:()=>[fish],contents:()=>({heal:12}),
    sample:key=>samples[key],crop:key=>key,farmIcon:()=>'',restriction:()=> 'Wait',
    fishIcon:()=>'',fishName:()=> 'Pike',fishNote:()=> '4 kg'};
  const ids=Inventory.choices(s,c).map(row=>row.binding.id);
  assert.deepEqual(ids,['bandages','gscr','food/meat','food/fish','farm/specimen:fungus-stag','farm/crop:carrot','catch/landing-9']);
  assert.deepEqual(Inventory.fromBag('supplies','tonic'),tonic);
  assert.deepEqual(Inventory.fromBag('supplies','bandages'),bandage);
  assert.equal(Inventory.resolve(s,tonic,c).count,0);
  s.tonics++;
  assert.equal(Inventory.resolve(s,tonic,c).count,1);
  assert.equal(Inventory.resolve(s,Inventory.fromBag('farm','specimen:fungus-stag'),c).reason,'Wait');
  for(const flag of ['pending','boatId','consignment','packedFor']){
    fish[flag]='held';
    assert.equal(Inventory.resolve(s,ref('item','catch/landing-9'),c),null);
    delete fish[flag];
  }
  assert.equal(Inventory.resolve(s,ref('item','catch/landing-9'),c).note,'4 kg');
});
test('Fixed attacks stay out of Abilities. Rank availability survives an equipment change.',()=>{
  const s=legacy(), moves=[Techniques.get('swords.cross-cut'),Techniques.basic('swords')];
  const c={moves,shadows:false,slots:Bar.normalize(s).slots,progress:Techniques.skillProgress,icon:()=> 'sword',
    eligibility:()=>({reason:'Equip a sword.'}),town:()=> 'Town',skillName:id=>id,policy:()=>''};
  const rows=Menu.abilities(s,c);
  assert.deepEqual(rows.map(row=>row.id),[cut.id]);
  assert.deepEqual(rows[0].binding,cut);
  assert.equal(Menu.grid(rows,'known').rows.length,1);
  assert.equal(Menu.grid(rows,'available').rows.length,0);
  assert.equal(Menu.grid(rows,'locked').rows.length,1);
  assert.match(rows[0].card.reason,/Equip a sword/);
  s.sk={swords:45};
  const ready=Menu.grid(Menu.abilities(s,c),'available');
  assert.equal(ready.rows.length,1);
  assert.deepEqual(ready.rows[0].card.ranks,[{label:'swords',value:45,goal:45}]);
  assert.equal(ready.rows[0].actions.find(row=>row.id==='use').reason,'Equip a sword.');
  delete s.techniques.learned[cut.id];
  assert.equal(Menu.grid(Menu.abilities(s,c),'available').rows.length,0);
  assert.equal(Menu.grid(Menu.abilities(s,c),'all').rows.length,1);
});
