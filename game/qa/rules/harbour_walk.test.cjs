'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Weapon=require('../../src/inventory/starter_weapon');
const Walk=require('../../src/story/harbour_walk');
const FirstDay=require('../../src/story/first_day');
const Inventory=require('../../src/profession_inventory');
const Load=require('../../src/carry_load');
const Equipment=require('../../src/equipment_rules');
const Housing=require('../../src/world/housing_furnishings');
const fresh=(path='warrior',uid='sailor')=>({uid,path,inv:[],eq:{},gold:0,bank:{gold:0,items:[]},carryVersion:1});
const gear=(id,w='swords')=>({id,w,slot:'weapon',v:1,name:'Longsword',tier:1,stats:{dmg:10}});
const restored=actor=>JSON.parse(JSON.stringify(actor));

test('the guide takes a legal side approach or waits at a closed crossing',()=>{
  const {route}=require('../../src/player/companion');
  const ground=(x,y)=>x>=0&&x<=1&&y>=0&&y<=1;
  const railing=(x,y,nx,ny)=>y!==0||ny!==0;
  assert.deepEqual(route([0,0],[2,0],ground,20,1,railing),[[0,1],[1,1],[1,0]]);
  assert.deepEqual(route([0,0],[2,0],ground,20,1,()=>false),[]);
});

test('a guide takes the bridge ramp instead of turning from the underpass onto the deck',()=>{
  const {route}=require('../../src/player/companion');
  // The two middle tiles can be reached at ground level or on the bridge.
  const span={ends:[2,32]};
  const map={w:10,bridgePassages:new Map([[12,span],[22,span]])};
  const free=(x,y)=>x>=0&&x<=5&&y>=0&&y<=3;
  const clear=(x,y,nx,ny)=>y===ny || x===0 || x===2;
  const forward=route([2,0],[5,1],free,100,0,clear,map);
  assert.deepEqual(forward,[[1,0],[0,0],[0,1],[1,1],[2,1],[3,1],[4,1],[5,1]]);
  const back=route([5,1],[2,0],free,100,0,clear,map);
  assert.deepEqual(back,[[4,1],[3,1],[2,1],[1,1],[0,1],[0,0],[1,0],[2,0]]);
  assert.deepEqual(route([2,0],[5,1],(x,y)=>x>0&&free(x,y),100,0,clear,map),[]);
});

test('the issued weapon alone stays bound through swaps, death and storage for all starts',()=>{
  for(const uid of ['main','second']) for(const [path,w] of [
    ['warrior','swords'],['warrior','archery'],['thief','fencing'],['mage','magery'],['crafter','swords']
  ]) {
    const actor=fresh(path,uid);
    Inventory.normalize(actor,0);
    const original=Weapon.bind(actor,gear('issued',w),'creation');
    const other=gear('same',w);
    actor.inv.push(original,other);
    actor.eq.weapon=other.id;
    assert.ok(Weapon.matches(actor,original) && original.bound && original.bless);
    assert.ok(!Weapon.matches(actor,other));
    assert.equal(Weapon.matches(fresh(path,'another'),original),false);
    assert.equal(Load.drop(actor,'inv:issued',1,{map:'ground',x:1,y:2},0),false);
    assert.equal(Inventory.quote({actor,worldId:0},{kind:'consume',ref:{store:'inv',id:'issued'},count:1}).ok,false);
    assert.equal(Housing.take(actor,{store:'inv',key:'issued'},1),null);
    assert.equal(Equipment.enchantQuote(original,'power',{circle:8,gold:5000,mats:{1:100}}).reason,'starter');
    actor.bank.items.push(actor.inv.shift());
    const save=restored(actor);
    Weapon.migrate(save,0);
    assert.equal(save.inv.length,1);
    assert.equal(save.bank.items[0].id,original.id);
    assert.equal(save.bank.gold,0);
    assert.deepEqual(Weapon.choices(save),[]);
  }
});

test('axe and mace starter receipts use the actual discipline and keep legacy owners bound',()=>{
  for(const [skill,v] of [['swords',0],['axes',3],['maces',5]]) {
    const actor=fresh();
    actor.startingDiscipline=skill;
    assert.equal(Weapon.starterVariant(skill),v);
    const original={...gear('issued'),v};
    assert.equal(Weapon.claim(actor,{...gear('other'),v:v?0:3}),false);
    assert.equal(Weapon.claim(actor,original),true);
    assert.equal(actor.starterWeapon.skill,skill);
    assert.equal(actor.startingDiscipline,skill);
    actor.starterWeapon.skill='swords';
    Weapon.migrate(actor,0);
    assert.equal(actor.starterWeapon.skill,skill);
    assert.ok(Weapon.matches(actor,original));
    assert.deepEqual(Weapon.choices(actor),[]);
  }
});

