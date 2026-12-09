const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const E = require('../src/estates');
const Farm = require('../src/farm');
const Footprint = require('../src/landmark_footprints');
const Movement = require('../src/movement');

test('every town offers four unique house designs and Aldermoot offers the castle',()=>{
  assert.equal(new Set(E.catalog.map(p=>p.id)).size,33);
  for(let r=1;r<=8;r++)assert.equal(E.stock(r).length,r===8?5:4);
  assert.equal(E.plan('8-castle').price,150000);
});

test('every estate has a fitted open door at the centre of its physical approach',()=>{
  const src=path.resolve(__dirname,'../src/artestates.js');
  const art=vm.runInNewContext(fs.readFileSync(src,'utf8')+'\nEstateArt.walkIn');
  assert.equal(Object.keys(art).length,E.catalog.length);
  for(const {id,w,h} of E.catalog){
    const design=art[id];
    assert.ok(design,id);
    assert.ok(Number.isSafeInteger(design.height)&&design.height>0,id);
    const shape=Footprint.compileTrace(design.trace);
    assert.equal(shape.w,w,id);
    assert.equal(shape.h,h,id);
    assert.ok(shape.points.every(([x,y])=>x>=0&&x<=w&&y>=0&&y<=h),id);
    const door=design.door, radius=Movement.radius;
    assert.ok(Footprint.footClear(shape,door,h,door,h-2,radius),id);
    assert.ok(Footprint.footClear(shape,door,h-2,door,h,radius),id);
    assert.equal(Footprint.footClear(shape,door,h,door,h-2,radius,true),false,id);
  }
});

test('clearance rings are separate from foundations at every tier',()=>{
  for(const plan of E.catalog){
    const ring=E.setback(30,30,plan.w,plan.h);
    assert.equal(new Set(ring).size,2*(plan.w+plan.h)+4,plan.id);
    assert.ok(ring.includes('29,29')&&ring.includes(E.cell(30+plan.w,30+plan.h)),plan.id);
    assert.ok(E.rect(30,30,plan.w,plan.h).every(key=>!ring.includes(key)),plan.id);
  }
});

test('layout 2 and old paid homes restore without a runtime boundary or a gate',()=>{
  const home={id:'paid',blueprint:'1-cottage',layout:2,w:5,h:5,x:40,y:44,
    chest:[{id:'keepsake'}],stalls:{'stall-8':{id:'stall-8',x:49,y:50}}};
  assert.ok(E.validHome(home,100,100));
  const legacy={...home,land:['40,44','48,49'],gate:{from:'48,49',to:'49,49',side:1}};
  assert.ok(E.validHome(legacy,100,100));
  assert.deepEqual(legacy.land,['40,44','48,49']);
  assert.equal(E.validHome({...home,stalls:{'stall-8':{id:'stall-8',x:98,y:50}}},100,100),false);
});

test('relocating farm assets keeps cultivation, furrows and paid workers attached',()=>{
  const state=Farm.create(), a=Farm.tileId('home','3,1'), b=Farm.tileId('home','3,2');
  state.parcels.home={tiles:{'3,1':{id:a,soil:'tilled',crop:{id:'oats',elapsed:97}},
    '3,2':{id:b,soil:'tilled',crop:null}},furrows:[[a,b]]};
  state.workers.one={paid:125,tiles:[a,'another-estate-tile']};
  Farm.shiftParcel(state,'home',2,-1);
  const moved=state.parcels.home;
  const first=Farm.tileId('home','5,0'), second=Farm.tileId('home','5,1');
  assert.equal(moved.tiles['5,0'].crop.elapsed,97);
  assert.equal(moved.tiles['5,0'].id,first);
  assert.deepEqual(moved.furrows,[[first,second]]);
  assert.deepEqual(state.workers.one,{paid:125,tiles:[first,'another-estate-tile']});
});

test('the estate reset removes physical possessions once and retains balances and progress',()=>{
  const world={homes:[{id:'h1',chest:[42]}],slots:[{gold:10,bank:{gold:20},sk:{magery:40},deeds:[{}],
    interior:{id:'estate:h1'},cartography:{waypoint:{id:'h1'}}},null,{gold:1000,deeds:[{}]}],
    farm:{gold:60,parcels:{h1:{}},stable:{capacity:1,animals:{a:{}}},discoveries:{pony:true},stands:{1:{}}},
    atlas:{owned:true,homeId:'h1'}};
  E.resetLegacy(world,()=>[25,24]);
  assert.deepEqual(world.homes,[]);
  assert.deepEqual(world.slots[0],{gold:10,bank:{gold:20},sk:{magery:40},interior:null,cartography:{},pos:[25,24]});
  assert.deepEqual(world.slots[2],{gold:1000});
  assert.equal(world.farm.gold,60);
  assert.deepEqual(world.farm.discoveries,{pony:true});
  assert.equal(world.farm.stable.capacity,0);
  assert.deepEqual(world.atlas,{owned:true,homeId:null});
  world.homes.push({id:'h2'});
  assert.deepEqual(E.resetLegacy(world).homes,[{id:'h2'}]);
});

