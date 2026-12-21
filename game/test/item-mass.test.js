const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');

const Mass = require('../src/item_mass');
const Content = require('../src/quests');
const Techniques = require('../src/techniques');
const Equipment = require('../src/equipment_rules');
const Loot = require('../src/creature_loot');
const Dojo = require('../src/dojo');
const Awards = require('../src/advancement_rewards');
const Progression = require('../src/progression');
const Housing = require('../src/housing_furnishings');
const Craft = require('../src/skill_crafting');
const Estates = require('../src/estates');
const Journal = require('../src/field_journal');
const Farm = require('../src/farm');
const Ecology = require('../src/outdoor_ecology');
const Reid = require('../src/reid_lessons');
const Fish = require('../src/fishing_catalog');
const Records = require('../src/fishing_records');

const source = name => fs.readFileSync(path.join(__dirname, '../src', name + '.js'), 'utf8');
function between(code, first, last) {
  const start = code.indexOf(first), end = code.indexOf(last, start + first.length);
  assert.ok(start >= 0 && end > start, 'Could not locate catalog declaration: ' + first);
  return code.slice(start, end);
}
const game = source('game');
let offhand = 0;
let draw = () => 0.11;
const samples = vm.runInNewContext([
  between(game, '  const SPECIAL =', '  const spec ='),
  between(game, '  const SLOTS =', '  const worth ='),
  between(game, '  const craftShapes=', '  function beginSkillWork('),
  '({SPECIAL,SLOTS,RAR,WN,GN,GEAR,WV,craftShapes,craftTemplate,makeItem})',
].join('\n'), {
  EquipmentRules:Equipment, WEAP:{swords:1,fencing:1,archery:1,magery:1}, S:{inv:[],path:'warrior'},
  benchSlot:'armor', benchArchetype:'plate', armsSkill:()=> 'swords', luck:()=>0, rid:()=>1,
  pick:values=>values[0] === 'Glass Orb' ? values[offhand] : values[0], rnd:()=>draw(), rint:min=>min,
});
const stack = (store, key) => ({store,key});
const item = value => ({store:'inv',value});
const caught = item => ({kind:'catch',item});
function hasMass(ref, label) {
  const mg = Mass.measureMg(ref);
  assert.ok(Number.isSafeInteger(mg) && mg > 0, 'Missing item mass: ' + label);
  return mg;
}

