const test = require('node:test');
const assert = require('node:assert/strict');
const Catalog = require('../src/fishing_catalog');
const Records = require('../src/fishing_records');
const Ecology = require('../src/outdoor_ecology');

const context = (profile, options = {}) => ({
  profile, skill:0, tackle:'plain', time:0.25,
  access:Catalog.habitats[profile].openWater ? 'boat' : 'shore',
  ...options,
});
const fresh = (uid = 'c-roster', gold = 30) => ({uid,gold,fishlog:{},food:{},farmGoods:{}});
const reload = actor => JSON.parse(JSON.stringify(actor));
const id = suffix => 'fish-' + suffix;
const addFish = (actor, suffix, draws = [0.4,0.5,0.7], data = {}) => {
  const world = data.world ?? 0;
  return Records.record(actor,world,{
    id:id(suffix),sequence:Records.nextSequence(actor,world),region:1,bodyId:'harbor',
    massMg:Catalog.massMg(id(suffix),'plain',draws),tackle:'plain',
    ...data,
  });
};

test('all legacy names, IDs and gates survive; all 75 have positive selection weight in their advertised profile', () => {
  assert.equal(Catalog.species.length,75);
  assert.equal(new Set(Catalog.species.map(row => row.id)).size,75);
  for (const previous of Ecology.fish) {
    assert.equal(Catalog.get(previous.id).name, previous.name);
    assert.equal(Catalog.get(previous.id).gate, previous.gate);
    assert.equal(Catalog.get(previous.id).band, previous.band);
    assert.equal(Catalog.fromName(previous.name),Catalog.get(previous.id));
  }
  const proved = new Set();
  for (const row of Catalog.species) {
    assert.ok(row.grounds.every(ground => Catalog.habitats[ground]),row.id);
    assert.ok(row.curve.every((weight,j) => !j || weight > row.curve[j-1]),row.id);
    const rig = Catalog.tackles.find(rig => row.families.includes(rig.family) &&
      rig.layers.some(layer => row.layers.includes(layer)));
    for (const ground of row.grounds) {
      for (const layer of row.layers) {
        const route = context(ground,{skill:row.gate,tackle:rig.id,method:row.method,time:0.75,layer});
        if (!Catalog.eligible(route).includes(row)) continue;
        let landed = false;
        if (row.denominator) {
          const legends=Catalog.eligible(route).filter(entry=>entry.denominator);
          const earlier=legends.slice(0,legends.indexOf(row)).reduce((sum,entry)=>sum+1/entry.denominator,0);
          landed = Catalog.candidate(route,{species:0,legendary:earlier+0.5/row.denominator}) === row;
        }
        else {
          // More than enough intervals to exercise the smallest eligible rarity weight.
          for (let n = 0; n < 1024; n++) {
            if (Catalog.candidate(route,{species:n / 1024,legendary:0.999}) === row) {
              landed = true;
              break;
            }
          }
        }
        if (landed) proved.add(row.id);
      }
    }
  }
  assert.deepEqual(Catalog.species.map(row => row.id).filter(key => !proved.has(key)),[]);
});

test('beginners have choice in each pond, harbor and first voyage; water and species depth differ', () => {
  for (const profile of ['meadow-pond','reed-pond','freshwater-pocket','spring-pond','salt-harbor','salt-shoal','shelf-break'])
    assert.ok(Catalog.eligible(context(profile)).length >= 2,profile);
  assert.ok(Catalog.eligible(context('shelf-break',{layer:'surface'})).some(row => row.id === id('atlantic-mackerel')));
  assert.ok(!Catalog.eligible(context('meadow-pond',{layer:'deep'})).length);
  assert.ok(!Catalog.eligible(context('warm-current',{skill:100,access:'shore'})).length);
  assert.ok(!Catalog.eligible(context('salt-harbor',{skill:100})).some(row => row.salinities.includes('fresh')));
  assert.ok(!Catalog.eligible(context('salt-reef',{skill:100})).some(row => row.id === id('brook-lamprey')));
  assert.ok(!Catalog.eligible(context('cold-shelf',{skill:100})).some(row => row.id === id('porbeagle')));
  assert.ok(Catalog.eligible(context('cold-shelf',{skill:45,tackle:'heavy-basic',layer:'middle'})).some(row => row.id === id('porbeagle')));
});

