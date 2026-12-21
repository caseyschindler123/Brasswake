const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const water = require('../src/water_locomotion');
const movement = require('../src/movement');
const navigation = require('../src/navigation');

const surface = (kind, depth, extra={}) => ({
  kind, depth, ice:'open', underlyingWater:kind!=='dry' && kind!=='lava',
  hazard:null, deck:false, ...extra
});

test('supported decks and ice override water depth, and horses have distinct water rules',()=>{
  assert.equal(water.mode(surface('river','deep',{deck:true}),false),'walk');
  assert.equal(water.mode(surface('lake','deep',{ice:'stable'}),true),'walk');
  assert.equal(water.mode(surface('stream','shallow'),true),'wade');
  assert.equal(water.mode(surface('river','deep'),true),'ride-water');
  assert.equal(water.mode(surface('river','deep',{hazard:'rapids'}),true),'blocked');
  assert.equal(water.mode(surface('mouth','deep'),true),'blocked');
  assert.equal(water.mode(surface('sea','deep'),true),'swim');
  assert.equal(water.mode(surface('lava','deep'),false),'blocked');
});

test('endurance scales with earned stamina and spends remaining exhausted time once',()=>{
  assert.equal(water.duration(6),20);
  assert.equal(water.duration(200),60);
  assert.deepEqual(water.spend(20,100,20,100,20,true),{stamina:0,hp:100});
  assert.deepEqual(water.spend(10,100,20,100,12,true),{stamina:0,hp:80});
  assert.deepEqual(water.spend(0,50,20,100,5,true),{stamina:0,hp:0});
  assert.deepEqual(water.spend(20,100,20,100,20,false),{stamina:10,hp:100});
  assert.ok(Math.abs(water.crossingFraction(2.48,1,2.52,1)-.5)<1e-10);
  assert.ok(Math.abs(water.crossingFraction(2.48,3.47,2.52,3.51,()=>true)-.75)<1e-10);
});

test('current and steering give real upstream costs and recover a plotted crosscurrent course',()=>{
  assert.deepEqual(water.steer(1,0,3.8,{x:1.8,y:0},false),[5.6,0]);
  assert.ok(Math.abs(water.steer(-1,0,3.8,{x:1.8,y:0},false)[0]+2)<1e-9);
  assert.deepEqual(water.steer(0,0,0,{x:1.8,y:0},false),[1.8,0]);
  assert.equal(water.steer(0,1,3.8,{x:1.8,y:0},true)[0],0);
  assert.ok(water.steer(-1,0,1.5,{x:1.8,y:0},false)[0]>0);
  const route=navigation.create(5,3,()=>true,null,{edgeCost:(x,y,nx,ny,length)=>
    y===1&&ny===1&&x<nx ? 9 : length});
  assert.equal(route.route([0,1],[4,1]).distance,6);
  assert.equal(route.route([4,1],[0,1]).distance,4);
});

const source = fs.readFileSync(path.join(__dirname,'../src/scene_water_locomotion.js'),'utf8');
const rules = fs.readFileSync(path.join(__dirname,'../src/water_locomotion.js'),'utf8');
function fixture({kind='lake', hazard=null, mounted=false, flow=0}={}) {
  let stamina=20,hp=100,dismounts=0,footing=null,paused=false, ice=false, steps=0, positions=0;
  const w=22,h=10, world={w,h,t:new Uint8Array(w*h),o:new Uint8Array(w*h),occ:new Map(),
    cartography:{navigator:{route:()=>({path:[]})},ferryLinks:[]}};
  const actor={fx:4.45,fy:4,x:4,y:4,path:[],run:false,walk:0};
  const context={
    world,map:world,P:actor,Movement:movement,piloting:()=>false,
    inputAvailable:()=>!paused,document:{hidden:false},
    WALK:1,RUN:3,D4:[[1,0],[-1,0],[0,1],[0,-1]],
    TOWN:{1:[17,4]}, safePosition:()=>[4,4], PersonalBoats:{docks:[]},Geography:{},
    BoatRoutes:{dry:(_,x)=>x<5||x>=8,
      repairFleet:(_,boats)=>{for(const b of boats)if(ice&&b.x===6){b.x=10;b.land=[10,3];}},
      boatPosition:(_,b)=>!ice||b.x!==7},
    landmarkStepClear:()=>true,buildingFloorHit:()=>false,Prologue:{active:()=>false},
    Hydrology:{
      sample:(_,x,y,out)=>Object.assign(out,x>=5&&x<8 ?
        surface(kind,'deep',{hazard,ice:ice?'stable':'open'}) : surface('dry','dry')),
      currentAt:(_,x,y,out)=>Object.assign(out,{x:flow,y:0})
    },
    playerMovementTile:()=>false,playerMovementClear:()=>true,
    D8:()=>6,dirOf:()=>'s',advanceGait:()=>{},onTile:()=>{steps++;},
    playerMovementSlide:()=>null,moveOnStairs:()=>{},stopManualStep:()=>{},
    host:{
      mounted:()=>mounted,waterDismount:()=>{mounted=false;dismounts++;return true;},
      swimSpend:(seconds,effort)=>{
        const next=water.spend(stamina,hp,20,100,seconds,effort);
        stamina=next.stamina;hp=next.hp;return hp>0;
      },
      waterFooting:mode=>{footing=mode;},waterMoved:()=>{positions++;}
    }
  };
  vm.createContext(context);
  vm.runInContext(rules+'\n'+source+`
    globalThis.tick=(dt,manual)=>{lastSwimSeconds=0;surfaceWaterStep(dt,manual);return lastSwimSeconds};
    globalThis.mode=isSwimming;
    globalThis.reconcile=reconcileWater;
  `,context);
  return {context,actor, state:()=>({stamina,hp,dismounts,footing,steps,positions}),
    pause:()=>{paused=true;}, freeze:value=>{ice=value;}};
}

