'use strict';
const {sourcePath}=require('../source.cjs');
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const {createRequire}=require('node:module');
const Catalog=require(sourcePath('fishing_catalog'));
const Cast=require(sourcePath('fishing_cast'));
const Hydro=require(sourcePath('hydrology'));

// Keep crest, shore, bridge and basin five tiles apart or less. Only
// hydrology is synthetic, so the real cast and patch paths make the decision.
const path=sourcePath('boat_routes');
const sandbox={require:createRequire(path),module:{},LivingChannels:{profile:m=>m.local},LivingIslands:{profile:()=>null},
  Hydrology:{...Hydro,
    navigationAt:()=>null,
    poolAt:(m,x,y)=>x>=9&&x<=12&&y===10?m.pool:null,
    sample:(m,x,y)=>{
      const i=Math.floor(y)*m.w+Math.floor(x);
      return {ice:Hydro.iceAt(m,x,y),bodyId:'test-river',reachId:'test-reach',
        hazard:m.rapid===i&&x%1===.5&&y%1===.5?'rapids':null,deck:m.bridgeWater.has(i),
        footing:'wade',kind:m.stream?'stream':'river'};
    },
  }};
vm.runInNewContext(fs.readFileSync(path,'utf8'),sandbox,{filename:path});
const Routes=sandbox.module.exports;
const tile=(x,y=10)=>y*24+x;
const afloat={x:10,y:10,boatId:'mine',hull:'riverboat'},target={x:11,y:10},shore={x:8,y:10};
function river(name='Split Tooth',boat=true,stream=false){
  const w=24,n=w*w;
  const m={w,h:w,pool:{name,boat},stream,t:new Uint8Array(n),b:new Uint8Array(n),reg:new Uint8Array(n).fill(7),
    boatWater:new Uint8Array(n),solid:new Uint8Array(n),waterBed:new Uint8Array(n),bridgeWater:new Map(),
    hydrology:{ice:new Map()},livingWaters:true,pal:[]};
  for(let x=9;x<18;x++)for(let y=stream?10:8;y<=(stream?10:13);y++){
    const i=tile(x,y);
    m.t[i]=4;m.b[i]=12;m.waterBed[i]=stream?3:5;m.boatWater[i]=stream?0:1;
  }
  return m;
}

test('riverboat basin enforces an open, same-pool stance including distant inspection',()=>{
  const m=river();
  assert.equal(Routes.fishableWater(m,afloat,target).quietPool,'Split Tooth');
  assert.equal(Routes.shoreCastClear(m,8,10,11,10),false);
  for(const stand of [shore,{x:10,y:10,wading:true},{...afloat,swimming:true},{...afloat,mounted:true},
    {...afloat,x:13},{...afloat,hull:'canoe'},{...afloat,hull:'coastal-skiff'},{...afloat,hull:undefined},
    {...afloat,boatId:undefined},{...afloat,hull:'offshore-boat'}]){
    assert.equal(Routes.fishableWater(m,stand,target),null);
    assert.equal(Routes.inspectCastOpportunity(m,stand,target),null);
  }
  m.bridgeWater.set(tile(10),10);
  assert.equal(Routes.fishableWater(m,afloat,target),null);
  m.bridgeWater.clear();
  m.hydrology.ice.set(tile(10),'stable');
  m.hydrology.ice.set(tile(11),'hole');
  assert.equal(Routes.fishableWater(m,{x:10,y:10},target),null);
  assert.equal(Routes.waterProfile(m,11,10).patchReachable,false);
  m.hydrology.ice.clear();
  m.waterBed[tile(11)]=1;
  assert.equal(Routes.fishableWater(m,afloat,target),null);
});

test('rapid at either tile centre blocks unmeasured beds, ice holes and wading',()=>{
  const m=river();
  m.pool=null;
  m.waterBed.fill(0);
  assert.ok(Routes.fishableWater(m,afloat,target));
  for(const x of [10,11]){
    m.rapid=tile(x);
    assert.equal(Routes.fishableWater(m,afloat,target),null);
    assert.equal(Routes.fishableWater(m,{x:10,y:10,wading:true},target),null);
    m.hydrology.ice.set(tile(10),'stable');
    m.hydrology.ice.set(tile(11),'hole');
    assert.equal(Routes.shoreCastClear(m,10,10,11,10),false);
    m.hydrology.ice.clear();
  }
  assert.equal(Routes.waterProfile(m,11,10).patchReachable,false);
});