test('every owned equipment variant and authored reward has a mass', () => {
  for (const weapon of samples.WV) {
    // The new-item path must explicitly cover every stable numeric variant.
    hasMass(item({slot:'weapon',v:weapon.v,w:weapon.w}), weapon.n + ' variant ' + weapon.v);
    hasMass(item({slot:'weapon',name:weapon.n,w:weapon.w}), weapon.n + ' as a legacy item');
  }
  for (const [discipline, names] of Object.entries(samples.WN)) {
    for (const name of names) hasMass(item({slot:'weapon',w:discipline,name}), discipline + ' ' + name);
  }
  for (const [slot, names] of [...Object.entries(samples.GEAR),...Object.entries(samples.GN)]) {
    for (const name of names.flat()) hasMass(item({slot,name}), slot + ' ' + name);
  }
  for (const name of Object.values(samples.craftShapes)) hasMass(item({slot:'armor',name}), name);
  for (const [index,off] of [23,24].entries()) {
    offhand = index;
    let step = 0;
    draw = () => step++ === 1 && index === 1 ? 0.75 : 0.11;
    const value = samples.makeItem('rare', 4, 'shield', undefined, {source:'loot',random:draw});
    draw = () => 0.11;
    assert.equal(value.off,off);
    hasMass(item(value), value.name);
  }
  for (const slot of samples.SLOTS.filter(slot => slot !== 'relic')) {
    for (const rarity of samples.RAR) {
      for (const tier of [1,8]) {
        for (const origin of ['starter','loot','craft','shop']) {
          const value = samples.makeItem(rarity,tier,slot,'swords',{source:origin});
          hasMass(item(value), [slot,rarity,tier,origin,value.name].join(' '));
        }
      }
    }
  }
  const bases = {
    metal:{slot:'weapon',v:0,w:'swords'}, wood:{slot:'weapon',v:9,w:'magery'},
    leather:{slot:'armor',name:'Leather Jerkin'}, cloth:{slot:'cloak',name:'Wool Cloak'},
    bone:{slot:'weapon',v:11,w:'magery'}, crystal:{slot:'weapon',v:10,w:'magery'},
    glass:{slot:'shield',name:'Glass Orb',off:23},
  };
  for (const material of Object.values(Equipment.MATERIALS)) {
    const value = {...bases[material.family],equipment:{material:material.id}};
    hasMass(item(value), material.id);
  }
  for (const relic of Content.UNIQUES)
    hasMass(item({...relic,slot:'relic'}), relic.name);
  for (const prize of Dojo.PRIZES)
    hasMass(item({...prize,id:'i999',unique:1,tier:1}), prize.name);
  for (const find of Loot.dungeonFinds) {
    const value = find.enchantment ? Equipment.namedFind(
      samples.makeItem(find.rarity,find.tier,find.slot,find.discipline),find) :
      {slot:'relic',name:find.name,huntFind:find.id,trophy:true};
    hasMass(item(value), find.name);
  }
  const kinds = vm.runInNewContext(between(source('advancement_rewards'),'  const kinds =','  const finiteNumber =')+'\nkinds;');
  for (const row of kinds) {
    for (let i = 0; i < row.prices.length; i++) {
      const value = Awards.item(row.id,{id:'reward',tier:i+1,skill:'fishing'});
      hasMass(item(value), value.name);
    }
  }
});

test('the actual household, farm, tackle, loot and paper catalogs all resolve', () => {
  for (const key of [...Object.keys(Content.MATS),'sigil','hide']) hasMass(stack('mats',key), key);
  for (const key of Object.keys(Content.FOOD)) hasMass(stack('food',key), key);
  for (const {id} of samples.SPECIAL) hasMass(stack('dyes',id), id);
  for (const store of Housing.counters) hasMass(stack(store), store);
  for (const key of Object.keys(Farm.crops)) {
    hasMass(stack('farmGoods',Farm.seed(key)), key + ' seed');
    hasMass(stack('farmGoods', Farm.sample(key)), key + ' crop');
  }
  for (const row of Ecology.entries) hasMass(stack('farmGoods',Ecology.specimen(row.id)), row.id);
  for (const row of Craft.recipes) {
    const ref = row.id === 'spellscroll' ? stack('prepared') : stack('furniture',row.id);
    hasMass(ref, row.id);
  }
  for (let region = 1; region <= 8; region++) {
    for (const row of Housing.stock(region)) hasMass(stack('houseGoods',row.key), row.name);
    const code = Journal.dropLeaf({},region,0);
    hasMass(stack('fieldLeaves', code), code);
  }
  for (const row of Estates.catalog) {
    hasMass(stack('blueprints',row.id), row.id);
    hasMass({store:'deeds',value:{uid:'paid',blueprint:row.id}}, row.id + ' deed');
  }
  for (const [shape, house] of Content.HOUSES.entries()) {
    for (const [mat, material] of Content.HMAT.entries())
      hasMass({store:'deeds',value:{uid:'paid',shape,mat}}, house[0] + ' ' + material[0]);
  }
  for (const key of [...Object.keys(Content.BOOKS),...Object.keys(Journal.books)])
    hasMass(stack('books',key), key);
  for (const page of Content.PAGES) hasMass(stack('scr',page.id), page.name);
  for (const technique of Techniques.catalog) hasMass(stack('scr','tech:'+technique.id), technique.name);
  for (let page = 1; page <= Content.JOURNAL.length; page++) hasMass(stack('journalPages',page), 'Ilva page '+page);
  for (const id of Progression.ids) {
    for (const cap of [105,110,115,120]) hasMass({store:'pscr',value:{id,cap}}, id + ' ' + cap);
  }
  const actor = {};
  assert.ok(Reid.issueRod(actor));
  hasMass(stack('fishingRod',actor.fishingRod.id), 'Reid’s rod');
  for (const tackle of Fish.tackles) hasMass(stack('rigs',tackle.id), tackle.name);
  for (const name of Content.JUNK) {
    const key = name.replace(/^a[n]? (?:clump of )?/, '').replaceAll(' ','-');
    hasMass(stack('fishingFinds',key), name);
  }
  for (const key of ['sunken-chest','pearl-oyster','old-coin','scroll-bottle'])
    hasMass(stack('fishingFinds',key), key);
  hasMass(stack('coinage','gold'), 'Gold coin');
});

