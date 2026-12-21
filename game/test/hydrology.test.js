const test=require('node:test');
const assert=require('node:assert/strict');
const Atlas=require('../src/world_atlas');
const Geography=require('../src/geography');
const Hydrology=require('../src/hydrology');
const BoatRoutes=require('../src/boat_routes');

const [w,h]=Atlas.size;
function surveyedMap() {
  const m={w,h,t:new Uint8Array(w*h),b:new Uint8Array(w*h),solid:new Uint8Array(w*h),
    pal:[{}, {liquid:'lava'}],freshwater:new Set(),bridgeWater:new Map()};
  Geography.forEachFreshwater((x,y)=>{
    const i=y*w+x;
    m.t[i]=4;m.b[i]=12;m.freshwater.add(i);
  });
  Hydrology.prepare(m,Atlas);
  return m;
}
let surveyed;
const map=()=>surveyed??=surveyedMap();

test('all 45 authored streams use stable identities and end at a distinct receiver',()=>{
  const ids=Geography.streamReaches.map(r=>r.bodyId);
  assert.equal(ids.length,45);
  assert.equal(new Set(ids).size,45);
  const receivers=new Map(ids.map(id=>[id,Geography.streamCourse(id).receiver]));
  const drainage=new Map(Geography.drainage().map(node=>[node.id,node]));
  for(const {rank,receivers} of drainage.values())for(const receiver of receivers)
    assert.ok(drainage.get(receiver).rank<rank);
  for(const id of ids){
    const course=Geography.streamCourse(id);
    assert.ok(course.points.length>=2,id);
    assert.ok(course.receiver&&course.receiver!==id,id);
    const seen=new Set([id]);
    let downstream=course.receiver;
    while(receivers.has(downstream)){
      assert.ok(!seen.has(downstream),'no drainage cycle at '+id);
      seen.add(downstream);
      downstream=receivers.get(downstream);
    }
    const [x,y]=course.points.at(-1);
    const water=Geography.freshwaterAt(x,y);
    if(course.receiver==='sea')assert.equal(Geography.land(x,y),false);
    else assert.equal(water?.reachId===course.receiver||water?.bodyId===course.receiver,true,id);
  }
});

test('four mountain lakes are distinct and the trunk grows into a riverboat channel',()=>{
  const m=map();
  const lakes=[[1340,299],[1462,290],[1355,351],[1501,499]];
  assert.equal(new Set(lakes.map(([x,y])=>Hydrology.sample(m,x,y).bodyId)).size,4);
  for(const [x,y] of lakes){
    assert.equal(Hydrology.sample(m,x,y).kind,'lake');
    assert.deepEqual(Hydrology.currentAt(m,x,y),{x:0,y:0});
  }
  assert.equal(Hydrology.navigationAt(m,1355,351),null);
  const [x,y]=Geography.northReaches[0].points.find(([x,y])=>y>1020&&y<1150);
  const channel=Hydrology.navigationAt(m,x,y);
  assert.equal(channel.reachId,'highwatch-trunk');
  assert.equal(channel.riverboatOnly,true);
  assert.ok(Hydrology.currentAt(m,x,y).y>0);
  assert.equal(Hydrology.sample(m,1163,1389).bodyId,'central-lake');
});

test('stream contact is runnable and rejects all hulls',()=>{
  const m=map(), stream=Geography.streamReaches[8], at=Geography.streamCourse(stream.bodyId).points[4];
  const sample=Hydrology.sample(m,...at);
  assert.equal(sample.kind,'stream');
  assert.equal(sample.depth,'shallow');
  assert.equal(sample.footing,'wade');
  assert.equal(Hydrology.navigationAt(m,...at),null);
  assert.ok(Math.hypot(...Object.values(Hydrology.currentAt(m,...at)))>.4);
});

test('deck footing is dry and bridge clearance remains part of navigation',()=>{
  const m=map(), x=1136,y=1614,i=y*w+x;
  const type=m.t[i], clearance=m.bridgeWater.get(i);
  assert.ok(Hydrology.navigationAt(m,x,y));
  try{
    m.t[i]=6;m.bridgeWater.set(i,4);
    assert.equal(Hydrology.sample(m,x,y).footing,'dry');
    assert.equal(Hydrology.sample(m,x,y).underlyingWater,true);
    assert.equal(Hydrology.navigationAt(m,x,y).clearance,4);
  }finally{
    m.t[i]=type;
    if(clearance===undefined)m.bridgeWater.delete(i);else m.bridgeWater.set(i,clearance);
  }
});

test('committed lake ice provides stable footing, holes and open reservations',()=>{
  const m=map(), lake='highwatch-north-lake';
  const [x,y]=[1501,499], i=y*w+x;
  const state={frozenBodyIds:[lake,'central-lake','highwatch-river'], holes:[i+1,i+2],keepOpen:[i+2]};
  assert.equal(Hydrology.applyIce(m,state),true);
  assert.equal(Hydrology.applyIce(m,state),false);
  assert.equal(Hydrology.iceAt(m,x,y),'stable');
  assert.equal(Hydrology.sample(m,x,y).footing,'dry');
  assert.equal(Hydrology.iceAt(m,x+1,y),'hole');
  assert.equal(Hydrology.iceAt(m,x+2,y),'open');
  assert.equal(Hydrology.iceAt(m,1163,1389),'open');
  assert.equal(Hydrology.applyIce(m),true);
  assert.equal(Hydrology.iceAt(m,x,y),'open');
});

test('unprepared maps keep legacy channels and exclude lava from water contact',()=>{
  const channel={riverboatOnly:true};
  const m={w:3,h:3,t:new Uint8Array(9),b:new Uint8Array(9),pal:[{}, {liquid:'lava'}],
    riverNavigation:new Map([[4,channel]])};
  m.t[1]=4;m.b[1]=1;
  assert.equal(Hydrology.navigationAt(m,1,1),channel);
  assert.equal(BoatRoutes.riverAt(m,1,1),channel);
  assert.equal(Hydrology.sample(m,1,0).underlyingWater,false);
  assert.equal(Hydrology.sample(m,1,0).footing,'blocked');
  assert.deepEqual(Hydrology.currentAt(m,1,0),{x:0,y:0});
  assert.equal(Hydrology.applyIce(m,{frozenBodyIds:['unknown']}),false);
});
