
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Dungeons=require('../src/dungeons');
const Diagonal=require('../src/dungeon_diagonal');
const Combat=require('../src/live_combat');
const Loot=require('../src/creature_loot');

const cardinals=[[1,0],[-1,0],[0,1],[0,-1]];
const index=(m,[x,y])=>y*m.w+x;
const shoulders=({x,y})=>cardinals.map(([dx,dy])=>[x+dx,y+dy]);

function survey(map){
  const gates=new Set(map.entities.flatMap(e=>e.cells||[]).map(p=>index(map,p)));
  const blocked=new Set(map.entities.filter(e=>!['dmon','keeper','dtravel'].includes(e.kind))
    .map(e=>index(map,[e.x,e.y])));
  const mobs=map.entities.filter(e=>e.huntDistrict&&Dungeons.combatProfile(e).hostile);
  const wet=(x,y)=>x<0||y<0||x>=map.w||y>=map.h||![1,4].includes(map.tiles[y*map.w+x]);
  const opaque=(x,y)=>map.opaque[y*map.w+x]||gates.has(y*map.w+x);
  const notice=Combat.RULES.noticeRange;
  function seen([x,y],extra=0){
    return mobs.filter(e=>Math.hypot(x-e.x,y-e.y)<=notice+extra&&Combat.clearLine(x,y,e.x,e.y,opaque));
  }
  function surveyRoute(open=false,exclude=()=>false){
    const queue=[map.entry],came=new Map([[index(map,map.entry),null]]);
    for(let i=0;i<queue.length;i++){
      const p=queue[i];
      for(const [dx,dy] of cardinals){
        const q=[p[0]+dx,p[1]+dy],key=index(map,q);
        if(wet(...q)||came.has(key)||(!open&&gates.has(key))||
          (blocked.has(key)&&!(open&&gates.has(key)))||exclude(q)||
          !Diagonal.fixtureClear(map,...p,...q)||!Diagonal.sameFloorStep(map.flights,p,q))continue;
        came.set(key,p);
        queue.push(q);
      }
    }
    const reachable=point=>came.has(index(map,point));
    const path=target=>{
      if(!reachable(target))return null;
      const result=[];
      for(let p=target;p;p=came.get(index(map,p)))result.unshift(p);
      return result;
    };
    return {queue,reachable,path};
  }
  return {seen,surveyRoute,mobs};
}

test('Ice Halls and Sealed Stacks keep 8 quiet layouts and 6 reciprocal connections',()=>{
  const proposed=[
    [7,[[114,72,36],[102,104,44],[156,76,46],[148,124,61]]],
    [8,[[80,68,29],[124,80,41],[106,90,43],[136,110,58]]],
  ];
  let links=0;
  for(const [r,floors] of proposed)for(const [f,[w,h,population]] of floors.entries()){
    const m=Dungeons.build(r,f),label=m.name,{seen,surveyRoute}=survey(m);
    assert.deepEqual([m.w,m.h],[w,h],label);
    const {queue,reachable}=surveyRoute();
    const homes=m.entities.filter(e=>e.huntDistrict);
    const creatures=m.entities.filter(e=>['dmon','keeper'].includes(e.kind));
    assert.equal(creatures.length,population,label);
    assert.ok(queue.length/homes.length>=70&&queue.length/homes.length<=130,label);
    for(const e of creatures)assert.ok(reachable([e.x,e.y]),e.id);
    const caches=m.entities.filter(e=>e.repeatable), pad=m.entities.find(e=>e.kind==='dreturn');
    assert.deepEqual(caches.map(e=>e.difficulty||0),[0,(f+1)*20],label);
    assert.ok(seen([caches[1].x,caches[1].y],.5).length,label+' guarded salvage');
    const main=m.entities.filter(e=>['dlore','ltable','chest','dlever'].includes(e.kind));
    for(const e of [pad,...caches,...main])assert.ok(shoulders(e).some(reachable),e.id);
    const quiet=[m.entry,...shoulders(pad).filter(reachable),
      ...m.districts.flatMap(d=>[d.retreat,d.alternate]).filter(Boolean)];
    for(const point of quiet){
      assert.ok(reachable(point),label+' '+point);
      assert.equal(seen(point,1).length,0,label+' '+point);
    }
    for(const d of m.districts)for(const [i,pack] of d.packs.entries()){
      const residents=homes.filter(e=>e.huntDistrict===d.id&&e.pack===i+1);
      assert.equal(residents.length,pack.length);
      assert.ok(queue.some(point=>residents.some(e=>Math.hypot(e.x-point[0],e.y-point[1])<=6.5)&&
        seen(point).some(e=>residents.includes(e))&&seen(point,1).every(e=>residents.includes(e))),label+' '+d.id+' pack '+(i+1));
    }
    if(m.down){
      const down=m.entities.find(e=>e.to===f+1);
      const next=Dungeons.build(r,f+1),up=next.entities.find(e=>e.to===f);
      assert.deepEqual(down.destinationFlight,up.flight,label);
      assert.deepEqual(up.destinationFlight,down.flight,label);
      const landing=m.down.landing.map(Math.round);
      assert.ok(reachable(landing),label);
      assert.equal(seen(landing,1).length,0,label);
      links++;
    }else{
      const independent=m.districts.filter(d=>d.alternate&&d.find);
      assert.equal(independent.length,2,label);
      for(const d of independent){
        assert.ok(d.packs.length>=3,d.id);
        assert.ok(Math.hypot(d.retreat[0]-d.alternate[0],d.retreat[1]-d.alternate[1])>=12,d.id);
        const id='hunt-'+r+'-'+d.id, source=homes.find(e=>e.districtFind?.id===id);
        assert.ok(Loot.huntFinds({...source,inst:{dungeon:1}},()=>0).some(find=>find.id===id),id);
      }
    }
  }
  assert.equal(links,6);
});

