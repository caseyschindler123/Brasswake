const assert=require('node:assert/strict');
const {test}=require('node:test');
const Cast=require('../src/fishing_cast');
const Catalog=require('../src/fishing_catalog');
const Habitats=require('../src/fishing_habitats');
const Records=require('../src/fishing_records');
const Tackle=require('../src/fishing_tackle');
const Geography=require('../src/geography');
const BoatRoutes=require('../src/boat_routes');
const Boats=require('../src/personal_boats');

test('all poles have distinct limits and the highest can keep the largest authored mass',()=>{
  const limits=Tackle.poles.map(row=>row.maxMg);
  assert(limits.every((value,index)=>index===0||value>limits[index-1]));
  const top=Math.max(...Catalog.species.map(row=>row.ceiling));
  assert(Tackle.withinLimit(limits.at(-1),top));
  for(const limit of limits){
    assert(Tackle.withinLimit(limit,limit));
    assert(!Tackle.withinLimit(limit,limit+1));
  }
});

function landing(actor,world,sequence){
  const castId=world+':'+actor.uid+':cast:'+sequence;
  actor.fishingCast={actor:actor.uid,world,sequence,last:{
    id:castId,status:'landed',endedAt:1_000_000+sequence,
    landing:{sequence,species:'fish-harbor-sprat',massMg:20_000,region:1,skill:10,tackle:'plain',
      destination:{owner:actor.uid,world,access:'shore'}},
  }};
  return castId;
}

test('personal full-box receipts preserve exactly one landing through reload, swap, release and death handoff',()=>{
  const actor={uid:'angler',gold:1};
  const first=Records.recordTimed(actor,0,landing(actor,0,1));
  const id=landing(actor,0,2);
  const second=Records.recordTimed(actor,0,id,'pending');
  assert(Cast.deferLanding(actor,0,id));
  const saved=JSON.parse(JSON.stringify(actor));
  assert.equal(Records.carriedCount(saved,0),1);
  assert.equal(Records.offering(saved,0,second.catchId),null);
  assert.equal(Records.recordTimed(saved,0,id,'pending'),null);
  assert.equal(Records.finishPendingCatch(saved,0,id,{decision:'keep',capacity:1}),null);
  assert.equal(Records.finishPendingCatch(saved,0,id,{decision:'keep',capacity:1,replaceId:first.catchId}).catchId,second.catchId);
  assert(Cast.resolvePendingLanding(saved,0,id,'kept'));
  assert.equal(Records.stock(saved,0)[0].catchId,second.catchId);
  const third=landing(saved,0,3);
  assert(Records.recordTimed(saved,0,third,'pending'));
  assert(Cast.deferLanding(saved,0,third));
  const removed=Records.finishPendingCatch(saved,0,third,{decision:'release'});
  assert(removed.catchId);
  assert.equal(removed.pending,undefined);
  assert(Cast.resolvePendingLanding(saved,0,third,'released'));
  assert.equal(Records.finishPendingCatch(saved,0,third,{decision:'release'}),null);
  assert.equal(Records.page(saved,0,'fish-harbor-sprat').landed,3);
  assert.equal(Records.stock(saved,0).length,1);
  assert.deepEqual(Records.stock(saved,1),[]);
});

test('freshwater legends have real shore or boat approaches on their specified native bodies',()=>{
  const [w,h]=Geography.size;
  const map={w,h,t:new Uint8Array(w*h),b:new Uint8Array(w*h),solid:new Uint8Array(w*h),
    reg:new Uint8Array(w*h),freshwater:new Set(),pal:[{}]};
  const wished=Catalog.species.filter(row=>Habitats.entry(row.key)?.bodies);
  const approaches=new Map();
  Geography.forEachFreshwater((x,y,water)=>{
    if(!water)return;
    const index=y*w+x;
    map.t[index]=4;
    map.freshwater.add(index);
  });
  Geography.forEachFreshwater((x,y,water)=>{
    if(!water)return;
    const worldWater={...water,waterHabitat:water.habitat,access:'shore'};
    for(const row of wished){
      if(approaches.get(row.key)?.has(water.bodyId)||!row.grounds.includes(water.habitat))continue;
      const fits=Habitats.waterMatches(row.key,worldWater)||Habitats.waterMatches(row.key,{...worldWater,access:'boat'});
      if(!fits)continue;
      for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
        if(dx*dx+dy*dy>25||!Geography.land(x+dx,y+dy))continue;
        if(!BoatRoutes.shoreCastClear(map,x+dx,y+dy,x,y))continue;
        if(!approaches.has(row.key))approaches.set(row.key,new Map());
        approaches.get(row.key).set(water.bodyId,{water:[x,y],stance:[x+dx,y+dy]});
      }
    }
  });
  for(const row of wished){
    for(const body of Habitats.entry(row.key).bodies){
      assert(approaches.get(row.key)?.has(body),row.key+' '+body);
    }
    assert(!Habitats.waterMatches(row.key,{bodyId:'unrelated-water',region:row.regions[0],access:'shore'}));
  }
});

