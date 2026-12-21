const { test } = require('node:test');
const assert = require('node:assert/strict');
const Surface = require('../src/seasonal_surface');

const day = 5400000;
const world = date => ({calendar:{elapsedMs:date*day},slots:[null,null,null,null,null]});
function lakeMap() {
  const cells = [
    {bodyId:'small',region:8,habitat:'meadow-pond'},
    {bodyId:'big',region:7,kind:'lake'},
    {bodyId:'warm',region:1,habitat:'meadow-pond'},
    {bodyId:'channel',region:7,reachId:'stream',habitat:'meadow-pond'},
    {bodyId:'harbor',region:7,kind:'lake',salinity:'brackish'},
    {bodyId:'outlet',region:7,kind:'lake',outlet:true}
  ];
  return { w:6,h:1,freshwater:new Set(cells.keys()),hydrology:{
    profileAt:x=>({salinity:'fresh',...cells[x]}),ice:new Map(),iceRevision:0
  }};
}
const hydro = {
  sample:(m,x)=>m.hydrology.profileAt(x),
  applyIce(m,{frozenBodyIds,holes}) {
    const target=new Map();
    for(const i of m.freshwater)if(frozenBodyIds.has(this.sample(m,i).bodyId))
      target.set(i,holes.has(i)?'hole':'stable');
    m.hydrology.ice=target;
    m.hydrology.iceRevision++;
  }
};

test('ice edges use open-left, closed-right foreground intervals across years',()=>{
  const between=(a,b)=>Surface.events(null,a*day,b*day,day);
  assert.deepEqual(between(30.99,31).map(e=>e.phase),['ponds']);
  assert.deepEqual(between(31,32.99),[]);
  const all=between(31,79);
  assert.deepEqual(all.map(e=>e.atMs/day),[33,39,71,73,79]);
  assert.equal(new Set(all.map(e=>e.id)).size,all.length);
  assert.deepEqual(between(39,40),[]);
});
test('freeze small waters first, preserving channels, warm water and occupied bodies',()=>{
  const m=lakeMap(), w=world(31);
  const frozen=()=>[...Surface.mask(m,w,hydro,day).frozenBodyIds];
  assert.deepEqual(frozen(),['small']);
  w.calendar.elapsedMs=33*day;
  assert.deepEqual(frozen(),['small','big']);
  w.slots[3]={boats:{fleet:[{x:1,y:0}]}};
  w.slots[4]={pos:[0,0],waterFooting:'swim'};
  assert.deepEqual(frozen(),[]);
  w.slots[4].waterFooting=null;
  assert.deepEqual(frozen(),['small']);
  w.calendar.elapsedMs=39*day;
  assert.deepEqual(frozen(),[]);
});
test('landing, moving a boat and removing it trigger a fresh check of all occupants',()=>{
  const m=lakeMap(), w=world(35);
  const swimmer=w.slots[0]={pos:[1,0],waterFooting:'swim'};
  const owner=w.slots[3]={boats:{fleet:[{id:4,x:1,y:0}]}};
  const read=()=>Surface.mask(m,w,hydro,day);
  const first=read();
  assert.equal(Surface.released(m,first.deferred,0,swimmer,hydro),false);
  swimmer.waterFooting=null;
  assert.equal(Surface.released(m,first.deferred,0,swimmer,hydro),true);
  const second=read();
  assert.equal(second.frozenBodyIds.has('big'),false);
  assert.equal(Surface.released(m,second.deferred,3,owner,hydro),false);
  owner.boats.fleet[0].x=0;
  assert.equal(Surface.released(m,second.deferred,3,owner,hydro),true);
  const moved=read();
  assert.deepEqual([...moved.frozenBodyIds],['big']);
  owner.boats.fleet=[];
  assert.equal(Surface.released(m,moved.deferred,3,owner,hydro),true);
  assert.equal(read().frozenBodyIds.size,2);
});
test('a pending cast protects only the affected body until it settles',()=>{
  const m=lakeMap(), w=world(39);
  w.iceHoles=[1];
  w.slots[2]={cast:{id:'pending',context:{waterTile:[1,0],iceHole:1}}};
  const update=()=>{
    Surface.reserveCasts(m,w,hydro,slot=>slot.cast);
    hydro.applyIce(m,Surface.mask(m,w,hydro,day));
    return [...m.hydrology.ice];
  };
  assert.deepEqual(update(),[[1,'hole']]);
  delete w.slots[2].cast;
  assert.deepEqual(update(),[]);
  assert.equal(w.iceReservations,undefined);
  w.calendar.elapsedMs=34*day;
  w.slots[2].cast={id:'waiting',context:{waterTile:[1,0]}};
  assert.deepEqual(update(),[[0,'stable']]);
});
test('speculation cannot change live ice, holes, or its revision on rejection or write failure',()=>{
  const m=lakeMap(), w=world(35);
  w.iceHoles=[1,1,-1,3,NaN,99999];
  const draft=structuredClone(w);
  assert.equal(Surface.stage(m,draft,hydro,(shadow,next)=>{
    assert.deepEqual([...shadow.hydrology.ice],[[0,'stable'],[1,'hole']]);
    assert.deepEqual(next.iceHoles,[1]);
    return false;
  },day),false);
  assert.equal(m.hydrology.iceRevision,0);
  assert.equal(m.hydrology.ice.size,0);
  assert.equal(w.iceHoles.length,6);
  hydro.applyIce(m,Surface.mask(m,w,hydro,day));
  draft.calendar.elapsedMs=39*day;
  assert.equal(Surface.stage(m,draft,hydro,()=>true,day),true);
  assert.deepEqual(draft.iceHoles,[]);
  assert.equal(m.hydrology.ice.get(1),'hole');
});
test('thaw repairs inactive returns and goods, preserving rider, hull, swimmer and local spaces',()=>{
  const w=world(39), wet=()=>[1,0], bank=()=>[3,2], needs=p=>p[0]===1;
  w.slots=[
    {pos:wet(),horse:{id:1},remains:{x:1,y:0,loot:7}},
    {pos:wet(),dungeon:{back:wet()},deathPending:{at:wet()},surfaceBodies:{a:{x:1,y:0}}},
    {pos:wet(),boats:{active:1,fleet:[{id:1,cargo:[77]}]}},
    {pos:wet(),waterFooting:'swim',stamina:9},
    {pos:wet(),cave:{back:wet()},interior:{back:[8.5,6.2]}}
  ];
  w.adventurers={people:[{at:wet()},{at:wet(),scene:'room'}]};
  const original=structuredClone(w);
  assert.equal(Surface.recover(w,needs,()=>null),false);
  assert.deepEqual(w,original);
  assert.equal(Surface.recover(w,needs,bank),true);
  const [rider,away,pilot,swimmer,cave]=w.slots;
  assert.deepEqual(rider,{pos:bank(),horse:{id:1},remains:{x:3,y:2,loot:7}});
  assert.deepEqual([away.pos,away.dungeon.back,away.deathPending.at],[wet(),bank(),bank()]);
  assert.deepEqual(away.surfaceBodies.a,{x:3,y:2});
  assert.deepEqual([pilot,swimmer],original.slots.slice(2,4));
  assert.deepEqual([cave.pos,cave.cave.back,cave.interior.back],[wet(),bank(),[8.5,6.2]]);
  assert.deepEqual(w.adventurers.people.map(p=>p.at),[bank(),wet()]);
  const saved=structuredClone(w);
  assert.equal(Surface.recover(w,needs,()=>assert.fail('repeat repair')),true);
  assert.deepEqual(w,saved);
});