function context(site,skill=90){
  return {site,profile:site,skill,tackle:'plain',access:site.access,hull:site.boatId?'riverboat':undefined};
}
const locations=[
  ['Slate Narrows','snow-char'],['Split Tooth','fell-trout'],['White Stair','snow-char'],
  ['Kell Gate','furnace-trout'],['Shale Chute','fell-trout'],
];
test('quiet pockets produce ordinary active, expiring, depletable patches from their legal side',()=>{
  for(const [name,boat,stream] of [...locations.map(([name])=>[name,true,false]),
    ['North Spill',false,false],['Tarn Steps',false,false],['Stream 01 steps',false,true]]){
    const m=river(name,boat,stream),profile=(x,y)=>Routes.waterProfile(m,x,y);
    if(!boat)m.boatWater.fill(0);
    const candidates=[9,10,11,12].map(x=>({x,y:10,...Routes.fishableWater(m,boat?afloat:shore,{x,y:10})}));
    for(const water of candidates){
      assert.equal(water.quietPool,name);
      assert.ok(Catalog.eligible(context(water,0)).some(row=>!row.denominator));
      assert.ok(Catalog.waterClue(context(water)).startsWith(name));
      if(name==='North Spill')assert.ok(Catalog.eligible(context(water)).some(r=>r.key==='snow-char'));
    }
    const actor={uid:'test'},start=Date.UTC(2027,0,1);
    const visible=(now,world)=>Cast.patches(actor,0,candidates,profile,now,world);
    const open=visible(start,{});
    assert.ok(open.length,name);
    const patch=open[0];
    const world={fishingWater:{[patch.patchCell.join(',')]:patch.patchExpires}};
    assert.ok(!visible(start,world).some(w=>w.patchCell.join(',')===patch.patchCell.join(',')));
    assert.ok(!visible(patch.patchExpires,world).some(w=>w.patchId===patch.patchId));
    assert.ok(visible(start+72000,world).length);
  }
});

test('existing exact discovery on an overlapping quiet bank keeps its identity',()=>{
  const m=river('Stream 18 steps',false,true);
  m.local={discoveryId:'fish-rillglass-dace',bodyId:'stream-18',reachId:'stream-18',region:3,
    habitat:'gravel-inflow',salinity:'fresh',depth:'shallow',openWater:false};
  const site=Routes.fishableWater(m,shore,target);
  assert.equal(site.discoveryId,m.local.discoveryId);
  assert.equal(site.bodyId,m.local.bodyId);
  assert.equal(site.waterHabitat,m.local.habitat);
});

function distribution(ctx){
  const weights={};
  for(let i=0;i<1800;i++){
    const row=Catalog.candidate(ctx,{species:(i+.5)/1800,legendary:.99});
    weights[row.key]=(weights[row.key]||0)+1;
  }
  return weights;
}

test('only eligible residents gain relative weight, once, with rare uplift at two sites',()=>{
  for(const [name,focus] of locations){
    const site=Routes.fishableWater(river(name),afloat,target);
    const ctx=context(site);
    assert.deepEqual(Catalog.eligible({...ctx,hull:'canoe'}),[]);
    assert.deepEqual(Catalog.eligible({...ctx,access:'shore'}),[]);
    if(focus!=='snow-char')assert.ok(!Catalog.eligible(context(site,0)).some(r=>r.key===focus));
    const control=distribution(context({...site,gorge:false})),pool=distribution(ctx);
    const ordinary=focus==='snow-char'?'ice-smelt':'reed-perch';
    const ratio=k=>(pool[k]/pool[ordinary])/(control[k]/control[ordinary]);
    assert.ok(Math.abs(ratio(focus)-1.5)<.035,name);
    if(ordinary==='reed-perch'){
      const rare=name==='Split Tooth'||name==='Kell Gate';
      assert.ok(Math.abs(ratio('old-whiskers')-(rare?1.15:1))<.04,name);
    }
  }
});

test('upper band gains a quarter in relative weight, with unchanged draw count and maxima',()=>{
  const ctx=context(Routes.fishableWater(river(),afloat,target));
  const id='fish-fell-trout',row=Catalog.get(id),standard='spinner-standard';
  const rate=site=>{
    let above=0;
    for(let i=0;i<5000;i++)if(Catalog.massMg(id,standard,[(i+.5)/5000,.5,.5],site)>=row.curve[3])above++;
    return above/(5000-above);
  };
  assert.ok(Math.abs(rate(ctx)/rate(undefined)-1.25)<.01);
  for(const rig of ['plain',standard,'spinner-advanced']){
    const max=[.999999,.999999,.01];
    assert.equal(Catalog.massMg(id,rig,max,ctx),Catalog.massMg(id,rig,max));
    const draws=[.88,.95,.1];
    assert.equal(Catalog.massMg(id,rig,draws,{...ctx,hull:'canoe'}),Catalog.massMg(id,rig,draws));
    assert.ok(Catalog.validMass(id,Catalog.massMg(id,rig,draws,ctx)));
  }
});