test('the existing catch ledger measures all species and preserves old unweighed records', () => {
  const actor = {uid:'weight-test',gold:0};
  for (const row of Fish.species) {
    const mg = Fish.massMg(row.id,'plain',[0.3,0.5,0.9]);
    const result = Records.record(actor,1,{
      id:row.id,region:1,sequence:Records.nextSequence(actor,1),massMg:mg,disposition:'keep',
    });
    assert.ok(result?.catchId, row.id);
    const record = Records.stock(actor,1).find(entry => entry.catchId === result.catchId);
    assert.deepEqual(Mass.measure(caught(record)),{mg,estimated:false},row.id);
    const historical = {...record,massMg:null};
    const encoded = JSON.stringify(historical);
    const old = Mass.measure(caught(historical));
    assert.ok(old?.estimated && Fish.validMass(row.id,old.mg), row.id + ' legacy mass');
    assert.ok(Math.abs(old.mg-row.curve[2]) <= row.resolution, row.id + ' legacy median');
    assert.deepEqual(Mass.measure(caught(JSON.parse(encoded))),old);
    assert.equal(JSON.stringify(historical),encoded,'Weight measurement must preserve all original fish fields');
    assert.equal(Mass.measureMg(caught({...record,massMg:undefined})),null);
    assert.equal(Mass.measureMg(caught({...record,massMg:mg + 1})),null);
    assert.equal(Mass.measureMg(caught({...record,id:'unknown-fish'})),null);
  }
  const tiny = Fish.species
    .map(row => ({id:row.id,catchId:'catch-1',massMg:Fish.massMg(row.id,'plain',[0,0,0])}))
    .find(record => record.massMg < 1000);
  assert.ok(tiny,'Test requires a genuine sub-gram fish');
  assert.equal(Mass.measureMg(caught(tiny)),tiny.massMg);
  assert.equal(Mass.sumMg([Mass.measureMg(caught(tiny)),Mass.measureMg(caught(tiny))]),tiny.massMg * 2);
  assert.equal(Mass.measureMg(caught(tiny),2),null);
  assert.equal(Mass.measureMg(stack('food','fish'),3),540000);
});