test('the Archivist has a short quiet approach, and the Tome Golem press bypasses the court',()=>{
  const m=Dungeons.build(8,3),{seen,surveyRoute,mobs}=survey(m);
  const story=m.entities.find(e=>e.storyKeeper), vault=m.entities.find(e=>e.kind==='chest');
  const mastery=m.entities.find(e=>e.mastery), press=m.districts.find(d=>d.id==='tome-press');
  assert.equal(story.species,'k8');
  assert.equal(mastery.species,'borrowers-wraith');
  assert.equal(mastery.room,'z');
  const safe=surveyRoute(false,p=>seen(p,1).length>0);
  for(const e of [story,vault]){
    const approaches=shoulders(e).map(safe.path).filter(Boolean);
    assert.ok(approaches.some(route=>route.length<=50),e.id);
  }
  const outsideCourt=p=>Math.hypot(p[0]-story.x,p[1]-story.y)<=11;
  const independent=surveyRoute(false,outsideCourt);
  assert.ok(independent.reachable(press.retreat)&&independent.reachable(press.alternate));
  const golems=mobs.filter(e=>e.species==='vault-tome-golem');
  assert.equal(golems.length,5);
  for(const e of golems){
    assert.equal(e.huntDistrict,press.id);
    assert.equal(Dungeons.combatProfile(e).circle,8);
    assert.ok(independent.reachable([e.x,e.y]));
    assert.ok(!outsideCourt([e.x,e.y]));
  }
});

test('the Record Stores mouth faces east and the Cistern winch stands close to the span',()=>{
  const stores=Dungeons.build(8,1),rim=stores.up,west=[rim.opening[0]-1,rim.opening[1]];
  assert.deepEqual(rim.inward,[1,0]);
  assert.equal(stores.tiles[index(stores,west)],Dungeons.WALL);
  assert.equal(stores.stairWalls.get(index(stores,west)*4+3),'lintel');
  const frozen=Dungeons.build(7,1),[x,y]=frozen.marks.K[0];
  const island=frozen.cover.find(c=>c.landmark&&c.x===x&&c.y===y);
  assert.deepEqual([island.w,island.h],[3,3]);
  for(let row=y;row<y+3;row++){
    assert.equal(frozen.tiles[index(frozen,[x+3,row])],Dungeons.WATER,'winch has water between its bearing and deck');
    assert.ok([x+4,x+5,x+6].some(col=>frozen.tiles[index(frozen,[col,row])]===Dungeons.BRIDGE));
  }
});
