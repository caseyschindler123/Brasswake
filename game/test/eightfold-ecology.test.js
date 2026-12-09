const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Geography=require('../src/geography');
const WorldAtlas=require('../src/world_atlas');
const Expansion=require('../src/world_expansion_save');
const Farm=require('../src/farm');
const Ecology=require('../src/outdoor_ecology');
const Fishing=require('../src/fishing_catalog');
const View=require('../src/field_guide_view');

function journal(size) {
  const source=fs.readFileSync(require.resolve('../src/field_journal'),'utf8');
  const rules=vm.runInNewContext(source+'\nFieldJournal',{Geography:{size},require:path=>require('../src/'+path)});
  rules.installEcology(Ecology);
  rules.installFishing(Fishing);
  return rules;
}
const copy=value=>JSON.parse(JSON.stringify(value));

test('named rivers carry their own regional profile through the expanded geography',()=>{
  const expected={Kell:['Kell Inflow',6],Haverly:['Haverly Inflow',3],'Four Fords':['Four Fords Outlet',4]};
  for(const [name,points] of WorldAtlas.rivers){
    const tile=points.slice(1,-1).map(at=>Geography.freshwaterAt(...at)).find(p=>p?.name===expected[name][0]);
    assert.ok(tile,name);
    assert.equal(tile.region,expected[name][1]);
    assert.equal(tile.bodyId,'central-lake');
  }
  const river=Geography.freshwaterAt(...WorldAtlas.tallyport[3]);
  const mouth=Geography.freshwaterAt(...WorldAtlas.estuary[1]);
  assert.deepEqual([river.name,river.region,river.salinity,river.bodyId],['Tallyport River',1,'fresh','central-lake']);
  assert.deepEqual([mouth.name,mouth.region,mouth.salinity,mouth.bodyId],['Tallyport Estuary',1,'brackish','central-lake']);
  assert.equal(river.outlet,true);
  assert.equal(mouth.outlet,true);
  assert.equal(Geography.surveyedWater(410,510),true);
});

test('the small waters retain profile variety and independent pool identities',()=>{
  const bodies=new Map(), wildPools=new Set();
  Geography.forEachFreshwater((x,y,p)=>{
    if(p.bodyId.startsWith('wild-pool:'))wildPools.add(p.bodyId);
    const profiles=bodies.get(p.name)||new Set();
    profiles.add(p.habitat);bodies.set(p.name,profiles);
  });
  assert.equal(wildPools.size,WorldAtlas.pools.length);
  for(const [site,profile] of [
    ['Meadow Pond','meadow-pond'],['Reed Pond','reed-pond'],['Freshwater Pocket','freshwater-pocket'],
    ['Cold Spring Pond','spring-pond'],['North Lake','north-lake'],['Aldermoot Run','river-pool'],
    ['Cave-mouth Pool','cave-outflow'],['Cave-mouth Pool','cave-pool'],['Four Fords Outlet','silt-outlet'],
  ])assert.ok(bodies.get(site)?.has(profile),site+' needs '+profile);
});

test('expanded guide water hints prefer a charted fit over a closer incompatible place',()=>{
  const J=journal(Geography.size);
  const fish=J.species('fishing','fish.marsh-pike');
  const pond={id:'freshwater-pocket',region:2,access:'shore',waterHabitat:'freshwater-pocket',depth:'shallow',charted:true,x:5,y:1};
  const mislead={id:'near-river',region:2,access:'shore',waterHabitat:'river-riffle',depth:'shallow',x:2,y:1};
  assert.equal(J.fishingClue(fish,2,[mislead,pond],{x:1,y:1}).water,pond);
  assert.equal(J.fishingClue(fish,2,[mislead],{x:1,y:1}),null);
  const shark=J.species('fishing','fish.porbeagle');
  const shelf={id:'shelf-break',region:1,waterHabitat:'shelf-break',depth:'deep',boatRequired:true,x:15,y:1};
  assert.equal(J.fishingClue(shark,1,[{...shelf,access:'shore'}],{x:1,y:1}),null);
  assert.ok(J.fishingClue(shark,1,[{...shelf,access:'boat'}],{x:1,y:1}));
});

test('earlier map cells retain counts and once-per-life behavior without blocking new heat',()=>{
  const old=journal([768,1152]), current=journal(Geography.size), actor={fishlog:{'Harbor Sprat':4}};
  const source={kind:'seen',book:'plants',id:'fungus-oyster',source:'farm:ecology:h:fungus:0'};
  const site={space:'world',region:1};
  for(let i=0;i<192;i++)assert.equal(old.record(actor,{...source,generation:i+1,
    site:{...site,x:i%32*24,y:Math.floor(i/32)*24}}).changed,true);
  const loaded=copy(actor), before=current.page(loaded,'plants',source.id);
  assert.equal(before.total,192);
  assert.equal(before.cells.length,192);
  assert.ok(before.cells.every(c=>c.space==='earlier-map'));
  assert.equal(current.record(loaded,{...source,generation:192,site:{...site,x:1017,y:2082}}).changed,false);
  assert.equal(current.record(loaded,{...source,generation:193,site:{...site,x:1017,y:2082}}).changed,true);
  const after=current.page(copy(loaded),'plants',source.id);
  assert.equal(after.total,193);
  assert.equal(after.cells.filter(c=>c.space==='earlier-map').length,192);
  assert.deepEqual(copy(after.cells.filter(c=>c.space==='world')),[{space:'world',region:1,x:1008,y:2064,count:1}]);
  assert.deepEqual(copy(current.page(loaded,'fishing','fish.harbor-sprat').cells),[]);
  const rendered=View.history(after,{mapSize:Geography.size,region:String,esc:String,range:()=>'',earlierRange:()=>'<img alt="Earlier world map">'},[1]);
  assert.match(rendered,/Earlier map sightings/);
  assert.match(rendered,/earlier map 0, 0/);
});

test('household v10 farm positions migrate using their saved population identity',()=>{
  const farm=Farm.create();
  const live=[641,1101], oats=[351,902], animal=[650,1005];
  farm.patches['ecology:i:plant:0']={id:'plant-reedmace',pos:live,life:12};
  farm.patches['1:reid-oats']={pos:oats,at:380000};
  farm.sightings.hart={pos:animal,life:31,attempt:{step:2}};
  const old={wv:3,slots:[null],farm};
  Expansion.migrateWorld(old);
  assert.deepEqual(farm.patches['ecology:i:plant:0'],{id:'plant-reedmace',pos:Geography.fromTownSurvey(2,...live),life:12});
  assert.deepEqual(farm.patches['1:reid-oats'],{pos:Geography.fromTownSurvey(1,...oats),at:380000});
  assert.deepEqual(farm.sightings.hart,{pos:Geography.fromTownSurvey(2,...animal),life:31,attempt:{step:2}});
  const reopened=copy(old);
  Expansion.migrateWorld(reopened);
  assert.deepEqual(reopened,old);
});