test('legacy gear, magical gear and physical stacks use stable weights', () => {
  const historic = {id:'i5',slot:'weapon',w:'swords',name:'Exquisite Silvered Longsword',stats:{dmg:20}};
  const saved = Equipment.migrate(JSON.parse(JSON.stringify(historic)));
  assert.equal(Mass.measureMg(item(historic)), Mass.measureMg(item(saved)));
  assert.ok(Mass.measureMg(item(saved)) > Mass.measureMg(item({slot:'weapon',v:14,w:'fencing'})));
  const basic = {slot:'weapon',v:9,w:'magery',equipment:{material:'ash'}};
  const rare = {...basic,rarity:'legendary',equipment:{...basic.equipment,quality:'masterwork',enchantment:{id:'focus',level:5}}};
  assert.equal(Mass.measureMg(item(basic)),Mass.measureMg(item(rare)));
  assert.ok(Mass.measureMg(item({...rare,equipment:{...rare.equipment,material:'ironwood'}})) > Mass.measureMg(item(rare)));
  const owner = {mats:{2:100},eq:{}};
  const payload = Housing.take(owner,stack('mats','2'),60);
  assert.equal(Mass.measureMg(payload,payload.quantity),54000000);
  assert.equal(owner.mats[2],40);
  assert.equal(Mass.measureMg(stack('coinage','gold'),125),1000000);
  assert.equal(Mass.measureMg(stack('houseGoods','tally-desk')),29000000);
  assert.equal(Mass.measureMg(stack('farmGoods','seed:duskflower')),1000);
});

test('capacity cannot be bypassed with unknowns, negative values or overflow', () => {
  const coin = stack('coinage','gold'), max = Number.MAX_SAFE_INTEGER;
  const units = Math.floor(max / Mass.measureMg(coin));
  assert.equal(Mass.measureMg(coin,units),units * 8000);
  for (const n of [units+1,Infinity,NaN,0,-1,0.5,'2',null]) assert.equal(Mass.measureMg(coin,n),null);
  for (const ref of [
    null, {store:'gold'}, {store:'bank',key:'gold'}, {store:'stamina'}, {store:'xp'},
    {store:'food',key:'__proto__'}, {store:'scr',key:'tech:unknown'}, {store:'deeds',value:{shape:99,mat:4}},
    {store:'pscr',value:{id:'citizen',cap:105}}, {store:'farmGoods',key:'crop:bad'},
    {store:'rigs',key:'bogus-rig'}, {store:'mats',key:{toString:null}}, item({id:'historic-oddity',slot:'relic',name:'Unknown'}),
    item({slot:'weapon',v:2,name:{toString:null}}), item({slot:'weapon',v:2,equipment:{material:[]}}),
    item({id:'historic-oddity-2',slot:'armor',name:'Unknown'}),
  ]) assert.equal(Mass.measureMg(ref),null,JSON.stringify(ref));
  const unknown = {id:'i-archived',slot:'armor',name:'Retired Model',stats:{def:4}};
  const historicalOwner = {inv:[unknown],eq:{}};
  assert.equal(Mass.measureMg(item(unknown)),null);
  assert.deepEqual(Housing.take(historicalOwner,stack('inv',unknown.id),1),item(unknown));
  assert.equal(Mass.measureMg(item({id:'sword',slot:'weapon',v:0}),2),null);
  assert.equal(Mass.sumMg([]),0);
  assert.equal(Mass.sumMg([79,1]),80);
  assert.equal(Mass.sumMg([max,1]),null);
  assert.equal(Mass.sumMg([100,null]),null);
  assert.equal(Mass.sumMg([,1]),null);
  assert.equal(Mass.fitsMg(999,1,1),true);
  assert.equal(Mass.fitsMg(999,2,1),false);
  assert.equal(Mass.fitsMg(1001,0,1),false);
  assert.equal(Mass.fitsMg(null,10,1),false);
  assert.equal(Mass.fitsMg(0,NaN,1),false);
  assert.equal(Mass.fitsMg(0,1,Math.floor(max/1000)+1),false);
  assert.equal(Mass.fitsMg(max-1,1,Math.floor(max/1000)),false);
  assert.equal(Mass.formatMg(930,'metric'),'0.93 g');
  assert.equal(Mass.formatMg(1542000,'metric'),'1.542 kg');
  assert.equal(Mass.formatMg(0,'metric'),'0 g');
  assert.equal(Mass.formatMg(null),'Weight unknown');
});

