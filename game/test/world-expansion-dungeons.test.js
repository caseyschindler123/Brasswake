
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Dungeons=require('../src/dungeons');
const Diagonal=require('../src/dungeon_diagonal');
const Progress=require('../src/dungeon_progress');
const LiveCombat=require('../src/live_combat');
const Loot=require('../src/creature_loot');

const steps=[[1,0],[-1,0],[0,1],[0,-1]];
const index=(map,[x,y])=>y*map.w+x;
function flood(map,start,closed=true){
  const blockers=new Set(map.entities.filter(e=>!['dtravel','dmon','keeper'].includes(e.kind))
    .flatMap(e=>{
      const gate=e.kind==='dgate'||e.kind==='dsecret';
      return gate&&!closed?[]:[[e.x,e.y],...(e.cells||[])];
    }).map(p=>index(map,p)));
  const dry=(x,y)=>x>=0&&y>=0&&x<map.w&&y<map.h&&[Dungeons.FLOOR,Dungeons.BRIDGE].includes(map.tiles[y*map.w+x]);
  const queue=[start], distance=new Map([[index(map,start),0]]);
  for(let i=0;i<queue.length;i++){
    const at=queue[i], [x,y]=at;
    for(const [dx,dy] of steps){
      const next=[x+dx,y+dy], cell=index(map,next);
      if(!dry(...next)||distance.has(cell)||blockers.has(cell)||
        !Diagonal.fixtureClear(map,...at,...next)||!Diagonal.sameFloorStep(map.flights,at,next))continue;
      distance.set(cell,distance.get(index(map,at))+1);
      queue.push(next);
    }
  }
  return {distance,queue,shortest:point=>distance.get(index(map,point))??Infinity};
}
const adjacent=(point,visit)=>steps.map(([dx,dy])=>visit([point[0]+dx,point[1]+dy]));
const notice=LiveCombat.RULES.noticeRange;
function detection(map){
  const gates=new Set(map.entities.flatMap(e=>e.cells??[]).map(p=>index(map,p)));
  const opaque=(x,y)=>!!map.opaque[y*map.w+x]||gates.has(y*map.w+x);
  const homes=map.entities.filter(e=>e.huntDistrict&&Dungeons.combatProfile(e).hostile);
  return {
    homes,
    threats:(point,extra=0)=>homes.filter(e=>
      Math.hypot(e.x-point[0],e.y-point[1])<=notice+extra&&LiveCombat.clearLine(...point,e.x,e.y,opaque))
  };
}

test('expanded Bilge pilot has accessible choices and quiet landings with shortcuts closed',()=>{
  for(const [floor,w,h,population] of [[0,94,66,41],[1,120,88,46],[2,108,100,51],[3,160,112,71]]){
    const m=Dungeons.build(1,floor);
    assert.deepEqual([m.w,m.h],[w,h]);
    assert.equal(m.id,'r1f'+floor);
    const {shortest,distance}=flood(m,m.entry);
    const {threats}=detection(m);
    const ordinary=m.entities.filter(e=>e.huntDistrict);
    const creatures=m.entities.filter(e=>['keeper','dmon'].includes(e.kind));
    assert.equal(creatures.length,population);
    assert.ok(distance.size/ordinary.length>=70&&distance.size/ordinary.length<=130);
    for(const e of creatures)assert.ok(Number.isFinite(shortest([e.x,e.y])),e.id);
    for(const point of [m.entry,m.down?.landing.map(Math.round),...m.districts.map(d=>d.retreat)].filter(Boolean)){
      assert.ok(Number.isFinite(shortest(point)),String(point));
      assert.deepEqual(threats(point,1).map(e=>e.id),[],String(point));
    }
    const caches=m.entities.filter(e=>e.repeatable);
    assert.deepEqual(caches.map(e=>e.difficulty||0),[0,(floor+1)*20]);
    const pad=m.entities.find(e=>e.kind==='dreturn');
    for(const e of [...caches,pad])
      assert.ok(adjacent([e.x,e.y],shortest).some(Number.isFinite),e.id);
    for(const point of adjacent([pad.x,pad.y],p=>p).filter(p=>Number.isFinite(shortest(p))))
      assert.deepEqual(threats(point,1).map(e=>e.id),[],pad.id+' '+point);
  }
});

test('Leviathan Trench allows independent leviathan pulls and two clear retreat approaches',()=>{
  const m=Dungeons.build(1,3), district=m.districts.find(d=>d.id==='leviathan-trench');
  const {shortest,queue}=flood(m,m.entry), {homes,threats}=detection(m);
  const residents=homes.filter(e=>e.huntDistrict===district.id);
  const leviathans=residents.filter(e=>e.species==='keelbreaker');
  assert.equal(leviathans.length,9);
  assert.equal(residents.filter(e=>e.species==='wreck-siren').length,4);
  const tag=Dungeons.districtFinds().find(find=>find.id==='hunt-1-leviathan-trench');
  assert.ok(tag);
  for(const e of leviathans)
    assert.ok(Loot.huntFinds({...e,inst:{dungeon:1}},()=>0).some(find=>find.id===tag.id));
  assert.ok(!Loot.huntFinds({...residents.find(e=>e.species==='wreck-siren'),inst:{dungeon:1}},()=>0)
    .some(find=>find.id===tag.id));
  for(const point of [district.retreat,district.alternate]){
    assert.ok(Number.isFinite(shortest(point)),String(point));
    assert.equal(threats(point,1).length,0,String(point));
  }
  for(const leviathan of leviathans){
    const solo=queue.find(point=>{
      if(Math.hypot(leviathan.x-point[0],leviathan.y-point[1])>notice)return false;
      const visible=threats(point,1);
      return visible.length===1&&visible[0]===leviathan;
    });
    assert.ok(solo,'reachable single pull for '+leviathan.id+' at '+[leviathan.x,leviathan.y]);
  }
});

