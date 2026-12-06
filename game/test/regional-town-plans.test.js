const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Buildings=require('../src/buildings');
const RegionalBuildingForms=require('../src/regional_building_forms');
const RegionalTownPlans=require('../src/regional_town_plans');
const TerrainEdges=require('../src/terrain_edges');
const RegionalWalks=require('../src/regional_walks');
global.RegionalWalks=RegionalWalks;
const migrateRegionalPosition=require('../src/regional_save');

const source=fs.readFileSync(path.resolve(__dirname,'../docs/plans/2026-12-05-town-atlas.html'),'utf8');
const atlas=JSON.parse(source.match(/<script id="survey" type="application\/json">([^<]*)<\/script>/)[1]);

test('eight measured architect plots have the mapped door and a connected public walk',()=>{
  assert.equal(atlas.length,8);
  for(const d of atlas){
    const [x,y,w,h,side,offset,walk]=RegionalTownPlans.architects[d.r];
    const lot=d.buildings.find(b=>b.id==='architect-'+d.r);
    assert.deepEqual([lot.x,lot.y,lot.w,lot.h,lot.doors[0].side,lot.doors[0].offset],[x,y,w,h,side,offset]);
    const b=Buildings.compile({id:lot.id,x,y,w,h,doors:[{side,offset}]});
    const outside=b.doors[0].outside;
    assert.deepEqual(walk[0],[x+outside.x,y+outside.y]);
    assert.deepEqual(lot.route,walk);
    for(let i=1;i<walk.length;i++)assert.equal(Math.abs(walk[i][0]-walk[i-1][0])+Math.abs(walk[i][1]-walk[i-1][1]),1);
    const [left,top,right,bottom]=d.city;
    assert.ok(x>=left&&y>=top&&x+w-1<=right&&y+h-1<=bottom);
  }
});

test('articulated regional parcels agree with the measured maps and preserve door and stair landings',()=>{
  let n=0,upper=0;
  for(const district of atlas)for(const b of district.buildings){
    if(!b.beforeGrid)continue;
    const {id,r,slot,x,y,w,h}=b,originalWidth=b.beforeW||w,tiles=Array.from(b.beforeGrid,Number);
    const form=RegionalBuildingForms.spec(id,r,slot,x,y,originalWidth,h,tiles);
    const diagram=RegionalBuildingForms.ground(originalWidth,h,tiles,form);
    const result=Buildings.compile({id,x,y,w,h,diagram,doors:b.doors.map(({side,offset})=>({side,offset}))});
    assert.equal(Array.from(result.tiles).join(''),b.grid,id);
    assert.deepEqual(result.doors,b.doors,id);
    assert.ok(result.tiles.includes(Buildings.VOID)||result.tiles.includes(Buildings.COURT),id);
    for(const v of b.venues)for(const [xx,yy] of [v.street,v.landing])
      assert.equal(Buildings.walkable(result,xx-x,yy-y),true,id);
    if(form.upper){
      const diagram=RegionalBuildingForms.diagram(w,h,result.tiles,form.upper,true);
      const above=Buildings.compile({id:id+'-upper',w,h,diagram,doors:[]});
      assert.equal(Array.from(above.tiles).join(''),b.upperGrid);
      assert.ok(above.roof.reduce((a,b)=>a+b)<result.roof.reduce((a,b)=>a+b));
      for(const v of b.venues.filter(v=>v.f>0))
        assert.equal(Buildings.walkable(above,v.landing[0]-x,v.landing[1]-y),true,id);
      upper++;
    }
    n++;
  }
  assert.equal(n,124);
  assert.equal(upper,2);
});

test('both projected drop orientations consider the dry inside corner past adjacent water',()=>{
  const t=new Uint8Array(6*6).fill(4),m={t,w:6,h:6};
  t[3*6+3]=3;
  for(const corners of [
    [[3,2],[3,3],[3.55,2.55],[3.55,3.55]],
    [[2,3],[3,3],[2.55,3.55],[3.55,3.55]]
  ]) assert.deepEqual(TerrainEdges.dryOverlaps(m,...corners),[[3,3]]);
  t[3*6+3]=4;
  assert.deepEqual(TerrainEdges.dryOverlaps(m,[3,2],[3,3],[3.55,2.55],[3.55,3.55]),[]);
});

test('legacy Haverly casino positions translate once while overlapping wool-hall points stay in place',()=>{
  const slot={pos:[584,759],interior:{id:'casino-3',x:4,y:5,back:[584,762]},dungeon:{back:[577,759]},
    deathPending:{at:[574,761]},remains:{x:586,y:759}};
  migrateRegionalPosition(slot);
  assert.deepEqual(slot.pos,[587,759]);
  assert.deepEqual(slot.interior.back,[587,762]);
  assert.deepEqual([slot.interior.x,slot.interior.y],[4,5]);
  assert.deepEqual(slot.dungeon.back,[577,759]);
  assert.deepEqual(slot.deathPending.at,[574,761]);
  assert.deepEqual(slot.remains,{x:589,y:759});
  const snapshot=structuredClone(slot);
  migrateRegionalPosition(slot);
  assert.deepEqual(slot,snapshot);
});

test('the approved atlas compiles to the checked-in runtime register',()=>{
  require('node:child_process').execFileSync(process.execPath,[
    path.resolve(__dirname,'../docs/plans/compile-eight-walks.cjs'),'--check'
  ]);
  const forms=fs.readFileSync(path.resolve(__dirname,'../src/scene_regional_forms.js'),'utf8');
  const {regionalDiagram}=vm.runInNewContext(forms+'\n({regionalDiagram})');
  for(const town of RegionalWalks.slice(1))for(const [id,spec] of Object.entries(town.buildings)){
    if(spec.surveyed)continue;
    const plan=Buildings.compile({...spec,id,diagram:regionalDiagram(spec)});
    assert.equal(plan.tiles.join(''),spec.grid,id);
  }
});