test('verified originals can return from either remains format once, leaving other loot and upgrades alone',()=>{
  for(const modern of [true,false]) {
    const actor=fresh();
    actor.prologue={named:true};
    actor.firstDay={version:1,oldWeapon:'issued',stage:'sell',saleDirections:true};
    const original={...gear('issued'),stats:{dmg:25},was:'weapon',ins:1};
    const other=gear('same');
    const body=actor.remains={until:123,loot:{gold:11,items:[other]}};
    if (modern) body.profession={owner:actor.uid,worldId:0,entries:[
      {id:1,ref:{store:'inv',id:'issued'},count:1,item:original},{id:2,ref:{store:'gold'},count:20}
    ]};
    else body.loot.items.push(original);
    Weapon.migrate(actor,0);
    Weapon.migrate(actor,0);
    assert.deepEqual(actor.inv,[original]);
    assert.equal(original.ins,undefined);
    assert.equal(original.stats.dmg,25);
    assert.equal(body.until,123);
    assert.deepEqual(body.loot,{gold:11,items:[other]});
    if (modern) assert.deepEqual(body.profession.entries.map(e=>e.id),[2]);
    actor.gd=7;
    assert.equal(FirstDay.conversation(actor,null,{pilgrimage:true}).action,'introduction');
    assert.equal(FirstDay.step(actor),'introduction');
    assert.deepEqual(actor.inv,[original]);
  }
});

test('unproven and lost weapons allow one free claim, without binding a lookalike',()=>{
  for(const path of ['warrior','mage','crafter','thief']){
    const actor=fresh(path);
    actor.inv.push(gear('lookalike'));
    actor.eq.weapon='lookalike';
    actor.firstDay={version:1,oldWeapon:'lookalike'};
    actor.remains={until:500,loot:{gold:7}};
    Weapon.migrate(actor,0);
    assert.equal(actor.inv[0].bless,undefined);
    const options=Weapon.choices(actor);
    assert.equal(options.length,path==='warrior'?6:1);
    assert.equal(Weapon.claim(actor,gear('bad','fishing')),false);
    assert.ok(Weapon.claim(actor,gear('replacement',options[0])));
    assert.equal(actor.eq.weapon,'lookalike');
    assert.equal(actor.gold,0);
    assert.equal(actor.remains.loot.gold,7);
    assert.equal(Weapon.claim(restored(actor),gear('repeat',options[0])),false);
  }
});

test('a tour can pause or end without buying, but the old save-gold reply cannot advance it',()=>{
  for (const join of [false,true]) {
    const actor=fresh();
    assert.ok(Walk.begin(actor,join));
    assert.ok(!Walk.begin(actor,true));
    assert.ok(!Walk.arrive(actor,'armorer'));
    assert.equal(actor.gold,0);
    if (!join) {assert.equal(Walk.current(actor),null);continue;}
    assert.ok(Walk.action('pause')(actor));
    assert.ok(!Walk.arrive(actor,'fishmonger'));
    Walk.action('resume')(actor);
    for(const row of Walk.stops.slice(0,5)) assert.ok(Walk.arrive(actor,row.role));
    assert.equal(actor.gold,10);
    const saved=restored(actor);
    assert.ok(!Walk.arrive(saved,'armorer'));
    assert.equal(saved.gold,10);
    assert.equal(Walk.action('save')(saved),false);
    assert.equal(Walk.onward(saved),false);
    assert.equal(Walk.current(saved).role,'armorer');
    saved.gold=0;
    assert.equal(Walk.action('shop')(saved),false);
    assert.ok(Walk.action('pause')(saved));
    assert.equal(Walk.counter(saved,{tradeTown:1,tradeRole:'armorer'}),false);
    assert.ok(Walk.action('alone')(saved));
    assert.equal(Walk.current(saved),null);
    assert.ok(Walk.handoff(saved));
    assert.ok(!Walk.handoff(saved));
    assert.equal(Walk.current(saved),null);
  }
});