test('paid estates and duplicate legacy deeds survive a missing version marker',()=>{
  const a={blueprint:'1-cottage'},b={blueprint:'1-cottage'},c={shape:0,mat:0};
  const world={homes:[{id:'home-a',blueprint:'1-cottage'}],slots:[{deeds:[a,b,c]}],
    farm:{sightings:{hart:{attempt:{owner:'owner-1',progress:2}}}}};
  E.preservePaidEstates(world);
  assert.equal(world.estateVersion,1);
  assert.equal(world.homes[0].id,'home-a');
  assert.equal(world.farm.sightings.hart.attempt.progress,2);
  assert.equal(new Set([a.uid,b.uid,c.uid]).size,3);
  const saved=structuredClone(world);
  E.preservePaidEstates(world);
  assert.deepEqual(world,saved);
});

test('articulated estate volumes preserve the paid foundation and every furnished deck',()=>{
  for(const plan of E.catalog){
    const {w,h}=plan, structure=E.structure(plan);
    assert.equal(structure.length,plan.floors,plan.id);
    assert.deepEqual(structure[0],{covered:[{x:0,y:0,w,h}],terraces:[]},plan.id);
    for(const deck of structure){
      const all=[...deck.covered,...deck.terraces];
      assert.ok(Math.abs(all.reduce((n,p)=>n+p.w*p.h,0)-w*h)<1e-7,plan.id);
      all.forEach((p,index)=>{
        assert.ok(p.x>=0&&p.y>=0&&p.x+p.w<=w+1e-7&&p.y+p.h<=h+1e-7,plan.id);
        for(const q of all.slice(index+1)){
          const dx=Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x);
          const dy=Math.min(p.y+p.h,q.y+q.h)-Math.max(p.y,q.y);
          assert.ok(dx<1e-7||dy<1e-7,plan.id+' has overlapping parts');
        }
      });
    }
    assert.equal(structure.at(-1).terraces.length,plan.floors>1?1:0,plan.id);
    assert.equal(E.structure(plan,...plan.old).at(-1).terraces.length,0,plan.id);
  }
});

test('regional room partitions retain fitted cells and expose distinct routes',()=>{
  const diagrams=new Set();
  for(const plan of E.catalog){
    const {w,h}=plan, reserved=[[1,1],[Math.floor(w/2),h-2],[w-2,h-3]];
    for(let floor=0;floor<plan.floors;floor++){
      const diagram=E.roomLayout(plan,w,h,floor,reserved);
      if(plan.tier==='castle'){
        assert.equal(diagram,undefined);
        continue;
      }
      for(const [x,y] of reserved)assert.equal(diagram[y][x],'.');
      if(!floor&&plan.tier==='manor')diagrams.add(diagram.join('/'));
    }
    const access=E.entryProfile(plan);
    if(plan.style===2){
      assert.ok(access.run<1&&access.treads===3);
      assert.equal(access.deck/access.treads,.16);
    }else assert.equal(access.deck,0);
  }
  assert.ok(diagrams.size>=6,'manors have different partition and passage arrangements');
});

test('new partitions keep the chest approach open after blocking furniture is fitted',()=>{
  const p=E.plan('5-great-house'),door=[4,5],chest=[1,1];
  const furniture=[[1,1],[2,1],[2,3],[1,5]];
  const diagram=E.roomLayout(p,p.w,p.h,0,[...furniture,door,[7,4],[7,5]],furniture,door);
  const seen=new Set([E.cell(...door)]), queue=[E.cell(...door)];
  for(let i=0;i<queue.length;i++){
    for(const key of E.neighbors(queue[i])){
      const [x,y]=E.xy(key);
      if(x<1||x>=p.w-1||y<1||y>=p.h-1||diagram[y][x]==='#'||
        furniture.some(([cx,cy])=>x===cx&&y===cy)||seen.has(key))continue;
      seen.add(key);queue.push(key);
    }
  }
  assert.ok(E.neighbors(E.cell(...chest)).some(key=>seen.has(key)));
});

test('an upgrade honors the owned receipt for a cleared but previously blocked tile',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../src/scene_estates.js'),'utf8');
  const w=32,h=32,index=(x,y)=>y*w+x;
  const tiles=()=>new Uint8Array(w*h);
  const home={id:'estate',blueprint:'1-cottage',layout:2,x:10,y:10,w:5,h:5,
    cleared:{'15,11:3':{key:'15,11',scenery:3}}};
  const world={w,h,blds:[{home}],districts:[],seen:tiles().fill(1),t:tiles(),b:tiles(),
    keep:tiles(),o:tiles(),solid:tiles(),occ:new Map()};
  // Reachability was surveyed while the old setback tree was still solid.
  world.seen[index(15,11)]=0;
  const context={world,map:world,host:{},P:null,Estates:E,Farm,
    EstateArt:{legacyDoorFractions:{}},Geography:{inTown:()=>false},
    request:{kind:'upgrade',home,x:10,y:10,blueprint:E.plan('1-homestead')}};
  const quote=vm.runInNewContext(src+'\nestateFits(request)',{...context});
  assert.equal(quote.why,null);
  assert.equal(quote.price,E.plan('1-homestead').price-E.plan('1-cottage').price);
  delete home.cleared;
  assert.equal(vm.runInNewContext(src+'\nestateFits(request)',{...context}).why,'ground');
});