test('legendary substitutions require compatible tackle and time; swordfish moves from deep to surface', () => {
  const candidate = (profile, rolls, options) => Catalog.candidate(context(profile,options),rolls)?.id;
  const bellwater = {skill:20,layer:'bottom',tackle:'grain-basic'};
  assert.equal(candidate('lake-cove',{species:0,legendary:0.00999},bellwater),id('bellwater-tench'));
  assert.notEqual(candidate('lake-cove',{species:0,legendary:0.01},bellwater),id('bellwater-tench'));
  assert.notEqual(candidate('lake-cove',{species:0,legendary:0},{...bellwater,time:0.5}),id('bellwater-tench'));
  assert.notEqual(candidate('lake-cove',{species:0,legendary:0},{...bellwater,tackle:'plain'}),id('bellwater-tench'));
  const sword = {skill:70,tackle:'strip-standard',time:0.5};
  assert.ok(Catalog.eligible(context('canyon',{...sword,layer:'deep'})).some(row => row.id === id('north-atlantic-swordfish')));
  assert.ok(!Catalog.eligible(context('canyon',{...sword,layer:'surface'})).some(row => row.id === id('north-atlantic-swordfish')));
  assert.ok(Catalog.eligible(context('canyon',{...sword,layer:'surface',time:0.9})).some(row => row.id === id('north-atlantic-swordfish')));
});

test('water preview mirrors the real cast pool for every catalog habitat, layer, time and rank', () => {
  const knownLegends=Catalog.species.filter(row=>row.denominator).map(row=>row.id);
  for(const profile of Object.keys(Catalog.habitats)) {
    for(const skill of [0,20,45,70,100]) for(const layer of ['auto','surface','middle','bottom','deep']) {
      for(const time of [0.25,0.5,0.75,0.9]) for(const tackle of ['plain','vertical-standard','survey','heavy-basic']) {
        const cast=context(profile,{skill,layer,time,tackle,method:tackle==='survey'?'survey':'hook'});
        const shown=Catalog.preview(cast,{knownLegends});
        const expected=Catalog.eligible(cast).map(row=>row.id);
        assert.deepEqual(shown.available.map(row=>row.id),expected);
        assert.equal(shown.canCast,expected.length>0);
        assert.equal(shown.unidentified,false);
      }
    }
  }
});

test('preview lists ranked locks and honest tackle/time hints for the selected physical layer', () => {
  const cove=context('salt-cove',{layer:'bottom'});
  const shown=Catalog.preview(cove);
  assert.ok(shown.available.some(row=>row.id===id('sand-goby')&&!row.matched));
  assert.deepEqual(shown.locked.find(row=>row.id===id('sea-bass')).reasons,['skill']);
  assert.equal(shown.locked.find(row=>row.id===id('sea-bass')).gate,20);
  assert.ok(![...shown.available,...shown.locked,...shown.unavailable].some(row=>row.id===id('porbeagle')));
  assert.ok(![...shown.available,...shown.locked,...shown.unavailable].some(row=>row.id===id('channel-herring')));
  assert.notEqual(Catalog.candidate(cove,{species:.99,legendary:.99})?.id,id('sea-bass'));

  const shore=context('cold-shelf',{access:'shore',skill:100});
  assert.deepEqual(Catalog.preview(shore),{canCast:false,unidentified:false,reason:'boat',available:[],locked:[],unavailable:[]});
  assert.equal(Catalog.preview(context('north-estuary',{salinity:'fresh'})).reason,'water');
  assert.equal(Catalog.preview(context('north-lake',{depth:'shallow',layer:'deep'})).reason,'depth');
  assert.equal(Catalog.preview(context('north-lake',{depth:'deep',layer:'deep',tackle:'float-basic'})).reason,'tackle');
  assert.equal(Catalog.preview(context('reed-pond',{tackle:null})).canCast,false);

  const heavyTarget=Catalog.preview(context('cold-shelf',{skill:100,layer:'middle'}));
  const heavy=heavyTarget.unavailable.find(row=>row.id===id('porbeagle'));
  assert.deepEqual(heavy.reasons,['tackle']);
  assert.deepEqual(heavy.requiredTackle,['Loaned Heavy Rig']);
  const blackfin=Catalog.preview(context('outer-bank',{skill:100,layer:'middle',time:0.5})).unavailable.find(row=>row.id===id('blackfin-tuna'));
  assert.deepEqual(blackfin.reasons,['time']);
  assert.equal(blackfin.timeHint,'Dawn or dusk');
  assert.ok(Catalog.preview(context('river-riffle',{skill:100,layer:'bottom'})).unavailable
    .some(row=>row.id===id('brook-lamprey')&&row.requiredTackle.includes('Live Stream Survey')));
});

