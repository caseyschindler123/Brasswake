const assert = require('node:assert/strict');
const {test} = require('node:test');
const Dungeons = require('../src/dungeons');
const Diagonal = require('../src/dungeon_diagonal');
const Progress = require('../src/dungeon_progress');
const LiveCombat = require('../src/live_combat');
const Loot = require('../src/creature_loot');

const floors = [
  [5,0,98,74,34], [5,1,144,88,48], [5,2,104,108,44], [5,3,164,116,64],
  [6,0,106,80,35], [6,1,88,126,41], [6,2,126,104,51], [6,3,158,126,67],
];
const steps = [[1,0],[-1,0],[0,1],[0,-1]];
const index = (m,x,y) => y*m.w+x;
const dry = (m,x,y) => x>=0&&y>=0&&x<m.w&&y<m.h&&
  [Dungeons.FLOOR,Dungeons.BRIDGE].includes(m.tiles[index(m,x,y)]);
const neighbors = ([x,y]) => steps.map(([dx,dy])=>[x+dx,y+dy]);
const creature = e => e.kind==='dmon'||e.kind==='keeper';

function routeFrom(m,start,open=false) {
  const blocked = new Set();
  for(const e of m.entities) {
    const gate=e.kind==='dgate'||e.kind==='dsecret';
    if(creature(e)||e.flight||gate&&open)continue;
    for(const point of [[e.x,e.y],...(e.cells??[])])blocked.add(index(m,...point));
  }
  const queue=[start], distance=new Map([[index(m,...start),0]]);
  for(let i=0;i<queue.length;i++) {
    const here=queue[i];
    for(const point of neighbors(here)) {
      const cell=index(m,...point);
      if(!dry(m,...point)||distance.has(cell)||blocked.has(cell)||
        !Diagonal.sameFloorStep(m.flights,here,point)||!Diagonal.fixtureClear(m,...here,...point))continue;
      distance.set(cell,distance.get(index(m,...here))+1);
      queue.push(point);
    }
  }
  const walk = point => distance.get(index(m,...point))??Infinity;
  return {queue,distance,walk,approach:e=>Math.min(...neighbors([e.x,e.y]).map(walk))};
}

function sentries(m) {
  const closed=new Set(m.entities.flatMap(e=>e.cells??[]).map(point=>index(m,...point)));
  const opaque=(x,y)=>!!m.opaque[index(m,x,y)]||closed.has(index(m,x,y));
  const homes=m.entities.filter(e=>creature(e)&&Dungeons.combatProfile(e).hostile);
  const view=(point,buffer=0)=>homes.filter(e=>
    Math.hypot(e.x-point[0],e.y-point[1])<=LiveCombat.RULES.noticeRange+buffer&&
    LiveCombat.clearLine(...point,e.x,e.y,opaque));
  return {homes,view};
}

test('Forge and Crystal expansion reaches all objectives, chests, refuges and exits with the gates shut',()=>{
  for(const [r,f,w,h,population] of floors) {
    const m=Dungeons.build(r,f), old=Dungeons.previousBuild(r,f);
    const {walk,approach,distance}=routeFrom(m,m.entry);
    const {view}=sentries(m);
    assert.deepEqual([m.w,m.h],[w,h],m.id);
    assert.equal(m.entities.filter(creature).length,population,m.id);
    const ratio=distance.size/m.entities.filter(e=>e.huntDistrict).length;
    assert.ok(ratio>=70&&ratio<=130,m.id+' dry cells per home '+ratio);
    const current=new Map(m.entities.map(e=>[e.id,e]));
    for(const prior of old.entities) {
      const e=current.get(prior.id);
      assert.ok(e,prior.id);
      for(const field of ['kind','species','to','target','lieutenant','deepBoss','storyKeeper','record'])
        assert.equal(e[field],prior[field],e.id+' '+field);
    }
    for(const e of m.entities) {
      if(creature(e))assert.ok(Number.isFinite(walk([e.x,e.y])),e.id);
      else if(!e.flight&&e.kind!=='dgate')assert.ok(Number.isFinite(approach(e)),e.id);
    }
    const chests=m.entities.filter(e=>e.repeatable);
    assert.equal(new Set(chests.map(e=>e.repeatable)).size,2,m.id);
    assert.deepEqual(chests.map(e=>e.difficulty||0),[0,(f+1)*20],m.id);
    assert.ok(Math.hypot(chests[0].x-chests[1].x,chests[0].y-chests[1].y)>16,m.id+' separate cache branches');
    const locked=chests.find(e=>e.difficulty);
    const guarded=neighbors([locked.x,locked.y]).some(point=>
      Number.isFinite(walk(point))&&view(point).some(e=>e.huntDistrict));
    assert.ok(guarded,locked.id+' guarded detour');
    const pads=m.entities.filter(e=>e.kind==='dreturn');
    assert.equal(pads.length,1,m.id);
    const pad=pads[0];
    for(const point of neighbors([pad.x,pad.y]).filter(point=>Number.isFinite(walk(point))))
      assert.deepEqual(view(point,1).map(e=>e.id),[],pad.id+' '+point);
    for(const flight of m.flights) {
      const landing=flight.landing.map(Math.round);
      assert.ok(Number.isFinite(walk(landing)),m.id+' landing '+landing);
      assert.deepEqual(view(landing,1).map(e=>e.id),[],m.id+' arrival '+landing);
    }
    const open=routeFrom(m,m.entry,true);
    const gate=m.entities.find(e=>e.kind==='dgate');
    for(const point of gate.cells) {
      assert.equal(walk(point),Infinity,gate.id);
      assert.ok(Number.isFinite(open.walk(point)),gate.id);
    }
    const lever=m.entities.find(e=>e.kind==='dlever');
    const leverSide=neighbors([lever.x,lever.y]).find(point=>Number.isFinite(walk(point)));
    assert.ok([m.entry,leverSide].some(origin=>{
      const closed=routeFrom(m,origin), open=routeFrom(m,origin,true);
      return closed.queue.some(point=>closed.walk(point)-open.walk(point)>=2);
    }),gate.id+' must provide a shortcut');
  }
});

