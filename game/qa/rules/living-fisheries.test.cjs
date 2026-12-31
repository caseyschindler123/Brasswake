'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../../src/fishing_catalog');
const habitats = require('../../src/fishing_habitats');
const seasons = require('../../src/economy/fishing_seasons');
const living = require('../../src/economy/living_fisheries');
const casts = require('../../src/fishing_cast');
const records = require('../../src/fishing_records');

function context(d,angler={uid:'pilot'}) {
  const site={livingWaters:true,region:d.region,salinity:d.salinity,depth:d.depth==='middle'?'mid':d.depth,
    waterHabitat:d.habitat,access:d.access,openWater:d.access==='boat',patchReachable:true};
  if(d.site==='western-canyon')site.groundId=d.site;
  else {
    site.discoveryId=d.id;
    if(d.site==='highwatch-east-tarn')site.bodyId=d.site;
    else if(d.site==='four-fords'||d.site.startsWith('stream-'))site.reachId=d.site;
    else site.islandId=d.site;
  }
  const phase=d.phase==='twilight'?'dawn':d.phase==='oar'?'night':d.phase||'day';
  return {site,profile:site,skill:d.gate,access:d.access,world:0,angler,
    calendar:{year:1,day:1,phase,season:'winter',fraction:.52},
    hull:d.access==='boat'?'offshore-boat':undefined,
    tackle:catalog.tackles.find(t=>t.family===d.family&&t.grade==='basic').id};
}
const chosen=(ctx,legendary=0)=>catalog.candidate(ctx,{legendary,species:.54});
const has=(ctx,id)=>catalog.eligible(ctx).some(row=>row.id===id);
const move=(ctx,changes)=>{
  const site={...ctx.site,...changes};
  return {...ctx,site,profile:site};
};

test('existing legends, old maps and guided encounters retain their original precedence',()=>{
  const old=catalog.species.filter(r=>!r.discovery);
  assert.equal(old.length,75);
  assert.equal(old.filter(r=>r.denominator).length,12);
  assert.equal(living.discoveries.length,10);
  const site={bodyId:'central-lake',region:4,waterHabitat:'lake-cove',access:'shore',livingWaters:true};
  const ctx={profile:site,site,skill:45,tackle:'grain-basic',access:'shore',calendar:{phase:'dusk',season:'autumn',day:5,year:1}};
  assert.equal(chosen({...ctx,fieldVisit:'fish-bellwater-tench'},.8).id,'fish-bellwater-tench');
  assert.equal(chosen(ctx,.009).id,'fish-bellwater-tench');
  assert.notEqual(chosen(ctx,.011).id,'fish-bellwater-tench');
  for(const d of living.discoveries){
    const c=context(d);
    assert.equal(has({...c,site:undefined},d.id),false);
    assert.equal(has(move(c,{livingWaters:false}),d.id),false);
    assert.equal(catalog.waterClue(move(c,{livingWaters:false})),null);
  }
});

test('all ten pursuits require their actual site, access, rig, layer, skill and window',()=>{
  for(const d of living.discoveries){
    const c=context(d);
    const row=chosen(c);
    assert.equal(row?.id,d.id);
    assert.equal(catalog.pursuit(c,row),d.id);
    assert.equal(catalog.pursuit(c,{privateCatch:true}),null);
    assert.ok(catalog.catchImage(d.id));
    assert.equal(catalog.catchImage(d.id),catalog.catchImage('fish-'+d.art));
    assert.ok(catalog.validMass(d.id,catalog.massMg(d.id,c.tackle,[.8,.9,.3])));
    assert.equal(catalog.fromName(d.name).id,d.id);
    assert.ok(habitats.waterMatches(d.key,c.site));
    assert.equal(habitats.entry(d.key).discoveryId,d.id);
    const anon=catalog.preview(c);
    assert.equal(anon.unidentified,true);
    assert.ok(!JSON.stringify(anon).includes(d.name));
    assert.ok(!catalog.waterClue(c).includes(d.name));
    assert.ok(catalog.preview(c,{knownLegends:[d.id]}).available.some(r=>r.id===d.id));
    assert.ok(!chosen(c,.99).denominator);
    const negatives=[
      {...c,skill:d.gate-1},{...c,tackle:'plain'},{...c,tackle:'survey'},{...c,layer:'surface'===row.layers[0]?'bottom':'surface'},
      {...c,access:c.access==='shore'?'boat':'shore'},{...c,calendar:null},
      move(c,{discoveryId:undefined,groundId:'nearby'}),move(c,{islandId:'O4',reachId:'other',bodyId:'other',groundId:'wrong'}),
      move(c,{region:d.region===5?2:5}),move(c,{salinity:'brackish'}),move(c,{patchReachable:false}),
      move(c,{depth:d.depth==='deep'?'middle':'deep'}),move(c,{iceHole:123}),
    ];
    if(c.access==='boat')negatives.push({...c,hull:'fishing-lugger'},move(c,{openWater:false}));
    if(d.phase)negatives.push({...c,calendar:{...c.calendar,phase:['day','oar'].includes(d.phase)?'dusk':'day'}});
    for(const [i,bad] of negatives.entries())assert.equal(has(bad,d.id),false,d.key+' negative '+i);
    for(const season of ['spring','summer','autumn','winter']){
      const x={...c,calendar:{...c.calendar,season}};
      const threshold=(d.season===season?1.5:1)/d.denominator;
      assert.equal(chosen(x,threshold-.000001)?.id,d.id);
      assert.notEqual(chosen(x,threshold+.000001)?.id,d.id);
    }
  }
  const oar=context(living.discoveries.find(d=>d.site==='R3'));
  for(const [phase,layer,expected] of [['day','deep',true],['day','middle',false],['night','middle',true],['night','deep',false]])
    assert.equal(has({...oar,calendar:{...oar.calendar,phase},layer},'fish-the-soundless-oar'),expected);
});