test('marine legends use only named or bounded reachable water, with the Highwatch cold-shelf alternative',()=>{
  const [w,h]=Geography.size;
  const map={w,h,t:new Uint8Array(w*h),b:new Uint8Array(w*h),solid:new Uint8Array(w*h),
    reg:new Uint8Array(w*h),freshwater:new Set(),pal:[{}]};
  map.boatWater=new Uint8Array(w*h);
  for(const id of ['western-warm-current','black-sand-islet','shingle-reef','highwatch-outer-shelf']){
    const {x,y}=id==='highwatch-outer-shelf'?{x:1647,y:220}:Boats.waters.find(site=>site.id===id);
    for(let dy=-20;dy<=20;dy++)for(let dx=-20;dx<=20;dx++){
      const tx=x+dx,ty=y+dy;
      if(!Geography.land(tx,ty)){
        map.boatWater[ty*w+tx]=1;
        map.t[ty*w+tx]=4;
      }
      map.reg[ty*w+tx]=id==='highwatch-outer-shelf'?7:Geography.region(tx,ty);
    }
    const row=Catalog.species.find(row=>{
      const rule=Habitats.entry(row.key);
      return rule?.sites?.includes(id)||id==='highwatch-outer-shelf'&&rule?.bounds;
    });
    let found=null;
    for(let dy=-12;dy<=12&&!found;dy++)for(let dx=-12;dx<=12&&!found;dx++){
      const tx=x+dx,ty=y+dy;
      const site=BoatRoutes.fishableWater(map,{x:tx+1,y:ty,hull:'offshore-boat',boatId:1},{x:tx,y:ty});
      if(site && row.grounds.includes(site.waterHabitat) && Habitats.waterMatches(row.key,site))found=site;
    }
    assert(found,row.key);
    assert(!Habitats.waterMatches(row.key,{...found,access:'shore'}));
  }
});

test('every new pole, lure grade and new legendary entry has its own tracked raster reference',()=>{
  const {readFileSync}=require('node:fs');
  const {join}=require('node:path');
  const png=Buffer.from([137,80,78,71,13,10,26,10]);
  const paths=[
    ...Tackle.poles.map(pole=>Tackle.icon('pole',pole.id)),
    ...Catalog.tackles.map(lure=>Tackle.icon('lure',lure.id)),
    ...Catalog.species.map(row=>Catalog.catchImage(row.id)).filter(path=>path?.includes('/legends/')),
  ];
  assert.equal(new Set(paths).size,paths.length);
  for(const path of paths)assert.deepEqual(readFileSync(join(__dirname,'..',path)).subarray(0,8),png,path);
});

test('named magic applies only to equipped gear and keeps the ordinary cast defaults',()=>{
  assert.deepEqual(Tackle.castEffects('starter-pole','plain'),{hookMs:0,lossFactor:1,biteBonus:0});
  assert.deepEqual(Tackle.castEffects('storm-pole','island-jig'),{hookMs:120,lossFactor:1,biteBonus:0.04});
  assert.deepEqual(Tackle.castEffects('bluewater-pole','flooded-jerkbait'),
    {hookMs:0,lossFactor:0.8*0.85,biteBonus:0});
  assert.match(Tackle.describe('storm-pole').details.join(' '),/Stormglass/);
  assert.match(Tackle.describe('bluewater-pole').details.join(' '),/Tidebound/);
  assert.match(Tackle.describeLure(Catalog.tackle('island-jig')).details[0],/Lanternflash.*4 percentage points/);
  assert.match(Tackle.describeLure(Catalog.tackle('flooded-jerkbait')).details[0],/Floodmark.*15%/);
});