test('Forge and Crystal crossings preserve reciprocal IDs, step thresholds and lateral clearance',()=>{
  let pairs=0;
  for(const [r,f] of floors) {
    const m=Dungeons.build(r,f), down=m.entities.find(e=>e.to===f+1);
    if(!down)continue;
    const next=Dungeons.build(r,f+1), up=next.entities.find(e=>e.to===f);
    pairs++;
    for(const [from,source,to,target] of [[m,down,next,up],[next,up,m,down]]) {
      const {flight}=source;
      assert.deepEqual(source.destinationFlight,target.flight,source.id);
      assert.deepEqual(source.arrival,target.flight.landing,source.id);
      for(const offset of [-.6,0,.6]) {
        const foot=depth=>flight.center.map((v,i)=>v+flight.inward[i]*depth+flight.side[i]*offset);
        const crossing=Diagonal.flightCrossing(flight,foot(.52),foot(.38));
        assert.ok(Math.abs(crossing-offset)<1e-8,source.id);
        const landed=Diagonal.arrival(target.flight,crossing);
        assert.ok(Progress.validPosition(to,landed,undefined,undefined,true),target.id);
        const step=landed.map((v,i)=>v+target.flight.inward[i]);
        assert.ok(Diagonal.fixtureClear(to,...landed,...step),target.id);
        assert.equal(Diagonal.flightCrossing(target.flight,landed,step),null,target.id);
        assert.ok(Diagonal.clearDisc(step,(x,y)=>!dry(to,x,y)),target.id);
      }
      assert.equal(from.entities.filter(e=>e.id===source.id).length,1,source.id);
    }
  }
  assert.equal(pairs,6);
});

test('Forge and Crystal districts have refuge approaches and an isolated pull for each pack',()=>{
  for(const [r,f] of floors) {
    const m=Dungeons.build(r,f), {homes,view}=sentries(m);
    const {queue,walk}=routeFrom(m,m.entry);
    for(const district of m.districts) {
      const label=m.id+' '+district.id;
      for(const point of [district.retreat,district.alternate].filter(Boolean)) {
        assert.ok(Number.isFinite(walk(point)),label+' retreat '+point);
        assert.deepEqual(view(point,1).map(e=>e.id),[],label+' retreat '+point);
      }
      const members=homes.filter(e=>e.huntDistrict===district.id);
      const packs=Object.values(Object.groupBy(members,e=>e.pack));
      assert.ok(packs.length>=2,label);
      for(const pack of packs) {
        assert.ok(pack.length>=1&&pack.length<=3,label+' pack '+pack[0].pack);
        const edge=queue.find(point=>{
          if(!pack.some(e=>Math.hypot(e.x-point[0],e.y-point[1])<=LiveCombat.RULES.noticeRange))return false;
          return view(point).length>0&&view(point,1).every(e=>pack.includes(e));
        });
        assert.ok(edge,label+' isolated pull '+pack[0].pack);
      }
    }
  }
});

test('Crucible and Crystal Heart each offer two boss-independent hunts with distinctive finds',()=>{
  for(const [r,names] of [[5,['slag-yards','cold-molds']],[6,['dark-seam','refraction-hall']]]) {
    const m=Dungeons.build(r,3), {view}=sentries(m), {queue}=routeFrom(m,m.entry);
    const boss=m.entities.find(e=>e.deepBoss);
    const bossClear=point=>!view(point,1).includes(boss);
    for(const id of names) {
      const district=m.districts.find(d=>d.id===id);
      const residents=m.entities.filter(e=>e.huntDistrict===id);
      assert.ok(district.alternate);
      const safeRoute=routeFrom({...m,entities:m.entities.concat(
        queue.filter(point=>!bossClear(point)).map(([x,y])=>({kind:'dboss-range',x,y}))
      )},m.entry);
      for(const point of [district.retreat,district.alternate])assert.ok(Number.isFinite(safeRoute.walk(point)),id+' '+point);
      assert.ok(new Set(residents.map(e=>e.pack)).size>=3,id);
      const find=Dungeons.districtFinds().find(find=>find.id==='hunt-'+r+'-'+id);
      assert.ok(find,id);
      for(const e of residents) {
        const drops=Loot.huntFinds({...e,inst:{dungeon:1}},()=>0);
        assert.equal(drops.some(item=>item.id===find.id),e.species===district.find.species,e.id);
      }
    }
  }
});