test('unknown legends show only a generic currently plausible indication', () => {
  const morning=context('lake-cove',{skill:20,layer:'bottom',tackle:'grain-basic',time:0.25});
  const knownLegends=['fish.bellwater-tench'];
  const hidden=Catalog.preview(morning);
  assert.equal(hidden.canCast,true);
  assert.equal(hidden.unidentified,true);
  assert.doesNotMatch(JSON.stringify(hidden),/bellwater/i);
  assert.ok(Catalog.preview(morning,{knownLegends}).available.some(row=>row.id===id('bellwater-tench')&&row.legendary));
  const noon=Catalog.preview({...morning,time:0.5},{knownLegends});
  assert.equal(noon.unidentified,false);
  assert.deepEqual(noon.unavailable.find(row=>row.id===id('bellwater-tench')).reasons,['time']);
  const wrong=Catalog.preview({...morning,skill:0,tackle:'plain',time:0.5},{knownLegends});
  assert.deepEqual(wrong.unavailable.find(row=>row.id===id('bellwater-tench')).reasons,['skill','tackle','time']);
  assert.equal(Catalog.preview({...morning,skill:0}).unidentified,false);
});

test('loss uses the published five anchors and interpolation independently of match and catch', () => {
  for (const [rig,values] of [
    ['plain',[.04,.03,.02,.015,.01]],
    ['float-standard',[.2,.09,.04,.025,.015]],
    ['flooded-jerkbait',[.65,.45,.16,.06,.02]],
  ]) {
    const ranks = [0,20,45,70,100];
    for (let n = 0; n < ranks.length; n++) assert.ok(Math.abs(Catalog.lossChance(rig,ranks[n]) - values[n]) < 1e-12);
    assert.ok(Math.abs(Catalog.lossChance(rig,32.5) - (values[1] + values[2]) / 2) < 1e-12);
    assert.ok(Math.abs(Catalog.lossChance(rig,200) - values[4]) < 1e-12);
  }
  assert.equal(Catalog.lossChance('survey',100),0);
});

const percentiles = [0,0.1,0.5,0.9,0.99,1];
function expectedCDF(row, rounded) {
  const edge = rounded + row.resolution / 2;
  const upper = row.curve.findIndex(value => value > edge);
  if (upper === -1) return 1;
  if (upper === 0) return 0;
  const lower = upper - 1;
  const ratio = Math.log(edge / row.curve[lower]) / Math.log(row.curve[upper] / row.curve[lower]);
  return percentiles[lower] + ratio * (percentiles[upper] - percentiles[lower]);
}
test('one million standard-rig weights per species follow its display-rounded distribution', (t) => {
  const total = 1000000;
  let worst = 0;
  let seed = 0x63f2537d;
  const next = () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  for (const row of Catalog.species) {
    const rig = Catalog.tackles.find(rig => row.families.includes(rig.family) && rig.grade === 'standard') ||
      Catalog.tackles.find(rig => row.families.includes(rig.family) && rig.grade === 'advanced');
    const draws = [0,0,0.5]; // Standard curve, including the two specialist routes.
    const thresholds = row.curve.slice(1,5).map(weight => Math.round(weight / row.resolution) * row.resolution);
    const counts = Array(thresholds.length).fill(0);
    for (let n = 0; n < total; n++) {
      draws[0] = next();
      const mass = Catalog.massMg(row.id,rig.id,draws);
      if (mass > row.ceiling || mass % row.resolution !== 0) assert.fail(row.id);
      for (let i = 0; i < counts.length; i++) if (mass <= thresholds[i]) counts[i]++;
    }
    for (let i = 0; i < thresholds.length; i++) {
      const deviation = Math.abs(counts[i] / total - expectedCDF(row,thresholds[i]));
      worst = Math.max(worst,deviation);
      assert.ok(deviation < 0.003,row.id + ' at knot ' + i + ': ' + deviation);
    }
  }
  t.diagnostic('66,000,000 samples; max absolute CDF error ' + (worst * 100).toFixed(3) + ' percentage points');
});