test('weight units use exact conversion and keep every fish scale increment visible', () => {
  assert.equal(Mass.formatMg(0),'0 lb');
  assert.equal(Mass.formatMg(453592370),'1000 lb');
  assert.equal(Mass.formatMg(8000),'0.28 oz');
  assert.equal(Mass.formatMg(1),'0.00004 oz');
  assert.equal(Mass.formatMg(50000000),'110.23 lb');
  assert.equal(Mass.formatMg(50000000,'metric'),'50 kg');
  assert.equal(Mass.formatMg(520000000,'imperial',100000),'1146.4 lb');
  assert.equal(Mass.formatMg(520000000,'metric',100000),'520.0 kg');
  assert.equal(Mass.formatMg(710,'imperial',10),'0.025 oz');
  assert.equal(Mass.formatMg(720,'imperial',10),'0.0254 oz');
  assert.equal(Mass.formatMg(710,'metric',10),'0.71 g');
  for (const row of Fish.species) {
    const mid = Fish.massMg(row.id,'plain',[0.5,0.5,0.5]);
    for (const units of ['imperial','metric']) {
      assert.notEqual(Mass.formatMg(mid,units,row.resolution),Mass.formatMg(mid+row.resolution,units,row.resolution),row.id);
    }
  }
});

test('weight settings preserve existing device choices and isolate an activity override', () => {
  const device = new Map(), guest = new Map();
  const storage = map => ({getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)});
  const inherited = () => device.get(Mass.preferenceKey);
  assert.equal(Mass.preferences(storage(device)).current(),'imperial');
  assert.equal(device.has(Mass.preferenceKey),false);
  device.set(Mass.preferenceKey,JSON.stringify('kg'));
  const normal = Mass.preferences(storage(device));
  assert.equal(normal.current(),'metric');
  assert.equal(device.get(Mass.preferenceKey),'"kg"');
  assert.equal(normal.choose('invalid'),false);
  const practice = Mass.preferences(storage(guest),inherited);
  assert.equal(practice.current(),'metric');
  assert.equal(practice.choose('imperial'),true);
  assert.equal(practice.current(),'imperial');
  assert.equal(Mass.preferences(storage(device)).current(),'metric');
  assert.equal(Mass.preferences(storage(new Map()),inherited).current(),'metric');
  assert.equal(normal.choose('imperial'),true);
  assert.equal(Mass.preferences(storage(device)).current(),'imperial');
  assert.equal(normal.choose('metric'),true);
  assert.equal(Mass.preferences(storage(device)).current(),'metric');
});

test('the real bundle makes ItemMass available before the game and after its dependencies', () => {
  const build = fs.readFileSync(path.join(__dirname,'../build.js'), 'utf8');
  const fragment = between(build, 'const fs =', 'const { execFileSync }');
  const wrapped = new vm.Script('(function(require,process){'+fragment+'\nreturn runtime;})');
  const sandbox = vm.createContext({});
  const load = wrapped.runInContext(sandbox);
  const runtime = load(() => ({readFileSync: file => source(path.basename(file,'.js'))}),{env:{}});
  const compiled = new vm.Script(runtime, {filename:'game-bundle.js'});
  assert.ok(compiled);
  const context = vm.createContext({});
  const dependencySources = ['advancement_rewards','progression','techniques','equipment_rules','taming_catalog',
    'farm_seasons','regional_markets',
    'outdoor_ecology','fishing_habitats','fishing_catalog','farm','estates','world','practice_bank_data','practice_bank','town_dialogue','quests','field_journal','item_mass'];
  dependencySources.sort((a,b) => runtime.indexOf(source(a)) - runtime.indexOf(source(b)));
  for (const file of dependencySources) {
    const location = runtime.indexOf(source(file));
    assert.ok(location >= 0 && location < runtime.indexOf(source('game')), file);
    new vm.Script(source(file),{filename:file+'.js'}).runInContext(context);
  }
  assert.equal(vm.runInContext('ItemMass.measureMg({store:"food",key:"eggs"},2)',context),116000);
});
