const test = require('node:test');
const assert = require('node:assert/strict');
const Cast = require('../src/fishing_cast');
const Catalog = require('../src/fishing_catalog');
const Rewards = require('../src/fishing_rewards');
const Equipment = require('../src/equipment_rules');
const Advancement = require('../src/advancement_rewards');
const { itemRuntime } = require('./balance/engine.cjs');

const kept = { kept:true, rareRigAwarded:false, collectorOpportunity:false };
const runtime = itemRuntime({ inv:[], eq:{} }, 140067);
const expertFish = 'fish-lantern-halibut';
const candidate = (roll, seed=123, id=expertFish) =>
  ({ kind:'bite', id, day:'day-1', find:{ version:1, roll, seed } });
const landed = (roll, { rank=100, region=8, id=expertFish, seed=123 } = {}) =>
  ({ id:'world:c-fisher:cast:1', status:'landed', skill:rank, context:{region}, candidate:candidate(roll,seed,id) });
const select = (roll, options, settlement=kept) => Rewards.select(landed(roll,options),settlement,runtime.makeItem);

test('reserved find and stable item survive a real cast lifecycle and serialized reload', () => {
  const draws = [.265, .123];
  const find = Rewards.reserve(() => draws.shift());
  assert(Object.isFrozen(find));
  assert.deepEqual(find,{version:1,roll:.265,seed:Math.floor(.123 * 2**32)});
  assert.equal(draws.length,0);
  for (const bad of [NaN, Infinity, -1, 1, '0.5']) assert.equal(Rewards.reserve(() => bad),null);

  let actor = { uid:'c-fisher' };
  const reserved = Cast.reserve(actor,'world',{
    target:{x:16,y:16}, patch:{id:'area',cell:[16,16],expires:12000},
    candidate:{...candidate(.265),find}, context:{region:8,depth:'deep'}, skill:100,difficulty:8,draw:0,
  },1000,{});
  assert(reserved);
  Cast.activate(actor,'world',reserved.id,6000);
  assert.equal(Cast.resolve(actor,'world',reserved.id,{elapsed:1500,now:7500}).status,'hooked');
  actor = JSON.parse(JSON.stringify(actor));
  assert.deepEqual(Cast.get(actor,'world').candidate.find,find);
  const ended = Cast.land(actor,'world',reserved.id,{landed:true,now:11000});
  const first = Rewards.select(ended,kept,runtime.makeItem);
  assert.equal(first.id,'fish-find:' + reserved.id);
  assert.deepEqual(Rewards.select(structuredClone(ended),kept,runtime.makeItem),first);
  assert.equal(Cast.land(actor,'world',reserved.id,{landed:true,now:11001}),null);
});

test('only a kept timed hook fish without another award qualifies', () => {
  const ended = landed(.02);
  const doNotMake = () => { throw new Error('Excluded landing reached gear creation'); };
  const change = patch => ({...ended,candidate:{...ended.candidate,...patch}});
  for (const excluded of [
    null, {...ended,id:null}, {...ended,id:'not-a-cast'}, {...ended,status:'escaped'},
    {...ended,status:'break'}, {...ended,status:'hooked'}, {...ended,skill:-1},
    {...ended,context:{region:0}}, change({kind:'quiet'}), change({kind:'survey'}),
    change({kind:'salvage'}), change({id:'fish-brook-lamprey'}), change({id:'fish-bellwater-tench'}),
    change({id:'fish-nonexistent'}), change({find:undefined}), change({find:{roll:0,seed:1}}),
    change({find:{version:1,roll:1,seed:0}}), change({find:{version:1,roll:0,seed:-1}}),
  ]) assert.equal(Rewards.select(excluded,kept,doNotMake),null);
  for (const settling of [null,{kept:true},{...kept,kept:false},{...kept,rareRigAwarded:true},
    {...kept,collectorOpportunity:true}]) assert.equal(Rewards.select(ended,settling,doNotMake),null);
  const collector = landed(.02,{id:'fish-brass-scaled-wrasse'});
  assert.equal(Rewards.select(collector,{...kept,collectorOpportunity:true},doNotMake),null);
  assert.equal(Rewards.select(collector,kept,doNotMake).kind,'coins');
});

test('all six rank rows match their exact half-open interval boundaries', () => {
  const bands = [
    [0,.07,.10,.10,.10], [20,.09,.14,.145,.145],
    [45,.10,.16,.175,.179], [70,.11,.18,.21,.22],
    [95,.12,.20,.25,.275], [100,.12,.20,.26,.295],
  ];
  const kinds = ['coins','supply','magic','rare'];
  for (const [rank,...limits] of bands) {
    let previous = 0;
    for (const [i, limit] of limits.entries()) {
      if (limit > previous) {
        assert.equal(select(previous,{rank}).kind,kinds[i], 'rank ' + rank);
        assert.equal(select(limit - 1e-10,{rank}).kind,kinds[i], 'rank ' + rank);
      }
      previous = limit;
    }
    assert.equal(select(limits.at(-1),{rank}),null,'rank ' + rank);
    assert.equal(select(.99999,{rank}),null,'rank ' + rank);
  }
  for (const rank of [1, 19, 21, 44, 46, 69, 71, 94, 96, 99]) {
    const cutoff = bands.findLast(([gate]) => gate <= rank).at(-1);
    assert.equal(select(cutoff,{rank}),null);
  }
});

