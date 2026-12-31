'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Islands = require('../../src/world/living_islands');
const Boats = require('../../src/boat_routes');
const Fish = require('../../src/fishing_catalog');

// An open ocean isolates the island masks from mainland route fitting.
function sea(){
  const w=2176,h=3264,layer=()=>new Uint8Array(w*h);
  return {w,h,t:layer().fill(4),reg:layer(),b:layer(),seen:layer(),surface:layer(),
    solid:layer(),keep:layer(),o:layer(),pal:Array.from({length:13},()=>({})),
    freshwater:new Set(),occ:new Map(),props:[],waterBed:layer(),shoreField:layer()};
}

test('island profiles are absent on earlier worlds and on invalid cells',()=>{
  const m={w:40,h:40};
  assert.equal(Islands.prepare(m),null);
  assert.equal(Islands.profile(m,0,0),null);
  assert.equal(Islands.profile({w:2176,h:3264},300,250),null);
  Islands.fitBed(m);
  assert.deepEqual(m,{w:40,h:40});
});

test('all 24 landings retain a return path, ordinary fish and the intended depth profile',()=>{
  const m=sea(),{w}=m,steps=[-w,w,1,-1];
  const ix=(x,y)=>y*w+x,xy=i=>[i%w,Math.floor(i/w)];
  // A protected grid cell and ferry must remain untouched even inside a mask.
  const blocked=ix(693,2164),ferry=ix(692,2164);
  m.occ.set(blocked,{kind:'boat'});
  m.ferries=[{path:[xy(ferry)]}];
  const state=Islands.prepare(m);
  assert.equal(Islands.prepare(m),state);
  for(const i of [blocked,ferry]){
    assert.equal(m.t[i],4);
    assert.equal(Islands.profile(m,...xy(i)),null);
  }
  assert.equal(state.sites.length,24);
  assert.equal(new Set(state.sites.map(s=>s.id)).size,24);
  assert.equal(state.sites.filter(s=>s.id.startsWith('N')).length,12);
  assert.equal(state.sites.filter(s=>s.id.startsWith('O')).length,8);
  assert.equal(state.sites.filter(s=>s.id.startsWith('R')).length,4);
  assert.equal(new Set(Array.from(state.water.values(),p=>p.groundId)).size,16);
  Islands.fitBed(m);
  assert.equal(state.fringe,null);
  Boats.prepare(m);
  for(const {cells,art} of state.ridges){
    assert.equal(art.kind,'sc_ridge0');
    assert.ok(cells.length);
    assert.ok(cells.every((i,k)=>m.t[i]===9&&m.solid[i]&&(!k||i>cells[k-1])));
  }
  const walking=i=>!m.solid[i]&&m.t[i]!==4;
  const catches=new Map();
  for(const site of state.sites){
    const {id,landing}=site,land=ix(...landing);
    const remote=id.startsWith('R'),hull=remote?'offshore-boat':'coastal-skiff';
    assert.ok(walking(land)&&m.seen[land],id);
    assert.equal(Islands.profile(m,...landing),null,id);
    const visited=new Set([land]);
    for(const i of visited)for(const d of steps)if(walking(i+d))visited.add(i+d);
    if(site.bank)assert.ok(visited.has(ix(...site.bank)),id);
    if(site.trail)assert.ok(site.trail.every(([u,v])=>{
      const i=ix(site.x+u,site.y+v);
      return steps.concat(0).some(d=>visited.has(i+d));
    }),id+' trail');
    const moorings=steps.filter(d=>{
      const [x,y]=xy(land+d);
      return Boats.passable(m,x,y,hull)&&Boats.suitableLanding(m,{id:1,x,y,land:landing,hull},[],landing);
    });
    assert.ok(moorings.length,id+' mooring');
    const start=site.berth||xy(land+moorings[0]);
    const pilot={id:1,hull,x:start[0],y:start[1]};
    assert.deepEqual(Boats.islandBearing(m,pilot,[],site),start,id);
    const occupied=moorings.map((d,n)=>{const [x,y]=xy(land+d);return {x,y,id:2+n,hull}});
    assert.equal(Boats.islandBearing(m,pilot,occupied,site),null,id+' occupied');
    assert.equal(Boats.islandBearing(m,{...pilot,x:landing[0],y:landing[1]},[],site),null,id+' ashore');
    if(site.berth)assert.ok(moorings.includes(ix(...site.berth)-land),id);
    assert.ok(moorings.some(d=>{
      const i=land+d,[x,y]=xy(i),heading=[-w,1,w,-1].indexOf(d)*2;
      const boat={id:1,x,y,land:landing,hull};
      for(let k=0;k<9;k++){
        const a=xy(i+k*d),b=xy(i+(k+1)*d);
        if(!Boats.skiffRouteStep(m,boat,...a,...b,heading,[])||
          !Boats.skiffRouteStep(m,boat,...b,...a,(heading+4)%8,[]))return false;
      }
      return true;
    }),id+' approach and departure');
    let starter=false,shallow=false,deep=false;
    for(const [i,p] of state.water){
      if(p.islandId!==id)continue;
      const [x,y]=xy(i),level=m.waterBed[i]&7;
      assert.equal(Islands.profile(m,x,y),p);
      assert.equal(p.salinity,Fish.habitats[p.habitat].salinity);
      if(level>0&&level<=3)shallow=true;
      if(level>=4)deep=true;
      if(p.discoveryId&&p.openWater&&p.depth==='deep'&&Boats.passable(m,x,y,hull))
        catches.set(id,p.discoveryId);
      if(level<4||starter&&!p.discoveryId)continue;
      for(const d of steps)for(let j=1;j<=5;j++){
        const bank=i+j*d;
        if(!visited.has(bank)||!Boats.shoreCastClear(m,...xy(bank),x,y))continue;
        if(p.discoveryId)catches.set(id,p.discoveryId);
        if(!p.discoveryId&&Fish.eligible({profile:p.habitat,skill:0,time:.45,access:'shore'}).length)starter=true;
      }
    }
    assert.ok(starter,id+' ordinary shore cast');
    assert.ok(shallow&&deep,id+' varied bed');
  }
  assert.deepEqual(Object.fromEntries(catches),{
    O5:'fish-kilnfin',R1:'fish-sunspindle',R2:'fish-ring-lantern',
    R3:'fish-the-soundless-oar',R4:'fish-cairn-mirror'
  });
  assert.equal(Islands.profile(m,301,252).salinity,'fresh');
  assert.equal(Islands.profile(m,301,252).openWater,false);
  assert.ok(!Boats.passable(m,301,252));
  assert.equal(Islands.profile(m,301+w,251),null);
  assert.equal(Islands.profile(m,300.5,252),null);
});