test('assistance follows terminal cast identity and reserves a real hook opportunity',()=>{
  const d=living.discoveries.find(d=>d.site==='R1'), c=context(d), actor=c.angler;
  let now=100;
  function play(kind,draw,expected){
    now+=1000000;
    const row=chosen(c,draw);
    assert.equal(row.id===d.id,expected);
    const candidate={id:row.id,kind,tackle:c.tackle,pursuit:catalog.pursuit(c,row)};
    const cast=casts.reserve(actor,0,{target:{x:10,y:10},patch:{id:'water',cell:[10,10],expires:now+30000},
      candidate,context:{},skill:70,difficulty:1,draw:0},now,{});
    assert.ok(cast);
    assert.equal(living.settle(actor,0,cast),false);
    if(kind==='bite')casts.activate(actor,0,cast.id,cast.readyAt);
    let ended=casts.resolve(actor,0,cast.id,{now:cast.readyAt+750,elapsed:750});
    if(kind==='bite'){
      assert.equal(ended.status,'hooked');
      assert.equal(living.settle(actor,0,ended),false);
      ended=casts.land(actor,0,cast.id,{landed:false,now:cast.readyAt+850});
    }
    assert.equal(living.settle(actor,1,ended),false);
    assert.equal(living.settle({...actor,uid:'second'},0,ended),false);
    const result=living.settle(actor,0,ended);
    assert.equal(living.settle(actor,0,ended),false);
    return result;
  }
  for(let i=0;i<6;i++)assert.ok(play('quiet',.9,false));
  assert.equal(living.odds(d,c),2/30);
  assert.equal(living.odds(d,{...c,world:1}),1/30);
  assert.equal(living.odds(d,{...c,angler:{uid:'other'}}),1/30);
  for(let i=0;i<6;i++)assert.ok(play('quiet',.9,false));
  assert.equal(living.odds(d,c),1);
  assert.match(catalog.waterClue(c),/focused/);
  for(const kind of ['quiet','break']){
    assert.equal(play(kind,.999,true),false);
    assert.equal(living.odds(d,c),1);
  }
  assert.ok(play('bite',.999,true));
  assert.equal(living.odds(d,c),1/30);
  assert.equal(records.page(actor,0,d.id).landed,0);
});

test('seasonal centers move within ordinary habitat ranges, preserving legacy weights and run gates',()=>{
  for(const row of catalog.species.filter(r=>!r.denominator))for(const season of ['spring','summer','autumn','winter']){
    const station=seasons.preferred(row.key,season);
    assert.ok(row.grounds.includes(station),row.key+' '+station);
  }
  function weight(id,season,habitat,changes={}) {
    const site={livingWaters:true,waterHabitat:habitat,region:3,...changes};
    return seasons.abundance(catalog.get('fish-'+id),{site,profile:site,calendar:{season,year:1,day:1,phase:'day'}});
  }
  assert.equal(weight('great-pike','spring','lake-weed'),1.5);
  assert.equal(weight('great-pike','summer','lake-weed'),.75);
  assert.equal(weight('great-pike','summer','lake-channel'),1.5);
  assert.equal(weight('great-pike','summer','lake-weed',{livingWaters:false}),1);
  assert.equal(weight('brown-trout','summer','river-pool',{reachId:'stream-26'}),1.5);
  assert.equal(weight('brown-trout','summer','river-pool',{reachId:'stream-25'}),.75);
  assert.equal(weight('atlantic-mackerel','winter','cold-shelf'),1.5);
  assert.equal(weight('atlantic-mackerel','summer','cold-shelf'),.75);
  for(const year of [1,2]){
    const calendar={year,season:'spring',phase:'night',day:1};
    const run=seasons.opportunities(calendar,7).find(e=>e.kind==='smelt');
    const site={region:7,reachId:'highwatch-east-tarn-outlet',waterHabitat:'river-pool',livingWaters:true};
    const c={profile:site,site,calendar,tackle:'plain',skill:30,access:'shore'};
    assert.ok(!has(c,'fish-ice-smelt'));
    calendar.day=run.startDay;
    assert.ok(has(c,'fish-ice-smelt'));
    assert.equal(seasons.abundance(catalog.get('fish-ice-smelt'),c),3);
    assert.ok(!has(move(c,{reachId:'isolated'}),'fish-ice-smelt'));
    assert.ok(!has(move(c,{poolId:'pond',waterHabitat:'cold-inflow'}),'fish-ice-smelt'));
    calendar.day=run.endDay;
    assert.equal(seasons.abundance(catalog.get('fish-ice-smelt'),c),1.5);
    assert.equal(seasons.abundance(catalog.get('fish-ice-smelt'),move(c,{livingWaters:false})),2);
    calendar.phase='day';
    assert.ok(!has(c,'fish-ice-smelt'));
  }
});
