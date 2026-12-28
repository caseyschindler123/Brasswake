'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const Adventurers=require('../../src/adventurers');
const Dungeons=require('../../src/dungeons');
const DungeonDiagonal=require('../../src/dungeon_diagonal');
const Navigation=require('../../src/world/navigation');
const movement=require('../../src/world/dungeon_movement');
const cardinal=[[1,0],[-1,0],[0,1],[0,-1]];
const around=[...cardinal,[1,1],[-1,1],[1,-1],[-1,-1]];
const style=a=>movement.traveler(a,Adventurers.describe(a));
function room(){
  const w=11,h=11,solid=new Uint8Array(w*h);
  for(let i=0;i<solid.length;i++)solid[i]=+(i%w===0||i%w===10||i<w||i>=10*w);
  return {w,h,solid,keep:new Uint8Array(w*h),layout:{w,h,entry:[100,100],entities:[]}};
}

test('distant dungeon fixtures bypass edge checks while swept near and crossing steps retain exact clearance',()=>{
  const footprints=require('../../src/landmark_footprints');
  let checks=0;
  const diagonal=runInNewContext(readFileSync(resolve(__dirname,'../../src/dungeon_diagonal.js'),'utf8')+'\nDungeonDiagonal',{
    DungeonDiagonalPlans:require('../../src/dungeon_diagonal_plans'),
    LandmarkFootprints:{...footprints,clear(...args){checks++;return footprints.clear(...args);}}
  });
  const floor=diagonal.measure(1,0);
  assert.ok(floor.fixtures.length>0);
  assert.ok(diagonal.fixtureClear(floor,0,0,1,1));
  assert.equal(checks,0);
  for(const {x,y} of floor.fixtures){
    for(const [dx,dy] of around){
      const args=[x-dx,y-dy,x+dx,y+dy,.16];
      const exact=floor.fixtures.every(f=>footprints.clear(f,...args)&&!footprints.contains(f.points,x+dx,y+dy));
      assert.equal(diagonal.fixtureClear(floor,...args),exact);
    }
  }
  assert.ok(checks>0);
});

test('dungeon habits stay with a person on reload, new outings and respawn',()=>{
  const roster=Adventurers.normalize(null,4);
  const reloaded=Adventurers.normalize(JSON.parse(JSON.stringify(roster)),4);
  const speeds=new Set();
  for(const a of roster.people){
    const before=style(a);
    assert.equal(style(reloaded.people[a.id]),before);
    assert.equal(style({...a,trip:12}),before);
    assert.equal(style(Adventurers.respawn(a)),before);
    if(a.id<128)speeds.add(before.speed);
  }
  assert.equal(speeds.size,6);
});

test('equal-distance lanes vary without taking shortcuts, including a forced single path',()=>{
  const m=room(), {w,h,solid}=m;
  const cautious=style(Adventurers.fresh(3,1)),bold=style(Adventurers.fresh(14,1));
  const nav=Navigation.create(w,h,(x,y)=>!solid[y*w+x]);
  const path=person=>nav.route([1,1],[8,7],[],121,{preferStep:movement.preference(m,person,.3)});
  const near=path(cautious),open=path(bold);
  const edge=route=>route.path.filter(([x,y])=>x===1||y===1).length;
  assert.ok(edge(near)>edge(open),'different travelers should take different lanes');
  assert.equal(near.distance,13);
  assert.equal(open.distance,13);
  const actor={x:2,y:4};
  assert.deepEqual(movement.scout(m,actor,cardinal,cautious,()=>0),[-1,0]);
  assert.deepEqual(movement.scout(m,actor,cardinal,bold,()=>0),[1,0]);
  for(let y=2;y<=9;y++)for(let x=1;x<=9;x++)if(x!==8)solid[y*w+x]=1;
  assert.deepEqual(path(cautious),path(bold));
  solid[4*w+8]=1;
  assert.equal(path(bold),null,'sealed passage');
});