test('compatible upper tail, mismatched gear, metric precision, and per-species hard ceilings', () => {
  const goby = id('sand-goby');
  assert.equal(Catalog.massMg(goby,'float-standard',[0.5,0,0]),710);
  assert.equal(Catalog.formatMass(goby,710),'0.71 g');
  assert.equal(Catalog.massMg(goby,'float-advanced',[0.5,0.995,0.1]),2470);
  assert.equal(Catalog.massMg(goby,'float-advanced',[0.5,0.995,0.3]),710);
  assert.equal(Catalog.massMg(goby,'jerkbait-advanced',[0.5,0.995,0.1]),Catalog.massMg(goby,'plain',[0.5,0,0]));
  assert.equal(Catalog.massMg(id('yellowfin-tuna'),'vertical-standard',[0.99,0,0]),105000000);
  assert.equal(Catalog.formatMass(id('yellowfin-tuna'),105000000),'105.0 kg');
  assert.equal(Catalog.formatMass(id('tench'),1230000),'1.23 kg');
  assert.equal(Catalog.formatMass(goby,2801),'');
});

test('historical catches import once with unknown weight and no inventory, then record strictly increasing landings', () => {
  const old = fresh();
  old.fishlog = {'Sand Goby':3,'Scholar\'s Sturgeon':2,'Scholar’s Sturgeon':1,'Unknown Fish':3};
  old.skills = {archery:40};
  const original = structuredClone(old);
  assert.equal(Records.page(old,0,id('sand-goby')).landed,3);
  assert.equal(Records.page(old,0,id('scholars-sturgeon')).landed,3);
  assert.equal(Records.page(old,0,id('sand-goby')).best,null);
  assert.deepEqual(old,original);
  const first = addFish(old,'sand-goby');
  assert.equal(first.badge,'First weighed catch');
  assert.equal(first.landed,4);
  assert.equal(Records.page(old,0,'fish.sand-goby').historical,3);
  const loaded = reload(old);
  assert.equal(addFish(loaded,'sand-goby',[0.4,0.5,0.7],{sequence:1}),null);
  assert.equal(Records.page(loaded,0,id('sand-goby')).landed,4);
  assert.equal(Records.page(loaded,1,id('sand-goby')).landed,0);
  assert.equal(Records.page(fresh('c-other'),0,id('sand-goby')).landed,0);
  assert.deepEqual(loaded.skills,original.skills);
  assert.deepEqual(Records.stock(loaded,0).map(row => row.catchId),[first.catchId]);
  assert.equal(Records.legacyStock(loaded,0).length,0);

  const tie = addFish(loaded,'sand-goby');
  assert.equal(tie.best,first.best);
  assert.equal(tie.badge,null);
  const bigger = addFish(loaded,'sand-goby',[0.9,0,0]);
  assert.equal(bigger.badge,'New personal best');
  assert.equal(bigger.previousBest,tie.best);
  assert.equal(addFish(loaded,'common-dab').badge,'New species');
});

test('a real qualifying salvage drop is rare and only one saved claim per habitat can award it', () => {
  const shore = {access:'shore',salinity:'fresh',depth:'deep',waterHabitat:'lake-cold-drop'};
  const sea = {access:'boat',salinity:'salt',depth:'deep',openWater:true,waterHabitat:'cold-shelf'};
  assert.equal(Catalog.rareLureDrop(shore,69,0),null);
  assert.equal(Catalog.rareLureDrop(shore,70,1/40),null);
  assert.equal(Catalog.rareLureDrop({...sea,access:'shore'},100,0),null);
  assert.equal(Catalog.rareLureDrop({...sea,depth:'mid'},100,0),null);
  assert.equal(Catalog.rareLureDrop({...shore,salinity:'brackish'},100,0),null);
  assert.equal(Catalog.rareLureDrop({...shore,waterHabitat:'river-pool'},100,0).id,'flooded-jerkbait');
  assert.equal(Catalog.rareLureDrop(shore,70,0).id,'island-jig');
  const drop = Catalog.rareLureDrop(sea,100,.02);
  assert.equal(drop.id,'heavy-advanced');
  const actor = fresh();
  assert.ok(Records.claimRig(actor,0,drop.id,drop.cache));
  const loaded = reload(actor);
  assert.equal(Records.rigCount(loaded,0,drop.id),1);
  assert.equal(Records.claimRig(loaded,0,drop.id,drop.cache),false);
});

