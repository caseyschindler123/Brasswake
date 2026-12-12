const { test } = require('node:test');
const assert = require('node:assert/strict');
globalThis.World = require('../src/world');
const Content = require('../src/quests'), Dungeons = require('../src/dungeons');
const Loot = require('../src/creature_loot');
const enemy = (tpl, extra = {}) => ({ inst: { tpl, ...extra } });
const rich = () => ({ gold: 500, mats: { 4: 3 }, items: [{ name: 'Sword' }], scrolls: ['a4r'], sigils: 1, bless: 1, gscr: 1, pscr: [{}], runes: 1 });

test('source-specific dungeon finds have exact independent roll thresholds', () => {
  const names=new Set(), disciplines=new Set();
  for(let r=1;r<=8;r++){
    const ordinary={r,inst:{dungeon:1}}, deep={...ordinary,deepBoss:true};
    assert.equal(Loot.huntFinds(ordinary,()=>1/500).length,0);
    const [keepsake]=Loot.huntFinds(ordinary,()=>1/500-Number.EPSILON);
    assert.equal(keepsake.kind,'keepsake');
    assert.equal(keepsake.region,r);
    assert.deepEqual(Loot.huntFinds(deep,()=>1/1000),[]);
    const draws=[1/1000-Number.EPSILON,1/1000,1/10000-Number.EPSILON];
    const [weapon,trophy]=Loot.huntFinds(deep,()=>draws.shift());
    assert.equal(weapon.slot,'weapon');
    assert.equal(trophy.kind,'trophy');
    const all=Loot.huntFinds(deep,()=>0);
    assert.deepEqual(all.map(x=>x.kind),['weapon','armor','trophy']);
    disciplines.add(weapon.discipline);
    for(const result of [keepsake,...all])names.add(result.name);
    for(const ineligible of [{...ordinary,tutorial:true},{...ordinary,lieutenant:true},
      {...ordinary,storyKeeper:true},{r,inst:{tpl:'b501'}}])
      assert.deepEqual(Loot.huntFinds(ineligible,()=>0),[]);
  }
  assert.equal(names.size,32);
  assert.deepEqual([...disciplines].sort(),['archery','fencing','magery','swords']);
});

test('named hunting gear replaces existing magic and keeps its display name',()=>{
  const Gear=require('../src/equipment_rules');
  const find=Loot.dungeonFinds.find(x=>x.kind==='weapon'&&x.discipline==='magery');
  const item=Gear.decorate({w:'magery',slot:'weapon',name:'Staff',rarity:'epic',tier:8,stats:{dmg:40}},{
    source:'starter',baseName:'Staff',random:()=>0});
  item.equipment.enchantment={id:'embers',level:2};
  item.stats.embers=8;
  const next=Gear.namedFind(item,find);
  assert.equal(Gear.name(next),find.name);
  assert.equal(next.huntFind,find.id);
  assert.deepEqual(next.equipment.enchantment,{id:'focus',level:4});
  assert.equal(next.stats.focus,4);
  assert.equal(next.stats.embers,undefined);
});

test('every current surface, lair and dungeon species has an explicit loot profile', () => {
  for (const id of new Set([...Object.keys(Content.MONSTERS), ...Object.keys(Content.LAIRMON), ...Object.keys(Dungeons.species)])) {
    assert.ok(Object.hasOwn(Loot.profiles, id), 'Missing loot profile for ' + id);
  }
});
test('Dark Seam shades retain their material profile and roll the Veilstone on repeat defeats',()=>{
  const floor=Dungeons.build(6,3);
  const shades=floor.entities.filter(e=>e.species==='deep-seam-shade'&&e.huntDistrict==='dark-seam');
  assert.ok(shades.length>=3);
  const Progress=require('../src/dungeon_progress');
  const p=Progress.ensure({},6,'2026-12-12');
  for(const shade of shades){
    const e={...shade,inst:{dungeon:1,art:'b603'}};
    assert.deepEqual(Loot.filter(rich(),e),Loot.filter(rich(),enemy('b603')));
    assert.equal(Loot.profile(e),'material');
    const find=e.districtFind;
    assert.equal(find.name,'Dark Seam Veilstone');
    for(const now of [1000,1000+Progress.RESPAWN]){
      assert.ok(Progress.defeat(p,e,now));
      const draws=[1,1/find.rate-Number.EPSILON];
      assert.deepEqual(Loot.huntFinds(e,()=>draws.shift()),[find]);
      assert.deepEqual(Loot.huntFinds(e,()=>1/find.rate),[]);
    }
  }
  assert.equal(Loot.profile(enemy('b603')),'material');
});