test('an expert cannot draw expert odds or gear in a low reward habitat', () => {
  const beginner = {region:1,id:'fish-harbor-sprat'};
  const middle = {region:4,id:'fish-sun-carp'};
  assert.equal(select(.179,beginner),null);
  assert.equal(select(.22,middle),null);
  assert.equal(select(.174,beginner).ref.value.tier,1);
  assert.equal(select(.176,beginner).ref.value.rarity,'rare');
  assert.equal(select(.212,middle).ref.value.tier,4);
  assert.equal(select(.27,{region:8}).kind,'rare');
  assert.equal(select(.27,{region:4,id:'fish-old-whiskers'}).kind,'rare');
  for (const row of Catalog.species) {
    const region = 1;
    const eligible = row.method==='hook' && row.value!=='legendary';
    const cutoff = row.sqlCircle <= 2 ? .179 : row.sqlCircle <= 5 ? .22 : .295;
    assert.equal(select(cutoff,{id:row.id,region}),null,row.id);
    assert.equal(select(cutoff-.0001,{id:row.id,region})?.kind,eligible?'rare':undefined,row.id);
  }
});

test('basic finds use bounded canonical physical coin and supply references', () => {
  const coins = new Set(), supplies = new Set();
  for (let seed = 0; seed < 2**32; seed += 7131001) {
    const coin = select(.01,{seed});
    assert.deepEqual(coin.ref,{store:'coinage',key:'gold'});
    coins.add(coin.count);
    const supply = select(.13,{seed});
    assert.equal(supply.count,1);
    supplies.add(JSON.stringify(supply.ref));
  }
  assert.deepEqual([...coins].sort(),[1,2,3,4]);
  assert.deepEqual([...supplies].sort(),['{"store":"bandages"}','{"store":"food","key":"loaf"}']);
});

test('actual factory returns useful, level-accessible gear with the reserved final rarity', () => {
  const seedBase = 140067, stride = 35731;
  const slots = new Set();
  const groups = [
    {rank:20,level:1,roll:.142,grade:'uncommon'}, {rank:45,level:1,roll:.170,grade:'uncommon'},
    {rank:70,level:20,roll:.195,grade:'uncommon'}, {rank:95,level:42,roll:.24,grade:'uncommon'},
    {rank:100,level:50,roll:.24,grade:'uncommon'}, {rank:45,level:1,roll:.176,grade:'rare'},
    {rank:70,level:20,roll:.215,grade:'rare'}, {rank:95,level:42,roll:.26,grade:'rare'},
    {rank:100,level:50,roll:.28,grade:'rare'},
  ];
  for (const {rank,level,roll,grade} of groups) {
    const result = { uncommon:0, rare:0, epic:0, legendary:0 };
    for (let i=0; i<1024; i++) {
      const find = select(roll,{rank,seed:seedBase+i*stride});
      assert.equal(find.ref.store,'inv');
      const item = find.ref.value, material = Equipment.materialOf(item);
      assert(material);
      assert.equal(item.id,find.id);
      assert.equal(item.rarity,item.equipment.baseRarity);
      assert(Advancement.equipLevel(item,material) <= level);
      assert(runtime.worth(item) > 0);
      ++result[item.rarity];
      slots.add(item.slot);
      if (grade === 'uncommon') {
        assert.equal(item.rarity,'uncommon');
        const enchantment = item.equipment.enchantment;
        assert.equal(enchantment.level,1);
        assert(Equipment.availableEnchantments(item).includes(enchantment.id));
        assert(Object.values(Equipment.breakdown(item).magic).some(value=>value>0));
      }
    }
    if (grade === 'rare' && rank === 45) assert.equal(result.rare,1024);
    if (rank === 70 && grade === 'rare') {
      assert.equal(result.legendary,0);
      assert(result.epic>170 && result.epic<240);
    }
    if (rank >= 95 && grade === 'rare') {
      assert(result.rare>170 && result.rare<240);
      assert(result.epic>710 && result.epic<820);
      assert(result.legendary>35 && result.legendary<65);
    }
  }
  assert.deepEqual([...slots].sort(),['armor','cloak','feet','hands','head','shield','weapon']);
});

test('fishing factory use leaves the ordinary generated gear sequence intact', () => {
  const a = itemRuntime({inv:[],eq:{}}, 10), b = itemRuntime({inv:[],eq:{}}, 10);
  Rewards.select(landed(.24),kept,a.makeItem);
  assert.deepEqual(a.makeItem('epic',8,null,null,{source:'loot'}),b.makeItem('epic',8,null,null,{source:'loot'}));
});
