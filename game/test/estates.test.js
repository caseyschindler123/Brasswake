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
  assert.equal(E.starter(E.plan('2-cottage'),5,5,'7,10').cells.length,65);
});

test('every estate has a fitted open door at the centre of its physical approach',()=>{
  const src=path.resolve(__dirname,'../src/artestates.js');
  const art=vm.runInNewContext(fs.readFileSync(src,'utf8')+'\nEstateArt.walkIn');
  assert.equal(Object.keys(art).length,E.catalog.length);
  for(const {id,w,h} of E.catalog){
    const design=art[id];
    assert.ok(design,id);
    assert.ok(fs.statSync(path.resolve(__dirname,'../art',design.file)).size>0,id);
    assert.ok(fs.statSync(path.resolve(__dirname,'../art',design.open)).size>0,id);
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

test('coastal starter property replaces lost yard cells and stays connected outside the house',()=>{
  const plan=E.plan('2-cottage'), door='7,10';
  const inland=E.starter(plan,5,5,door);
  const unavailable=new Set(inland.cells.filter(key=>E.xy(key)[0]<5).slice(0,12));
  assert.equal(unavailable.size,12);
  const read=key=>unavailable.has(key)?{why:'ground'}:{};
  const coast=E.starter(plan,5,5,door,read);
  assert.equal(coast.missing,0);
  assert.equal(coast.cells.length,65);
  assert.equal(coast.cells.filter(key=>!inland.cells.includes(key)).length,12);
  const yard=new Set(coast.cells.filter(key=>!E.rect(5,5,5,5).includes(key)));
  assert.equal(E.flood(door,yard).size,40);
  assert.deepEqual(E.starter(plan,5,5,door,read),coast);
  assert.ok(E.starter(plan,5,5,door,key=>key===door?{}:{why:'ground'}).missing>0);
});

test('new foundations reserve all four sides and corners within the existing yard budgets',()=>{
  for(const plan of E.catalog){
    const x=30,y=30, door=E.cell(x+(plan.w>>1),y+plan.h);
    const ring=E.setback(x,y,plan.w,plan.h);
    assert.equal(ring.length,2*(plan.w+plan.h)+4,plan.id);
    const coast=key=>E.xy(key)[0]<x-1?{why:'ground'}:{};
    const lot=E.starter(plan,x,y,door,coast,[],ring);
    assert.equal(lot.missing,0,plan.id);
    assert.equal(lot.cells.length,plan.w*plan.h+plan.yard,plan.id);
    assert.ok(ring.every(key=>lot.cells.includes(key)),plan.id);
    assert.ok(lot.cells.every(key=>!coast(key).why),plan.id);
  }
});

test('a setback must be walkable and quotes existing clearance fees for removable scenery',()=>{
  const plan=E.plan('1-cottage'),x=30,y=30,door='32,35';
  const footprint=E.rect(x,y,plan.w,plan.h),setback=E.setback(x,y,plan.w,plan.h);
  const options={kind:'house',request:E.starter(plan,x,y,door,()=>({}),[],setback).cells,
    footprint,setback,door,exit:()=>true};
  for(const key of ['29,29','35,35','29,32','35,32','32,29','32,35']){
    const quote=E.quote({...options,read:k=>k===key?{why:'ground',impassable:true}:{}});
    assert.equal(quote.why,'setback',key);
    assert.ok(quote.errors.some(error=>error.key===key),key);
  }
  const tree={id:'tree',key:door};
  const quote=E.quote({...options,read:key=>key===door?{object:tree,impassable:true}:{}});
  assert.equal(quote.why,null);
  assert.deepEqual(quote.objects,[tree]);
  assert.equal(quote.price,E.prices.clearance);
  assert.equal(E.quote({...options,fixed:['29,29'],read:()=>({})}).why,'setback');
  assert.equal(E.quote({...options,request:options.request.filter(key=>key!=='29,29'),read:()=>({})}).why,'setback');
});

test('coastal land expansion adds only selected dry tiles connected to the parcel',()=>{
  const owned=['5,5'];
  const drag=['5,5','6,5','7,5','8,5','5,6','5,7'];
  const shore=new Set(['7,5','5,6']);
  const request=E.expansion(owned,drag,key=>shore.has(key)?{why:'ground'}:{});
  assert.deepEqual(request,['6,5']);
  const quote=E.quote({kind:'land',owned,request,door:'5,5',read:()=>({}),exit:()=>true,shore:key=>shore.has(key)});
  assert.equal(quote.price,25);
  assert.deepEqual(quote.edges.filter(edge=>edge.shore).map(edge=>edge.to).sort(),['5,6','7,5']);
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

test('placement deduplicates large trees, preserves the yard and uses an accessible gate',()=>{
  const request=E.rect(2,2,7,7),footprint=E.rect(4,4,3,3);
  const moved=new Set(['4,4','4,5','7,4']);
  const options={kind:'house',request,footprint,door:'5,7',
    read:(key,construction)=>moved.has(key)?{object:{id:'tree',key},impassable:true}:{},
    exit:()=>true};
  const q=E.quote(options);
  assert.equal(q.why,null);
  assert.equal(q.price,100);
  assert.equal(q.objects.length,1);
  assert.equal(q.edges.length,28);
  assert.deepEqual(q.gate,{from:'5,8',to:'5,9',side:2});
  assert.equal(E.quote({...options,exit:()=>false}).why,'path');
  assert.equal(E.quote({...options,read:key=>key==='8,8'?{why:'ground'}:{}}).why,'ground');
});

test('extensions buy only new edge-connected owned tiles',()=>{
  const owned=E.rect(2,2,3,3);
  const fixed={kind:'land',owned,door:'3,3',read:()=>({}),exit:()=>true};
  const q=E.quote({...fixed,request:E.rect(4,2,2,3)});
  assert.equal(q.added,3);
  assert.equal(q.price,75);
  assert.equal(q.edges.length,14);
  assert.equal(E.quote({...fixed,request:['5,5']}).why,'disconnected');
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

test('adjustable yards preserve the setback, redistribute wet land and charge only for excess dry tiles',()=>{
  const blueprint=E.plan('1-cottage'),x=10,y=10,door=E.cell(12,15);
  const required=E.setback(x,y,blueprint.w,blueprint.h);
  const read=key=>E.xy(key)[0]>17?{why:'ground'}:{};
  const small=E.shapedYard(blueprint,x,y,door,read,required,[9,9,15,15]);
  assert.equal(small.cells.length,65);
  assert.ok(small.redistributed>0);
  assert.ok(required.every(key=>small.cells.includes(key)));
  const broad=E.shapedYard(blueprint,x,y,door,read,required,[9,9,20,17]);
  assert.ok(broad.omitted>0);
  assert.ok(broad.cells.every(key=>E.xy(key)[0]<=17));
  const q=E.quote({kind:'house',request:broad.cells,footprint:E.rect(x,y,5,5),setback:required,door,read,
    exit:key=>E.xy(key)[0]!==18,shore:key=>E.xy(key)[0]===18,allowance:40});
  assert.equal(q.why,null);
  assert.ok(q.extra>0);
  assert.equal(q.price,q.extra*25);
  assert.ok(q.edges.some(e=>e.shore));
  assert.notEqual(E.xy(q.gate.to)[0],18);
  assert.equal(E.shapedYard(blueprint,x,y,door,read,required,[10,9,15,15]).why,'setback');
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
