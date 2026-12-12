const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {test} = require('node:test');
const {runInNewContext} = require('node:vm');
const Estates = require('../src/estates');
const Farm = require('../src/farm');
const InteractionRules = require('../src/interaction_rules');

function sceneFixture() {
  const w=24,h=24,index=(x,y)=>y*w+x;
  const home={id:'farm',x:8,y:8,w:2,h:2};
  const world={w,h,blds:[{home}],ents:[],districts:[],seen:new Uint8Array(w*h).fill(1),
    b:new Uint8Array(w*h),t:new Uint8Array(w*h),o:new Uint8Array(w*h),keep:new Uint8Array(w*h),
    solid:new Uint8Array(w*h),occ:new Map()};
  const P={x:12,y:12,fx:12,fy:12};
  const mode={home,gold:100};
  const flags={tool:'hoe',active:true,intent:'plant'};
  const calls=[];
  const parcels={};
  const context={world,map:world,P,Estates,Farm,InteractionRules,GHOST:null,tallyView:null,zoom:1,
    cam:{x:0,y:0},EstateArt:{legacyDoorFractions:{}},Geography:{inTown:()=>false},
    interactionAvailable:()=>flags.active,interactionDistance:e=>InteractionRules.distance(P,e,world),
    visibleTarget:e=>!e.hidden,sceneEntities:()=>world.ents,
    combatEntity:e=>e.kind==='mon',clearSceneControls:()=>{},interactNear:e=>calls.push(e),
    sceneGroundPoint:(x,y)=>[x,y],tallyGroundTap:(x,y)=>[x,y],regionalElevation:()=>0,
    host:{farmTool:tool=>flags.tool===tool,fieldPlotMode:()=>mode,fieldPlotIntent:()=>flags.intent,
      farmParcels:()=>parcels,workFieldPlot:target=>calls.push(target)}};
  runInNewContext(readFileSync(require.resolve('../src/scene_estates'),'utf8')+
    '\nObject.assign(api,{fieldPlotMode,fieldPlotTargets,validateFieldClaim,tapFieldPlot,tapFieldAnimal,drawFieldPlots,'+
    'setHover:point=>{fieldPlotHover=point;}});',
    Object.assign(context,{api:{}}));
  return { ...context.api,context,home,mode,flags,calls,world,index,parcels };
}

test('new field claims share estate fit, reach, ownership and price for highlights and taps',()=>{
  const s=sceneFixture();
  const target=s.validateFieldClaim(12,12);
  assert.equal(target.cell,'0,0');
  assert.equal(target.price,Farm.tillPrice);
  assert.equal(s.validateFieldClaim(14,12),null,'Beyond reach');
  assert.equal(s.validateFieldClaim(13,13),null,'Beyond diagonal reach');
  s.world.t[s.index(13,12)]=4;
  s.world.o[s.index(12,13)]=2;
  s.world.occ.set(s.index(11,12),{kind:'mon'});
  const targets=s.fieldPlotTargets(s.fieldPlotMode());
  for(const [x,y] of [[13,12],[12,13],[11,12]])assert(!targets.some(t=>t.x===x&&t.y===y));
  assert.equal(s.tapFieldPlot(13.5,12.5,null),true);
  assert.deepEqual(s.calls,[]);
  assert.equal(s.tapFieldPlot(12.5,12.5,null),true);
  assert.equal(s.calls[0].cell,'0,0');
  s.mode.gold=99;
  assert.equal(s.validateFieldClaim(12,12),null);
  s.mode.gold=100;
  s.flags.active=false;
  assert.equal(s.validateFieldClaim(12,12),null);
  s.flags.active=true;
  s.flags.tool=null;
  assert.equal(s.tapFieldPlot(12.5,12.5,null),false);
  assert.equal(s.calls.length,1);
  s.flags.tool='hoe';
  s.mode.home={...s.home,id:'wrong-home'};
  assert.equal(s.validateFieldClaim(12,12),null);
});

test('registered tiles use planting intent, and an overlapping nearer hostile keeps its own target',()=>{
  const s=sceneFixture();
  const tile={kind:'farmplot',x:12,y:12,fx:12,fy:12,cell:'0,0'};
  s.world.ents.push(tile);
  s.parcels.farm={tiles:{'0,0':{soil:'tilled'}}};
  assert.equal(s.validateFieldClaim(12,12),null,'Cannot re-buy an owned tile');
  assert.equal(s.fieldPlotTargets(s.fieldPlotMode()).find(t=>t.entity===tile).intent,'plant');
  assert.equal(s.tapFieldPlot(12.1,12.1,null),true);
  assert.equal(s.calls.pop(),tile);
  s.flags.intent=null;
  assert(!s.fieldPlotTargets(s.fieldPlotMode()).some(t=>t.entity===tile));
  s.flags.tool='crook';
  const animal={kind:'farmwild',x:12,y:13,fx:12,fy:13,rendered:{left:40,right:60,topY:40,bottom:60}};
  const hostile={kind:'mon',rendered:{left:42,right:55,topY:37,bottom:62}};
  s.world.ents.push(animal,hostile);
  assert.equal(s.tapFieldAnimal(50,50),false);
  assert.deepEqual(s.calls,[]);
  hostile.hidden=true;
  assert.equal(s.tapFieldAnimal(50,50),true);
  assert.equal(s.calls.pop(),animal);
  s.flags.tool=null;
  assert.equal(s.tapFieldAnimal(50,50),false);
});

test('the legal tile and hover stay coincident with taps in both world projections',()=>{
  const s=sceneFixture(), paths=[];
  const g={save(){},restore(){},beginPath(){this.path=[];},closePath(){},
    moveTo(x,y){this.path.push([x,y]);},lineTo(x,y){this.path.push([x,y]);},
    fill(){paths.push({path:this.path,fill:this.fillStyle});},stroke(){}};
  for (const diagonal of [false,true]){
    s.context.tallyView=diagonal?{}:null;
    s.context.sceneGroundPoint=diagonal?(x,y)=>[x-y,x+y]:(x,y)=>[x,y];
    s.context.tallyGroundTap=diagonal?(x,y)=>[(y+x)/2,(y-x)/2]:(x,y)=>[x,y];
    const screen=s.context.sceneGroundPoint(12.5,12.5);
    s.setHover(screen);
    paths.length=0;
    s.drawFieldPlots(g);
    const active=paths.filter(p=>p.fill==='#ecc88f80');
    assert.equal(active.length,1);
    const center=active[0].path.reduce(([a,b],[x,y])=>[a+x/4,b+y/4],[0,0]);
    assert.ok(center.every((coordinate,i)=>Math.abs(coordinate-screen[i])<1e-9));
    assert(s.tapFieldPlot(...s.context.tallyGroundTap(...screen),null));
    assert.equal(s.calls.pop().cell,'0,0');
  }
});