test('cargo admission uses the same rare-rig claim without a second copy in personal tackle', () => {
  const actor = fresh(), rig=Catalog.tackle('heavy-advanced'), hold=[];
  const admit = ref => {
    hold.push(ref);
    return true;
  };
  assert.equal(Records.canClaimRig(actor,0,rig.id,rig.cache),true);
  assert.equal(Records.claimRig(actor,0,rig.id,rig.cache,()=>false),false);
  assert.equal(Records.canClaimRig(actor,0,rig.id,rig.cache),true);
  assert.equal(Records.claimRig(actor,0,rig.id,'island-wreck',admit),false);
  assert.equal(hold.length,0);
  assert.equal(Records.claimRig(actor,0,rig.id,rig.cache,admit),true);
  assert.deepEqual(hold,[{store:'rigs',key:rig.id}]);
  const restored=reload(actor);
  assert.equal(Records.rigCount(restored,0,rig.id),0);
  assert.equal(Records.equip(restored,0,rig.id),false);
  assert.equal(Records.canClaimRig(restored,0,rig.id,rig.cache),false);
  assert.equal(Records.claimRig(restored,0,rig.id,rig.cache,admit),false);
  assert.equal(hold.length,1);
  assert.equal(Records.canClaimRig(restored,1,rig.id,rig.cache),true);
});

test('sighting, sale, meal, transfer through a lost lure, and unweighed SQL settlements are distinct', () => {
  const actor = fresh();
  const lamprey = {id:id('brook-lamprey'),region:3,bodyId:'inflow'};
  assert.deepEqual(Catalog.eligible(context('river-riffle',{method:'survey',tackle:'survey'})).map(row => row.id),[lamprey.id]);
  assert.ok(!Catalog.eligible(context('river-riffle')).some(row => row.id === lamprey.id));
  assert.ok(Records.observe(actor,0,lamprey));
  assert.ok(!Records.observe(actor,0,lamprey));
  assert.equal(Records.page(actor,0,lamprey.id).landed,0);
  assert.equal(Records.stock(actor,0).length,0);
  const live = addFish(actor,'brook-lamprey',[0.3,0,0],lamprey);
  assert.equal(Records.eat(actor,0,live.catchId,10000),null);
  assert.equal(Records.sell(actor,0,live.catchId).gold,1);
  const bellwater = addFish(actor,'bellwater-tench');
  const eaten = Records.eat(actor,0,bellwater.catchId,10000);
  assert.equal(eaten.meal.expires,610000);
  assert.equal(Records.sell(actor,0,bellwater.catchId),null);
  const sail = addFish(actor,'starwake-sail',[0.92,0,0]);
  assert.equal(sail.disposition,'consignment');
  assert.equal(Records.spend(actor,0,sail.catchId),null);
  assert.equal(Records.eat(actor,0,sail.catchId,10000),null);
  assert.equal(Records.eat(actor,0,sail.catchId,10000,true).meal.id,'find-offshore-school');
  assert.equal(Records.sell(actor,0,sail.catchId),null);
  const char = addFish(actor,'lamplight-char');
  assert.equal(Records.eat(actor,0,char.catchId,30000).meal.id,'read-bottom');
  const loaded = reload(actor);
  assert.equal(Records.meal(loaded,0,329999).remaining,1);
  assert.equal(Records.meal(loaded,0,330000),null);
  assert.equal(Records.meal(loaded,1,30000),null);
  const ledger = addFish(loaded,'harbor-sprat',[0.3,0,0],{massMg:null,disposition:'none'});
  assert.equal(ledger.landed,1);
  assert.equal(ledger.best,null);
  assert.equal(ledger.catchId,null);
  assert.equal(addFish(loaded,'harbor-sprat').badge,'First weighed catch');
});