test('animals never gain carried rewards, including gilded wolves and lair leaders', () => {
  for (const [id, kind] of Object.entries(Loot.profiles)) {
    if (!['meat', 'hide', 'game', 'none'].includes(kind)) continue;
    const e = enemy(id, { elite: true, lead: 1 });
    const out = Loot.filter(rich(), e, () => 0);
    assert.equal(Loot.carries(e), false, id);
    assert.equal(out.gold, 0, id); assert.deepEqual(out.items, [], id);
    assert.deepEqual(out.scrolls, [], id); assert.deepEqual(out.mats, {}, id);
    for (const key of ['sigils','bless','gscr','pscr','runes']) assert.equal(out[key], undefined, id);
  }
  assert.deepEqual(Loot.filter(rich(), enemy('b102'), () => .9), { gold:0, mats:{}, items:[], scrolls:[], meat:1 });
  assert.equal(Loot.filter(rich(), enemy('b403'), () => .9).hide, 1);
  assert.equal(Loot.filter(rich(), enemy('l24', { elite:true }), () => .9).hide, 3);
});
test('wildlife harvest matches its advertised meat, hide or empty drop', () => {
  for (const [id, [name, description]] of Object.entries(Content.MONSTERS)) {
    if (!id.startsWith('a')) continue;
    const out = Loot.filter(rich(), enemy(id), () => .9);
    assert.equal(!!out.meat, /Drops meat/.test(description), name);
    assert.equal(!!out.hide, /(?:Drops|and) a hide/.test(description), name);
  }
});
test('actual dungeon species and lair appearance take precedence over borrowed SQL templates', () => {
  const rat = { species:'d11', inst:{ tpl:'b101' } };
  const smuggler = { species:'l04', inst:{ tpl:'b102' } };
  assert.equal(Loot.profile({ species:'d21', inst:{tpl:'b201'} }), 'game');
  assert.equal(Loot.profile({ species:'k2', inst:{tpl:'b203'} }), 'material');
  assert.equal(Loot.profile(rat), 'hide'); assert.equal(Loot.carries(smuggler), true);
  assert.equal(Loot.profile(enemy('b104', { lk:'l10' })), 'none');
  assert.equal(Loot.profile({ species:'k4', inst:{tpl:'b403'} }), 'game');
  assert.equal(Loot.profile({ species:'k8', inst:{tpl:'b803'} }), 'material');
});
test('constructs yield material, carriers keep their rewards, unknown creatures fail closed', () => {
  assert.deepEqual(Loot.filter(rich(), enemy('b501')), {gold:0,mats:{4:3},items:[],scrolls:[]});
  const loot = rich(); assert.equal(Loot.filter(loot, enemy('b401')), loot);
  assert.deepEqual(Loot.filter(rich(), enemy('future')), {gold:0,mats:{},items:[],scrolls:[]});
});
test('every Circle retains an eligible source for its rare Arms page', () => {
  for (let r=1;r<=8;r++) {
    const surface = Content.BOUNTIES.some(b => b.r === r && Loot.carries(enemy(b.id)));
    const dungeon = Dungeons.get(r).floors.some((_, f) => Dungeons.build(r,f).entities.some(e => Dungeons.combatProfile(e).circle===r&&Loot.carries(e)));
    assert.ok(surface || dungeon, 'No carrier can drop the rare Arms page for Circle ' + r);
  }
});
test('ordinary hostile purse and gear rolls are independent at exact surface and dungeon thresholds',()=>{
  const roll=(dungeon,gold,gear)=>{const values=[gold,gear,.5,0,0];return Loot.hostileRoll(4,dungeon,false,()=>values.shift());};
  assert.deepEqual(roll(false,.65,.12),{gold:0,slot:null});
  assert.deepEqual(roll(false,.6499,.12),{gold:28,slot:null});
  assert.deepEqual(roll(false,.65,.1199),{gold:0,slot:'armor'});
  assert.deepEqual(roll(false,.6499,.1199),{gold:28,slot:'weapon'});
  assert.equal(roll(true,.66,.1999).slot,'armor');
  assert.equal(roll(true,.66,.2).slot,null);
  assert.equal(Dungeons.combatProfile({...enemy('b102'),agg:1}).hostile,false);
  assert.equal(Dungeons.combatProfile(enemy('b202')).hostile,true);
});
test('early Circles add two gold to the base purse without changing dungeon and elite multipliers',()=>{
  const surface=Array.from({length:8},(_,i)=>Loot.hostileRoll(i+1,false,false,()=>.5).gold);
  assert.deepEqual(surface,[12,18,22,28,34,40,46,52]);
  assert.ok(Math.abs(Loot.hostileRoll(2,true,true,()=>.5).gold-50.4)<1e-10);
});
test('seeded hostile samples match purse, gear and conditional slot rates in both environments',()=>{
  for(const dungeon of [false,true]){
    let seed=13087, gold=0, gear=0, weapons=0, both=0;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
    const trials=20000, expected=dungeon?.2:.12;
    for(let i=0;i<trials;i++){
      const result=Loot.hostileRoll(4,dungeon,false,random);
      gold+=+!!result.gold;gear+=+!!result.slot;weapons+=+(result.slot==='weapon');
      both+=+(!!result.gold&&!!result.slot);
    }
    assert.ok(Math.abs(gold/trials-.65)<.01);
    assert.ok(Math.abs(gear/trials-expected)<.01);
    assert.ok(Math.abs(both/trials-.65*expected)<.01);
    assert.ok(Math.abs(weapons/gear-.4)<.02);
  }
});