test('repeatable cache retry and restock cannot be bypassed by changing floor or day',()=>{
  const s={}, id='r1f3-locked-salvage', start=1000;
  const progress=Progress.ensure(s,1,'today');
  assert.equal(Progress.resolveCache(progress,id,start,false),true);
  assert.equal(Progress.cacheStatus(progress,id,start+1).phase,'retry');
  assert.equal(Progress.resolveCache(progress,id,start+1,true),false);
  const restock=start+Progress.CACHE_RETRY;
  assert.equal(Progress.resolveCache(progress,id,restock,true),true);
  const tomorrow=Progress.ensure(s,1,'tomorrow');
  assert.equal(Progress.resolveCache(tomorrow,id,restock+1,true),false);
  assert.equal(Progress.cacheStatus(tomorrow,id,restock+Progress.CACHE_RESTOCK).phase,'ready');
  assert.equal(Progress.cacheStatus(tomorrow,'r1f2-locked-salvage',restock+1).phase,'ready');
});

test('the Sluice, Barrows and Tanglewarren have isolated packs and safe closed-gate routes',()=>{
  const roster=[
    [2,[[84,64,32],[126,76,43],[110,108,48],[156,96,58]]],
    [3,[[86,72,30],[138,74,45],[112,112,50],[126,104,54]]],
    [4,[[116,78,37],[96,120,46],[134,96,49],[168,120,65]]],
  ];
  let stairs=0;
  for(const [r,dimensions] of roster)for(const [f,[w,h,total]] of dimensions.entries()){
    const m=Dungeons.build(r,f), label=m.name;
    assert.deepEqual([m.w,m.h],[w,h],label);
    const {shortest,distance,queue}=flood(m,m.entry);
    const {threats}=detection(m);
    const ordinary=m.entities.filter(e=>e.huntDistrict);
    const creatures=m.entities.filter(e=>['keeper','dmon'].includes(e.kind));
    assert.equal(creatures.length,total,label);
    assert.ok(distance.size/ordinary.length>=70&&distance.size/ordinary.length<=130,label);
    for(const e of creatures)assert.ok(Number.isFinite(shortest([e.x,e.y])),e.id);
    const pad=m.entities.find(e=>e.kind==='dreturn'), caches=m.entities.filter(e=>e.repeatable);
    assert.deepEqual(caches.map(e=>e.difficulty||0),[0,(f+1)*20],label);
    assert.ok(threats([caches[1].x,caches[1].y],.5).length,label+' locked salvage guard');
    for(const e of [pad,...caches,...m.entities.filter(e=>['keeper','ltable','dlore','chest'].includes(e.kind))]){
      assert.ok(adjacent([e.x,e.y],shortest).some(Number.isFinite),e.id);
    }
    const nearPad=adjacent([pad.x,pad.y],p=>p).filter(p=>Number.isFinite(shortest(p)));
    const quiet=[m.entry,m.down?.landing.map(Math.round),...nearPad,...m.districts.flatMap(d=>[d.retreat,d.alternate])].filter(Boolean);
    for(const p of quiet){
      assert.ok(Number.isFinite(shortest(p)),label+' '+p);
      assert.deepEqual(threats(p,1).map(e=>e.id),[],label+' '+p);
    }
    for(const district of m.districts){
      for(const [i,pack] of district.packs.entries()){
        assert.ok(pack.length>=1&&pack.length<=4,district.id);
        const members=ordinary.filter(e=>e.huntDistrict===district.id&&e.pack===i+1);
        assert.equal(members.length,pack.length,district.id);
        assert.ok(queue.some(point=>{
          if(!members.some(e=>Math.hypot(e.x-point[0],e.y-point[1])<=notice))return false;
          return threats(point).some(e=>members.includes(e))&&threats(point,1).every(e=>members.includes(e));
        }),label+' '+district.id+' pack '+(i+1));
      }
    }
    if(f===3){
      const circuits=m.districts.filter(d=>d.alternate&&d.find);
      assert.equal(circuits.length,2,label);
      for(const district of circuits){
        assert.ok(district.packs.length>=3,district.id);
        assert.ok(Math.hypot(district.retreat[0]-district.alternate[0],district.retreat[1]-district.alternate[1])>=12);
        const id='hunt-'+r+'-'+district.id;
        const source=ordinary.find(e=>e.districtFind?.id===id);
        assert.ok(Loot.huntFinds({...source,inst:{dungeon:1}},()=>0).some(find=>find.id===id),id);
      }
      continue;
    }
    const next=Dungeons.build(r,f+1), down=m.entities.find(e=>e.to===f+1), up=next.entities.find(e=>e.to===f);
    assert.deepEqual(down.destinationFlight,up.flight,label);
    assert.deepEqual(up.destinationFlight,down.flight,label);
    assert.ok(Number.isFinite(shortest(m.down.landing.map(Math.round))),label);
    stairs++;
  }
  assert.equal(stairs,9);
});