test('one unsourced catch, one spend; its basic pricing is independent of port, weight and old totals', () => {
  const actor = fresh();
  actor.food.fish = 2;
  actor.farmGoods['specimen:fish-sand-goby'] = 1;
  actor.farmGoods['specimen:fungus-oyster'] = 2;
  actor.fishlog['Old Whiskers'] = 43;
  const trophy = addFish(actor,'atlantic-blue-marlin',[.93,0,0],{region:7});
  assert.equal(trophy.disposition,'consignment');
  assert.ok(trophy.estimated);
  assert.equal(Records.eat(actor,0,trophy.catchId,100),null);
  assert.equal(Records.sell(actor,1,trophy.catchId),null);
  const loaded = reload(actor);
  assert.equal(Records.sell(loaded,0,trophy.catchId).gold,4);
  assert.equal(Records.sell(loaded,0,trophy.catchId),null);

  const sale = addFish(loaded,'old-whiskers',[.4,0,0],{region:4,day:'2026-12-8',collectorOffer:true,disposition:'collector'});
  assert.equal(sale.paid,136);
  assert.equal(sale.catchId,null);
  assert.equal(addFish(loaded,'old-whiskers',[.4,0,0],{region:4,day:'2026-12-8',collectorOffer:true,disposition:'collector',sequence:2}),null);
  assert.equal(Records.legacyStock(loaded,0).length,2);
  assert.equal(Records.sellLegacy(loaded,0,'fish',2).gold,2);
  assert.equal(Records.sellLegacy(loaded,0,'fish'),null);
  assert.equal(Records.sellLegacy(loaded,0,'specimen:fish-sand-goby').gold,1);
  assert.equal(Records.sellLegacy(loaded,0,'specimen:fungus-oyster'),null);
  assert.equal(Records.sellLegacy(loaded,0,'specimen:fish-old-whiskers'),null);
  assert.equal(loaded.gold,173);
});

test('full backpack releases another ordinary fish without losing its record; consignments have their own room', () => {
  const actor = fresh();
  for (let n = 0; n < 100; n++) assert.ok(addFish(actor,'sand-goby').catchId);
  const extra = addFish(actor,'sand-goby',[0.99,0,0]);
  assert.equal(extra.catchId,null);
  assert.equal(extra.disposition,'release');
  assert.equal(extra.badge,'New personal best');
  assert.equal(extra.landed,101);
  assert.ok(addFish(actor,'yellowfin-tuna',[0.9,0,0]).catchId);
});

test('losing one equipped lure is durable; never re-equips a spare premium lure automatically', () => {
  const actor = fresh();
  assert.equal(Records.equipped(actor,0),'plain');
  assert.ok(Records.lose(actor,0,'plain'));
  assert.ok(!Records.lose(actor,0,'plain'));
  const loaded = reload(actor);
  assert.equal(Records.equipped(loaded,0),null);
  assert.ok(Records.retie(loaded,0));
  assert.ok(Records.buy(loaded,0,'float-standard',1));
  assert.ok(Records.buy(loaded,0,'float-standard',1));
  assert.ok(!Records.buy(loaded,0,'float-standard',4));
  assert.ok(Records.equip(loaded,0,'float-standard'));
  assert.equal(Records.layer(reload(loaded),0),'auto');
  assert.equal(Records.setLayer(loaded,0,'deep'),false);
  assert.equal(Records.setLayer(loaded,0,'surface'),false);
  assert.ok(Records.lose(loaded,0,'float-standard'));
  assert.equal(Records.rigCount(loaded,0,'float-standard'),1);
  assert.equal(Records.equipped(loaded,0),null);
  assert.equal(Records.equipped(loaded,1),'plain');
  assert.ok(Records.loan(loaded,0,'heavy-basic'));
  assert.ok(!Records.loan(loaded,0,'heavy-basic'));
  assert.ok(Records.claimRig(loaded,0,'island-jig','island-wreck'));
  assert.ok(!Records.claimRig(reload(loaded),0,'island-jig','island-wreck'));
});