test('only the Armorer receipt and the exact equipped pair advance the glove lesson',()=>{
  const actor=fresh();
  actor.gold=76;
  Walk.begin(actor,true);
  for(const row of Walk.stops.slice(0,5)) Walk.arrive(actor,row.role);
  assert.doesNotMatch(Walk.advice(actor),/rope/);
  actor.pilgrimage={campaign:{deckPassed:true}};
  assert.match(Walk.advice(actor),/Edda bought me my first sailing boots.*Armorer for 8 gold/);
  const e={tradeTown:1,tradeRole:'armorer'};
  const item={id:'bought',slot:'hands'},other={...item,id:'already-owned'};
  actor.inv.push(item,other);
  assert.ok(!Walk.purchase(actor,e,item,9,'basic-gloves'));
  assert.ok(!Walk.purchase(actor,{...e,tradeTown:2},item,8,'basic-gloves'));
  assert.ok(!Walk.purchase(actor,e,{id:'missing',slot:'hands'},8,'basic-gloves'));
  actor.gold-=8;
  assert.ok(!Walk.purchase(actor,e,item,8,'other-gloves'));
  assert.ok(Walk.purchase(actor,e,item,8,'basic-gloves'));
  assert.equal(actor.gold,78);
  const saved=restored(actor);
  assert.ok(!Walk.purchase(saved,e,other,8,'basic-gloves'));
  saved.eq.hands=other.id;
  assert.ok(!Walk.equip(saved,other,1,4));
  saved.eq.hands=item.id;
  assert.ok(Walk.equip(saved,item,1,3));
  assert.ok(!Walk.equip(saved,item,1,3));
  assert.match(Walk.advice(saved,item,true),/1 → 3/);
  assert.ok(Walk.onward(saved));
  for(const row of Walk.stops.slice(5)) assert.ok(Walk.arrive(saved,row.role));
  assert.equal(saved.walkAshore.skipped,false);
  assert.equal(saved.walkAshore.handoff,true);
});

test('pausing does not discard real purchases or repeat a gift for a missing pair',()=>{
  const actor=fresh(), e={tradeTown:1,tradeRole:'armorer'}, {id,price}=Walk.gloves();
  Walk.begin(actor,true);
  for(const row of Walk.stops.slice(0,5)) Walk.arrive(actor,row.role);
  assert.ok(Walk.action('pause')(actor));
  actor.inv.push({id:'first',slot:'hands'});
  assert.ok(Walk.purchase(actor,e,actor.inv[0],price,id));
  actor.eq.hands='first';
  assert.ok(Walk.equip(actor,actor.inv[0],0,2));
  const saved=restored(actor);
  saved.inv=[{id:'second',slot:'hands'}];
  saved.eq.hands=null;
  assert.ok(Walk.action('resume')(saved));
  assert.equal(Walk.arrive(saved,'armorer'),false);
  assert.equal(Walk.onward(saved),false);
  assert.ok(Walk.purchase(saved,e,saved.inv[0],price,id));
  assert.equal(saved.walkAshore.equipped,undefined);
  saved.eq.hands='second';
  assert.ok(Walk.equip(saved,saved.inv[0],0,2));
  assert.ok(Walk.onward(saved));
  assert.equal(saved.gold,actor.gold);
});

test('existing gloves avoid a duplicate grant and still require the intended hands slot',()=>{
  for(const worn of [false,true]) {
    const actor=fresh();
    actor.inv.push({id:'mine',slot:'hands',name:Walk.gloves().name});
    if(worn)actor.eq.hands='mine';
    Walk.begin(actor,true);
    for(const row of Walk.stops.slice(0,5)) Walk.arrive(actor,row.role);
    assert.equal(actor.gold,0);
    assert.equal(actor.walkAshore.purchase.id,'mine');
    if(!worn){
      assert.equal(Walk.onward(actor),false);
      actor.eq.hands='mine';
      assert.ok(Walk.equip(actor,actor.inv[0],1,3));
    }
    assert.ok(Walk.onward(actor));
    assert.equal(Walk.current(actor).role,'provisioner');
    assert.equal(Walk.current({...actor,uid:'another'}),null);
  }
});

test('an earlier Reid lesson unlocks the farewell without tracking a departed NPC or requiring a sale',()=>{
  for(const stage of ['introduction','meet','activity','sell']){
    const actor={...fresh(),gd:7,firstDay:{stage,version:1},reidLessons:{v:1,fishing:true}};
    assert.equal(FirstDay.step(actor),'farewell');
    assert.equal(FirstDay.conversation(actor).action,'farewell');
    assert.ok(FirstDay.finishGuide(actor));
    assert.equal(FirstDay.finishGuide(actor),false);
    assert.equal(actor.trackedTask,undefined);
  }
});

test('a paused post-monastery guide releases the campaign and resumes the saved step once',()=>{
  for(const path of ['warrior','mage','thief','crafter']){
    const actor=fresh(path);
    Object.assign(actor,{gd:15,tut:3,firstDay:{version:1,stage:'done',guideOffered:true}});
    assert.ok(FirstDay.acceptGuide(actor,4));
    assert.equal(FirstDay.acceptGuide(actor,4),false);
    actor.firstDay.gulls=2;
    actor.firstDay.directions=true;
    assert.ok(FirstDay.pauseGuide(actor,15));
    assert.equal(FirstDay.pauseGuide(actor,15),false);
    const next=restored(actor);
    assert.equal(next.gd,15);
    assert.equal(next.trackedTask,undefined);
    assert.equal(FirstDay.conversation(next),null);
    assert.ok(FirstDay.acceptGuide(next,4));
    assert.equal(next.firstDay.gulls,2);
    assert.equal(next.gd,4);
    assert.equal(next.firstDay.directions,true);
    assert.equal(FirstDay.conversation(next),null);
  }
});
