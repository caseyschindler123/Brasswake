'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Water=require('../../src/world/water_passages');
const Hydro=require('../../src/hydrology');
const Geography=require('../../src/geography');
const worlds=require('../../src/character_worlds');

test('a revision-one sailor keeps cargo and exposure while awaiting the new surface transaction',()=>{
  const a=worlds.fresh(),prior=a.worlds[0];
  prior.watersRevision=1;
  prior.slots[0]={uid:'sailor',pos:[1307,669],boats:{active:1,fleet:[{owner:'sailor',world:0,
    hull:'riverboat',id:1,x:1307,y:669,instability:.42,hold:['cargo']}]}};
  const saved=worlds.normalize(JSON.parse(JSON.stringify(a)));
  assert.equal(saved.worlds[0].watersRevision,1);
  assert.deepEqual(saved.slots[0].boats,prior.slots[0].boats);
  assert.equal(saved.worlds[1].watersRevision,2);
});

test('each fitted crest runs fast, its own pool runs slow, and a stream stays wadeable',t=>{
  t.after(()=>Geography.selectWaters(false));
  const atlas=Geography.selectWaters(true),[w,h]=Geography.size;
  const m={w,h,t:new Uint8Array(w*h),b:new Uint8Array(w*h),pal:[],freshwater:new Set(),livingWaters:true};
  Geography.forEachFreshwater((x,y)=>{
    const i=y*w+x;m.freshwater.add(i);m.t[i]=4;m.b[i]=12;
  });
  const state=Hydro.prepare(m,atlas);
  const sites=[...state.lines.values()].flatMap(line=>line.pools||[]);
  assert.equal(sites.length,31);
  assert.equal(sites.filter(p=>p.boat).length,5);
  assert.equal(sites.filter(p=>p.reach==='highwatch-trunk'&&p.boat).length,3);
  for(const gate of require('../../src/world/living_channels').gorges){
    for(const bank of [gate.upperBerth,gate.lowerBerth])assert.equal(Hydro.insideGorge(m,...bank),false);
  }
  for(const p of sites){
    const {x,y,px,py}=p;
    const crest=Hydro.sample(m,x+.5,y+.5);
    assert.equal(crest.hazard,'rapids',p.name);
    assert.equal(Hydro.poolAt(m,px,py)?.name,p.name,p.name);
    assert.equal(Hydro.poolAt(m,x,y),null,p.name);
    if(p.boat){
      assert.ok(Hydro.insideGorge(m,px,py),p.name+' pool');
      assert.ok(Hydro.insideGorge(m,x,y),p.name+' crest');
    }
    const flow=Hydro.currentAt(m,px+.5,py+.5);
    assert.ok(Math.hypot(flow.x,flow.y)<.26,p.name);
    if(crest.kind==='stream')assert.equal(crest.footing,'wade',p.name);
    assert.equal(Hydro.danger(m,x,y,'canoe'),3,p.name);
    assert.equal(Hydro.danger(m,x,y,'riverboat'),0,p.name);
  }
});

test('a rough-water return arrow retraces turns without inventing a route on load',()=>{
  const t=[];
  assert.equal(Water.retreat(t,44,5,3),'');
  assert.equal(Water.retreat(t,8,5,1),'');
  assert.equal(Water.retreat(t,9,5,2),'←');
  assert.equal(Water.retreat(t,10,4,3),'↙');
  assert.equal(Water.retreat(t,10,4,3,(x,y)=>[x-y,x+y]),'←');
  assert.equal(Water.retreat(t,9,5,2),'←');
  assert.equal(Water.retreat(t,8,5,0),'');
  assert.equal(Water.retreat(t,20,5,2),'');
  for(let x=0;x<=150;x++)Water.retreat(t,x,2,x?3:0);
  assert.equal(t.length,0);
});

test('open water, a sheltered landing and a fresh pond use different exposure rules',()=>{
  const w=480,h=480,n=w*h;
  const m={w,h,t:new Uint8Array(n).fill(4),b:new Uint8Array(n),freshwater:new Set(),hydrology:{}};
  for(let x=0;x<w;x++)for(let y=0;y<h;y++)if(x<60||x>=420||y<60||y>=420)m.t[y*w+x]=1;
  assert.equal(Hydro.exposure(m,62,232),0);
  assert.equal(Hydro.exposure(m,240,240),4);
  const seen=new Set();
  for(let x=62;x<240;x++)seen.add(Hydro.exposure(m,x,230));
  assert.deepEqual([...seen],[0,1,2,3,4]);
  m.freshwater.add(240*w+240);
  assert.equal(Hydro.exposure(m,240,240),0);
  for(const [id,zones] of [['canoe',[0,1,2,3,3]],['riverboat',[0,0,1,2,3]],
    ['fishing-lugger',[0,0,0,1,2]],['coastal-skiff',[0,0,0,1,2]],['offshore-boat',[0,0,0,0,0]]])
    assert.deepEqual(zones.map((_,i)=>Water.risk(id,i)),zones,id);
});

test('a red crossing allows two seconds of grace and six to escape without resetting yellow exposure',()=>{
  const boat={};
  for(let i=0;i<63;i++)assert.equal(Water.advance(boat,3,.125),false);
  assert.equal(Water.advance(boat,3,.125),true);
  const mixed={};
  for(let i=0;i<112;i++)assert.equal(Water.advance(mixed,2,.125),false);
  assert.ok(Math.abs(mixed.instability-.5)<.001);
  const saved=structuredClone(mixed);
  for(let i=0;i<23;i++)assert.equal(Water.advance(saved,3,.125),false);
  assert.equal(Water.advance(saved,3,.125),true);
  assert.deepEqual([.7,.9,1.38].map(speed=>Water.risk('canoe',0,speed)),[1,2,3]);
});

test('a warning allows retreat, caps stalled frames and preserves the remaining time across reload',()=>{
  let boat={};
  for(let i=0;i<80;i++)assert.equal(Water.advance(boat,1,.125),false);
  assert.equal(Water.advance(boat,3,9000),false);
  assert.equal(boat.chopTime,.125);
  for(let i=0;i<15;i++)Water.advance(boat,3,.125);
  assert.equal(boat.instability,0);
  for(let i=0;i<24;i++)Water.advance(boat,3,.125);
  assert.ok(Math.abs(boat.instability-.5)<.001);
  boat=JSON.parse(JSON.stringify(boat));
  for(let i=0;i<25;i++)Water.advance(boat,0,.125);
  assert.equal(boat.instability,0);
  for(let i=0;i<207;i++)assert.equal(Water.advance(boat,2,.125),false);
  assert.equal(Water.advance(boat,2,.125),true);
});