test('legacy depth preferences clear across owned worlds while catch records, gear and deep habitats survive',()=>{
  const actor=fresh('c-layer',500);
  assert.ok(addFish(actor,'sand-goby'));
  assert.ok(addFish(actor,'grayling',[.6,.3,.9],{world:1}));
  assert.ok(Records.buy(actor,0,'strip-standard',1));
  assert.ok(Records.equip(actor,0,'strip-standard'));
  actor.fishingRecords.worlds['0'].layer='surface';
  actor.fishingRecords.worlds['1'].layer='deep';
  const restored=reload(actor), before0=Records.report(restored,0,'caught'), before1=Records.report(restored,1,'caught');
  assert.equal(Records.layer(restored,0),'auto');
  assert.ok(Records.migrateLayers(restored));
  assert.equal(Records.migrateLayers(restored),false);
  assert.deepEqual(Records.report(restored,0,'caught'),before0);
  assert.deepEqual(Records.report(restored,1,'caught'),before1);
  assert.equal(Records.equipped(restored,0),'strip-standard');
  assert.ok(Catalog.eligible(context('canyon',{skill:100,tackle:'strip-standard',time:.75,
    layer:Records.layer(restored,0)})).some(row=>row.id===id('north-atlantic-swordfish')));
});

test('regional Collector tickets stamp one quote per day at the site of landing', () => {
  const actor = fresh();
  const day = '2026-12-8', ticket = {region:4,day,collectorOffer:true};
  assert.ok(Records.collectorOffer(actor,0,id('old-whiskers'),4,day,0.249));
  assert.ok(!Records.collectorOffer(actor,0,id('old-whiskers'),4,day,0.25));
  const first = addFish(actor,'old-whiskers',[0.4,0,0],ticket);
  assert.equal(first.disposition,'consignment');
  assert.equal(first.paid,0);
  assert.equal(Records.stock(actor,0)[0].quote,136);
  const loaded = reload(actor);
  assert.ok(!Records.collectorOffer(loaded,0,id('old-whiskers'),4,day,0));
  const next = addFish(loaded,'old-whiskers',[0.4,0,0],ticket);
  assert.equal(next.disposition,'keep');
  assert.equal(Records.sell(loaded,0,first.catchId).gold,136);
  assert.equal(Records.sell(loaded,0,first.catchId),null);
  assert.equal(Records.sell(loaded,0,next.catchId).gold,2);
  assert.ok(Records.collectorOffer(loaded,0,id('old-whiskers'),4,'2026-12-9',0));
  assert.ok(Records.collectorOffer(loaded,0,id('old-whiskers'),5,day,0));
});


test('the first sale schedule uses rank and physical allowance with bounded unconditional species and weight adjustments', () => {
  const sprat = Catalog.get('fish-harbor-sprat');
  const mid = Catalog.massMg(sprat.id,'plain',[.5,.5,.5]);
  const heavy = Math.ceil(sprat.curve[3] / sprat.resolution) * sprat.resolution;
  assert.equal(sprat.band,0);
  for (const [rank,site,pool] of [[0,5,5],[22.5,36,22],[45,66,38],[72.5,89,49],[100,111,59],[119,111,59]]) {
    assert.equal(Catalog.firstSaleQuote(sprat.id,mid,rank,'site'),site);
    assert.equal(Catalog.firstSaleQuote(sprat.id,mid,rank,'pooled'),pool);
  }
  assert.equal(Catalog.firstSaleQuote(sprat.id,heavy,100,'site'),118);
  assert.equal(Catalog.firstSaleQuote(sprat.id,heavy,100,'pooled'),63);
  for (const row of Catalog.species) {
    const middle=Catalog.massMg(row.id,'plain',[.5,.5,.5]);
    const base=Catalog.saleQuote(row.id);
    assert.equal(Catalog.firstSaleQuote(row.id,middle,100,undefined),base);
    assert.equal(Catalog.firstSaleQuote(row.id,null,100,'site'),base);
    assert.equal(Catalog.firstSaleQuote(row.id,middle,100,'North Market'),base);
    const trained=Catalog.firstSaleQuote(row.id,middle,45,'site');
    const expert=Catalog.firstSaleQuote(row.id,middle,100,'site');
    if(row.method==='survey'||row.value==='legendary')assert.equal(expert,base);
    else {
      assert.equal(trained,Math.round(66*(100+8*row.band)/100));
      assert.equal(expert,Math.round(111*(100+8*row.band)/100));
    }
  }
});
