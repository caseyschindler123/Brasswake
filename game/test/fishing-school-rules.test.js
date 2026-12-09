const test = require('node:test');
const assert = require('node:assert/strict');
const Catalog = require('../src/fishing_catalog');
const Finds = require('../src/fishing_rewards');
const Schools = require('../src/fishing_schools');

const school = kind => ({id:kind+'-test',kind,generation:'["world",1844760]'});
const find = (id,rank,region,roll,kind,settlement={kept:true,rareRigAwarded:false,collectorOpportunity:false}) =>
  Finds.select({
    id:'0:c-test:cast:1',status:'landed',skill:rank,
    context:{region,school:kind?school(kind):null},
    candidate:{kind:'bite',id:'fish-'+id,find:{version:1,roll,seed:12345}},
  },settlement,(rarity,tier,slot,_,options)=>({
    id:options.id,rarity,tier,slot,name:rarity+' gear',equipment:{enchantment:options.fishingMagic ? {level:1} : null},
  }));
const cut = (row,index) => Math.round(row.curve[index]/row.resolution)*row.resolution;
const magnitude = (row,rig,draw) => Catalog.massMg(row.id,rig,[draw(),draw(),draw()]);
const prng = seed => () => ((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);

function water(profile,region,skill,extra={}) {
  return {profile,region,skill,tackle:'plain',access:'boat',time:.5,...extra};
}
function rates(context,samples=20000) {
  const counts = {};
  for(let n=0;n<samples;n++){
    const result=Catalog.candidate(context,{species:(n+.5)/samples,legendary:.999});
    if(result)counts[result.key]=(counts[result.key]||0)+1;
  }
  return Object.fromEntries(Object.entries(counts).map(([name,count])=>[name,count/samples]));
}
function checkRelative(context,kind,target,comparison,multiple,samples) {
  const bare = rates(context,samples);
  const active = rates({...context,school:school(kind)},samples);
  assert.deepEqual(Object.keys(active),Object.keys(bare));
  assert.ok(bare[target]>0 && bare[comparison]>0);
  const ratio=(active[target]/active[comparison])/(bare[target]/bare[comparison]);
  assert.ok(Math.abs(multiple-ratio)<.015,String(ratio));
}

test('river seam eligibility follows the occupied tile across sub-tile drift', () => {
  const boat={id:1,world:0,hull:'riverboat',x:1310.24,y:1341.11};
  const water={
    worldId:0,access:'boat',boatId:1,stance:[1310,1341],x:1310,y:1340,
    patchReachable:true,patchId:'kell:proof',patchExpires:60000,waterTile:[1310,1340],
    patchTiles:[[1310,1340]],patchCell:[1310,1340],patchFootprint:[[1310,1340]],
    region:6,name:'Kell Inflow',waterHabitat:'cold-inflow',salinity:'fresh',bodyId:'central-lake'
  };
  assert.deepEqual(Schools.at(water,boat),{id:'kell-cold-bend',kind:'seam',generation:'kell:proof'});
  assert.equal(Schools.at(water,{...boat,x:1310.51}),null);
});

test('only a valid school stamp affects already-eligible fish selection', () => {
  for(const kind of ['seam','shelf','trophy'])assert.equal(Catalog.schoolKind(school(kind)),kind);
  for(const bad of [null,{},school('unknown'),{...school('seam'),generation:''},
    {...school('seam'),generation:0},{...school('seam'),generation:'a'.repeat(385)},
    {...school('seam'),id:'invalid\nkey'}])assert.equal(Catalog.schoolKind(bad),null);

  checkRelative(water('river-pool',4,45),'seam','old-whiskers','reed-perch',1.5);
  checkRelative(water('cold-inflow',6,45,{tackle:'fly-standard'}),'seam','grayling','snow-char',1.5);
  checkRelative(water('gravel-inflow',3,45,{tackle:'fly-standard'}),'seam','grayling','stream-dace',1.5);
  const shore=water('river-pool',4,100,{access:'shore'});
  assert.deepEqual(rates({...shore,school:school('seam')},1000),rates(shore,1000));
  const early=water('river-pool',4,20,{school:school('seam')});
  assert.ok(!Catalog.eligible(early).some(row=>row.key==='old-whiskers'));
  const wrongRegion=water('cold-inflow',8,45);
  assert.deepEqual(rates({...wrongRegion,school:school('seam')},1000),rates(wrongRegion,1000));
});

test('midrank shelf groups favor existing species within actual region and depth', () => {
  checkRelative(water('shelf-break',1,70,{tackle:'feather-standard'}),'shelf','blue-whiting','channel-herring',2);
  checkRelative(water('cold-shelf',7,70,{tackle:'vertical-standard'}),'shelf','copper-pollock','lantern-halibut',2);
  checkRelative(water('deep-slope',7,70,{tackle:'strip-standard'}),'shelf','blue-whiting','black-scabbardfish',2);
  const invalid=water('shelf-break',2,70);
  assert.deepEqual(rates({...invalid,school:school('shelf')},1000),rates(invalid,1000));
  const north=water('cold-shelf',7,70,{school:school('shelf'),tackle:'float-basic'});
  assert.ok(!Catalog.eligible(north).some(row=>row.key==='porbeagle'));
  const bank=water('outer-bank',1,70,{school:school('shelf'),tackle:'feather-standard',layer:'surface'});
  assert.ok(!Catalog.eligible(bank).some(row=>row.key==='blackfin-tuna'));
  assert.ok(Catalog.eligible({...bank,time:.75}).some(row=>row.key==='blackfin-tuna'));
});

test('trophy schools preserve independent legends and the swordfish depth clock', () => {
  const canyon=water('canyon',1,100,{layer:'deep',tackle:'strip-standard'});
  checkRelative(canyon,'trophy','north-atlantic-swordfish','black-scabbardfish',2);
  const same = {...canyon,school:school('trophy'),time:.9};
  assert.deepEqual(rates(same,1000),rates({...same,school:null},1000));
  const current=water('warm-current',1,100,{time:.75,tackle:'baitfish-standard'});
  for(const context of [current,{...current,school:school('trophy')}]) {
    assert.equal(Catalog.candidate(context,{species:0,legendary:.00499}).key,'starwake-sail');
    assert.notEqual(Catalog.candidate(context,{species:0,legendary:.005}).key,'starwake-sail');
    assert.notEqual(Catalog.candidate({...context,skill:45},{species:0,legendary:0})?.key,'starwake-sail');
  }
});

test('a school appends only valid draws and retains the greater complete species sample', () => {
  const row=Catalog.get('fish-lantern-halibut');
  const rig='vertical-advanced';
  const first = Catalog.massMg(row.id,rig,[.3,.7,.1]);
  const sample=Catalog.massMg(row.id,rig,[.2,.95,.1]);
  let draws=[.249999,.2,.95,.1];
  assert.equal(Catalog.schoolMass(row.id,rig,first,school('seam'),()=>draws.shift()),sample);
  assert.deepEqual(draws,[]);
  draws=[.25,.2,.95,.1];
  assert.equal(Catalog.schoolMass(row.id,rig,first,school('seam'),()=>draws.shift()),first);
  assert.equal(draws.length,3);
  draws=[.499999,.2,.95,.1];
  assert.equal(Catalog.schoolMass(row.id,rig,first,school('trophy'),()=>draws.shift()),sample);
  draws=[.50,.2,.95,.1];
  assert.equal(Catalog.schoolMass(row.id,rig,first,school('trophy'),()=>draws.shift()),first);
  assert.equal(draws.length,3);
  draws=[0,NaN,.95,.1];
  assert.equal(Catalog.schoolMass(row.id,rig,first,school('trophy'),()=>draws.shift()),first);
  const unused=()=>{throw Error('No appended randomness for this input');};
  assert.equal(Catalog.schoolMass(row.id,rig,first,school('shelf'),unused),first);
  assert.equal(Catalog.schoolMass(row.id,rig,first,null,unused),first);
  assert.equal(Catalog.schoolMass(row.id,rig,42,school('seam'),unused),42);
  const lamprey=Catalog.massMg('fish-brook-lamprey','survey',[.5,.5,.5]);
  assert.equal(Catalog.schoolMass('fish-brook-lamprey','survey',lamprey,school('trophy'),unused),lamprey);
});

test('school-tuned empirical weight tails retain the existing rig distributions', t => {
  const row=Catalog.get('fish-lantern-halibut');
  const volume=150000, probes=[3,4], series=[];
  for(const [kind,prob] of [['seam',.25],['trophy',.50]]) {
    for(const rig of ['vertical-basic','vertical-standard','vertical-advanced','float-advanced']) {
      const random=prng(0x8edf2a45), base=[0,0], larger=[0,0];
      for(let n=0;n<volume;n++){
        const first=magnitude(row,rig,random);
        const result=Catalog.schoolMass(row.id,rig,first,school(kind),random);
        assert.ok(result>=first && Catalog.validMass(row.id,result));
        for(let i=0;i<probes.length;i++){
          const cue=cut(row,probes[i]);
          if(first<cue)base[i]++;
          if(result<cue)larger[i]++;
        }
      }
      for(let i=0;i<probes.length;i++){
        const f=base[i]/volume, g=larger[i]/volume;
        assert.ok(Math.abs(g-((1-prob)*f+prob*f*f))<.0035,[kind,rig,i,f,g].join(' '));
      }
      series.push(kind+'/'+rig+' '+base.map((n,i)=>((1-n/volume)*100).toFixed(2)+'→'+((1-larger[i]/volume)*100).toFixed(2)).join(' '));
    }
  }
  t.diagnostic(series.join('; '));
});

test('v2 first sale uses the higher rounded-mass premium once and leaves old quotes exact', () => {
  const sprat=Catalog.get('fish-harbor-sprat'), halibut=Catalog.get('fish-lantern-halibut');
  const quote=(row,mass,version)=>Catalog.firstSaleQuote(row.id,mass,100,'site',version,school('trophy'));
  assert.equal(quote(sprat,cut(sprat,3)-sprat.resolution,2),111);
  assert.equal(quote(sprat,cut(sprat,3),2),128);
  assert.equal(quote(sprat,cut(sprat,4)-sprat.resolution,2),128);
  assert.equal(quote(sprat,cut(sprat,4),2),150);
  assert.equal(quote(halibut,cut(halibut,3),2),148);
  assert.equal(quote(halibut,cut(halibut,4),2),174);
  assert.equal(quote(halibut,cut(halibut,4),1),135);
  assert.equal(quote(halibut,cut(halibut,4),undefined),135);
  assert.equal(quote(halibut,cut(halibut,4),3),135);
  assert.equal(Catalog.firstSaleQuote(sprat.id,cut(sprat,4),100,'pooled',2),80);
  for(const id of ['fish-bellwater-tench','fish-starwake-sail','fish-brook-lamprey']){
    const row=Catalog.get(id);
    for(const v of [undefined,1,2])
      assert.equal(Catalog.firstSaleQuote(row.id,cut(row,4),100,'site',v),Catalog.saleQuote(row.id));
  }
});

test('rare windows extend from the no-find tail at earned effective rank only', () => {
  const species='atlantic-blue-marlin';
  for(const [rank,from,ordinary,seam,trophy] of [
    [0,.10,.10,.10,.10],[20,.145,.145,.145,.145],
    [45,.175,.179,.18,.179],[70,.21,.22,.2225,.22],
    [95,.25,.275,.28125,.275],[100,.26,.295,.30375,.305],
  ]) {
    for(const [kind,limit] of [[null,ordinary],['seam',seam],['trophy',trophy]]) {
      assert.equal(find(species,rank,8,limit,kind),null);
      if(limit>from){
        assert.equal(find(species,rank,8,from,kind).kind,'rare');
        assert.equal(find(species,rank,8,limit-1e-8,kind).kind,'rare');
      }
      for(const roll of [0,.081,.133,.203])
        assert.deepEqual(find(species,rank,8,roll,kind),find(species,rank,8,roll,null));
    }
  }
  assert.equal(find('harbor-sprat',100,1,.18,'seam'),null);
  assert.equal(find('harbor-sprat',100,1,.179999,'seam').ref.value.rarity,'rare');
  assert.equal(find('harbor-sprat',100,1,.179,'trophy'),null);
  assert.equal(find('north-atlantic-swordfish',100,1,.304,'trophy').kind,'rare');
});

test('school optional finds preserve exclusions and the fixed seeded rarity grade', () => {
  const ok={kept:true,rareRigAwarded:false,collectorOpportunity:false};
  const species='atlantic-blue-marlin';
  for(const bad of [{...ok,kept:false},{...ok,rareRigAwarded:true},{...ok,collectorOpportunity:true}])
    assert.equal(find(species,100,1,.302,'trophy',bad),null);
  for(const id of ['starwake-sail','brook-lamprey'])assert.equal(find(id,100,8,0,'trophy'),null);
  const original=find(species,100,1,.29,null);
  const extension=find(species,100,1,.302,'trophy');
  assert.deepEqual(original,extension);
  assert.ok(['rare','epic','legendary'].includes(extension.ref.value.rarity));
});

test('only a qualified bluewater species and its source buy the landed weight once',()=>{
  const stamp={kind:'trophy',id:'western-warm-current',generation:'active-1'};
  const marlin='fish-atlantic-blue-marlin',mg=483100000;
  const quote=(site,version=2,skill=100)=>Catalog.firstSaleQuote(marlin,mg,skill,'pooled',version,site);
  assert.equal(quote(stamp),416);
  assert.equal(quote(null),92);
  assert.equal(quote({...stamp,id:'western-canyon'}),92);
  assert.equal(quote({...stamp,kind:'shelf'}),92);
  assert.equal(quote(stamp,1),quote(null,1));
  assert.equal(quote(stamp,2,20),quote(null,2,20));
  assert.equal(Catalog.firstSaleQuote('fish-channel-herring',129000,100,'pooled',2,stamp),59);
});