test('manual bank entry dismounts once, charges only water time and stops danger when paused',()=>{
  const f=fixture({mounted:true});
  assert.ok(Math.abs(f.context.tick(.1,[1,0])-.05)<1e-9);
  assert.equal(f.context.mode(),true);
  assert.equal(f.state().dismounts,1);
  assert.equal(f.state().footing,'swim');
  const stamina=f.state().stamina;
  f.pause();
  assert.equal(f.context.tick(.5,[1,0]),0);
  assert.equal(f.state().stamina,stamina);
});

test('mounted rapid contact refuses the boundary and ordinary rivers keep the mount',()=>{
  const rapid=fixture({kind:'river',mounted:true,hazard:'rapids'});
  rapid.context.tick(.4,[1,0]);
  assert.ok(rapid.actor.fx<4.5);
  assert.equal(rapid.state().dismounts,0);
  const river=fixture({kind:'river',mounted:true});
  river.context.tick(.4,[1,0]);
  assert.ok(river.actor.fx>4.5);
  assert.equal(river.state().dismounts,0);
  assert.equal(river.state().stamina,20);
  assert.equal(river.state().footing,'ride-water');
});

test('tap targets exit water and remove the saved swimming marker on the bank',()=>{
  const f=fixture({flow:.1});
  f.actor.path=[[6,4]];
  f.context.tick(.2,null);
  assert.equal(f.context.mode(),true);
  f.actor.path=[[4,4]];
  f.context.tick(.5,null);
  assert.equal(f.context.mode(),false);
  assert.equal(f.state().footing,null);
});

test('rocking across the water boundary cannot trigger step healing or progression',()=>{
  const f=fixture();
  for(let i=0;i<4;i++){
    f.context.tick(.09,[1,0]);
    f.context.tick(.09,[-1,0]);
  }
  assert.ok(f.state().positions>=6,'water positions still track actual crossing');
  assert.equal(f.state().steps,0,'no full tile of supported travel');
});

test('a tap upstream of a stronger current stops attempting the unreachable course',()=>{
  const f=fixture({flow:1.8});
  f.actor.fx=6;
  f.actor.x=6;
  f.actor.waterTapGoal=[5,4];
  f.actor.path=[f.actor.waterTapGoal];
  f.context.tick(.8,null);
  assert.equal(f.actor.path.length,0);
  assert.ok(f.actor.fx>6,'current still carries the swimmer downstream');
});

test('staged ice reconciliation protects cargo and cave coordinates and rolls back unresolved fleets',()=>{
  const f=fixture();
  f.freeze(true);
  const cargo={fish:3};
  const slot={pos:[6,4],region:1,boats:{active:1,fleet:[{id:1,x:6,y:4,cargo}]}};
  assert.equal(f.context.reconcile(slot).ok,true);
  assert.deepEqual([...slot.pos],[10,4]);
  assert.equal(slot.boats.fleet[0].cargo,cargo);
  const cave={pos:[6,4],region:1,cave:{floor:1},waterFooting:'swim',
    remains:{x:6,y:4,r:1,cave:true}};
  assert.equal(f.context.reconcile(cave).ok,true);
  assert.deepEqual(cave.pos,[6,4]);
  assert.deepEqual([cave.remains.x,cave.remains.y],[6,4]);
  const blocked={pos:[6,4],region:1,boats:{fleet:[{id:1,x:6,y:4},{id:2,x:7,y:4}]}};
  assert.equal(f.context.reconcile(blocked).ok,false);
  assert.equal(blocked.boats.fleet[0].x,6);
  f.freeze(false);
  const thaw={pos:[6,4],region:1,waterFooting:'ice'};
  assert.equal(f.context.reconcile(thaw).ok,true);
  assert.equal(thaw.waterFooting,null);
  assert.ok(thaw.pos[0]<5||thaw.pos[0]>=8);
});