test('real adventurer plans reach a legal hunt or stair and retain all 32 return routes',()=>{
  const source=readFileSync(resolve(__dirname,'../../src/scene_adventurers.js'),'utf8');
  const world={adventurerRegions:Array.from({length:9},()=>({square:[1,1],neighbors:[],entry:[4,4]})),
    cartography:{ferryLinks:[]}};
  const adapter=runInNewContext(source+'\n({adventurerDungeon,adventurerItinerary,travelerPath,adventurerRisk})',
    {world,Adventurers,Dungeons,DungeonDiagonal,Navigation,DungeonMovement:movement,D4:cardinal});
  let total=0;
  const offsets=new Set(),sites=new Set();
  for(let region=1;region<=8;region++){
    const a=Adventurers.fresh((region-1)*16+14,1);
    for(let floor=0;floor<4;floor++){
      const id=Adventurers.scene(region,floor),d=adapter.adventurerDungeon(id);
      const seen=new Set();
      for(a.trip=1;a.trip<=1000&&seen.size<3;a.trip++){
        const outing=Adventurers.outing(a,[]);
        if(outing.kind!=='dungeon'||outing.floor!==floor)continue;
        const look=Adventurers.describe(a),person=style(a);
        const route=adapter.adventurerItinerary(a,look,person);
        const hunt=route.find(s=>s.scene===id&&s.action==='hunt');
        const exit=route.find(s=>s.scene===id&&s.action==='stairs'&&s.next<id);
        assert.ok(exit,'missing ascent '+id);
        let point=d.layout.entry;
        if(hunt){
          assert.ok(adapter.adventurerRisk(look,hunt.target));
          assert.ok(hunt.target.huntDistrict);
          offsets.add([hunt.at[0]-hunt.target.x,hunt.at[1]-hunt.target.y].join());
          sites.add(hunt.target.id);
        }
        for(const stop of [hunt,exit].filter(Boolean)){
          const path=adapter.travelerPath({...a,at:point,scene:id},stop,{style:person,look});
          assert.ok(path,'unreachable '+id+' '+stop.action);
          for(const [x,y] of path){
            assert.ok(DungeonDiagonal.fixtureClear(d.layout,...point,x,y),'fixture on '+id+' near '+point);
            assert.equal(Math.abs(x-point[0])+Math.abs(y-point[1]),1);
            assert.equal(d.solid[y*d.w+x],0);
            point=[x,y];
          }
          assert.equal(point.join(),stop.at.join());
        }
        seen.add(a.trip);
      }
      assert.equal(seen.size,3,'outing fixture '+id);
      total++;
    }
  }
  assert.equal(total,32);
  assert.ok(offsets.size>=4&&sites.size>32);
});

test('all ordinary dungeon species have bounded idle steps across all 32 floors',()=>{
  let floors=0,count=0,extended=0,seed=42;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const observed=new Set();
  for(let r=1;r<=8;r++)for(let f=0;f<4;f++){
    const layout=Dungeons.build(r,f),{w,h}=layout;
    const m={w,h,layout,keep:new Uint8Array(w*h),solid:Uint8Array.from(layout.tiles,t=>+(t!==1&&t!==4))};
    const occupied=new Set(layout.entities.map(e=>e.y*w+e.x));
    const clear=(e,dx,dy)=>{
      const x=e.x+dx,y=e.y+dy,i=y*w+x;
      return !m.solid[i]&&!occupied.has(i)&&(!dx||!dy||!m.solid[e.y*w+x]&&!m.solid[y*w+e.x])&&
        DungeonDiagonal.fixtureClear(layout,e.x,e.y,x,y);
    };
    let active=0;
    for(const source of layout.entities.filter(e=>e.huntDistrict)){
      const e={...source,home:[source.x,source.y]},kind=movement.behavior.get(e.species);
      assert.ok(kind,'missing species '+e.species);
      observed.add(kind);
      occupied.delete(e.y*w+e.x);
      for(let n=0;n<10;n++){
        const step=movement.idle(m,e,around,clear,random);
        if(!step)continue;
        assert.ok(clear(e,...step));
        const next=[e.x+step[0],e.y+step[1]];
        assert.ok(DungeonDiagonal.sameFloorStep(layout.flights,[e.x,e.y],next));
        [e.x,e.y]=next;
        const distance=Math.hypot(e.x-source.x,e.y-source.y);
        assert.ok(distance<=movement.habits[kind].radius&&distance<=2);
        if(distance>1){
          assert.ok(!layout.entities.some(other=>other.huntDistrict&&
            (other.pack!==e.pack||other.huntDistrict!==e.huntDistrict)&&
            Math.max(Math.abs(other.x-e.x),Math.abs(other.y-e.y))<=2));
          extended++;
        }
        active++;
      }
      occupied.add(source.y*w+source.x);
      count++;
    }
    assert.ok(active>0);
    floors++;
  }
  assert.equal(floors,32);
  assert.ok(count>=1474&&extended>0);
  assert.equal(observed.size,8);
});

test('rats seek cover, guards patrol, spirits drift, spiders wait, and blocked actors stay put',()=>{
  const m=room(), choose=(species,free=()=>true)=>{
    const e={x:2,y:4,home:[2,4],species};
    const step=movement.idle(m,e,around,free,()=>0);
    return {e,step};
  };
  assert.deepEqual(choose('b101').step,[-1,0]);
  assert.deepEqual(choose('d12').step,[1,0]);
  assert.deepEqual(choose('bell-wraith').step,[1,1]);
  assert.ok(choose('d42').e.t>choose('b103').e.t);
  assert.equal(choose('b101',()=>false).step,undefined);
});
