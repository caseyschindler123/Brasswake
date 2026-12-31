'use strict';
const {sourcePath} = require('../source.cjs');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const grounds = require('../../src/pilgrimage_competition_grounds');
const competition = require('../../src/pilgrimage_competition');
const calendar = require('../../src/world_calendar');
const fights=require(sourcePath('pilgrimage_competition_fight'));

test('Grand timing excludes SQL, includes missed attacks and waits for the committed strike',()=>{
  const fighter=competition.exhibition(8),e={};
  const grand=fights.encounter(e,fighter),regular=fights.encounter(e,fighter,'spectator');
  assert.equal(grand.foe.hp,270);
  assert.equal(grand.diff,100);
  assert.ok(regular.foe.hp<grand.foe.hp);
  assert.equal(grand.opponent.trial.guardSkill,100);
  assert.deepEqual(fights.clock(7,'official'),{seconds:60,attacks:14});
  assert.equal(fights.clock(1,'practice'),null);
  assert.equal(fights.clock(8,'spectator'),null);
  const timer=fights.clock(8,'official');
  assert.equal(fights.advanceClock(timer,90,true,false),'');
  assert.deepEqual(timer,{attacks:8,seconds:45});
  assert.equal(fights.advanceClock(timer,44,false,false),'');
  timer.attacks=0;
  assert.equal(fights.advanceClock(timer,2,false,true),'');
  assert.equal(fights.result(8,0),'win');
  assert.equal(fights.advanceClock(timer,.01,false,false),'No attacks left');
  assert.equal(fights.advanceClock(fights.clock(8,'official'),45,false,false),'Time expired');
});
const field=fs.readFileSync(sourcePath('scene_a'),'utf8');
const scene = field.slice(field.indexOf('const surfaceTextureScale='),field.indexOf('function gpat('))+
  ['scene_pilgrimage_stadium','scene_pilgrimage'].map(name =>
  fs.readFileSync(require.resolve('../../src/'+name),'utf8')).join('\n');

// Run the outdoor lifecycle and the actual renderer. Record the visible pass
// separately from the static stadium so motion cannot hide in a cached image.
function stage(pitch, mode = 'official', fighter = competition.exhibition(pitch.region)) {
  const caller = {kind:'folk',r:pitch.region,npcLook:{}};
  const world = {w:3000,ents:[caller,{id:pitch.id+'-board'}],occ:new Map(),
    pilgrimageGrounds:new Map([[pitch.id,pitch]])};
  const noop = ()=>{};
  const inert = new Proxy({},{get:()=>noop});
  const ground=[];
  const paint = new Proxy({createPattern:im=>({setTransform:scale=>ground.push([im.name,...scale])}),createLinearGradient:()=>inert,createRadialGradient:()=>inert},
    {get:(obj,key)=>obj[key] || noop});
  const context = {
    ground,DOMMatrix:class {scale(x,y){return [x,y];}},
    PilgrimageCompetition:competition, PilgrimageCompetitionGrounds:grounds,
    PilgrimageCompetitionFight:require(sourcePath('pilgrimage_competition_fight')),
    ActorRig:require('../../src/actor_rig'), K:3,T:16,TALLY_ADULT_SCALE:.85,vw:178,
    world,map:world,P:{fx:pitch.gate[0],fy:pitch.gate[1]},clearSight:()=>true,
    host:{calendar:()=>({...calendar.normalize(),elapsedMs:calendar.phaseStart(1,'day')})},tacticalClock:5000,performance,
    mk:(width,height)=>({width,height,getContext:()=>paint}),
    img:name=>({ok:true,im:{name,width:512,height:512}}),humanShadow:()=>({name:'shadow'}),
    npcFrame:(look,pose,actor)=>({name:actor===caller?'caller':actor.pilgrimageFighter,
      pose,width:32,height:64}),
    sceneGroundPoint:(x,y,z)=>[16*(x-y),8*(x+y)-13*z],
    regionalElevation:()=>0,paintedProfile:()=>0,interactionDistance:()=>1,
    architecturePiece:noop,regionalBox:noop,regionalFace:noop,regionalWall:noop,
    stopCombatApproach:noop,clearSceneControls:noop,updateDojo:noop,
    place:(x,y)=>{context.position=[x,y];},
    addEnt:(map,e)=>{map.ents.push(e);e.npcLook={};return e;}
  };
  vm.runInNewContext(scene,context);
  const actor = context.beginPilgrimageBout(pitch.region,fighter,mode);
  assert.equal(actor?.pilgrimageFighter,fighter.id);
  const frame = ms=>{
    context.tacticalClock = 5000+ms;
    const images=[],angles=[],positions=[];
    const g = {save:noop,restore:noop,scale:noop,globalAlpha:1,beginPath:noop,
      arc:noop,moveTo:noop,lineTo:noop,closePath:noop,stroke:noop,fill:noop,
      translate:(x,y)=>positions.push([x,y]),rotate:a=>angles.push(a),
      createLinearGradient:()=>inert,
      drawImage:(im,...args)=>{assert.ok(args.every(Number.isFinite));images.push(im);}};
    context.drawPilgrimageGrounds(g,0,0,3000,3000);
    return {raster:images.shift(),images,angles,positions,names:images.map(im=>im.name)};
  };
  return {context,frame,fighter,finish(result,back=true){
    context.endPilgrimageBout(back,result && Object.freeze({region:pitch.region,opponentId:fighter.id,...result}));
    assert.equal(world.ents.length,2);
    assert.equal(context.pilgrimageSavePosition(),null);
    if (back) assert.deepEqual(context.position,pitch.gate);
  }};
}

test('Crash lab can remove the crowd and caller without skipping the stadium raster',()=>{
  const {context,frame}=stage(grounds.surveyed(1));
  context.fieldLab={hideNpcs:1,stadiumAllocs:0};
  context.npcFrame=()=>assert.fail('hidden cast must not request art');
  const first=frame(40),second=frame(700);
  assert.ok(first.raster.width*first.raster.height>0);
  assert.equal(first.raster,second.raster);
  assert.deepEqual(second.images,[]);
  assert.equal(context.fieldLab.stadiumAllocs,1);
  assert.equal(vm.runInNewContext('paintPilgrimageStadium.retainedBytes()',context),first.raster.width*first.raster.height*4);
});

test('stadium signals move outside the cached stands and present each committed award at its gate',()=>{
  const finals=['hesper','pell','sela','gus','ness','aurel','signe','sorrel'];
  for(const pitch of [...Array.from({length:8},(_,i)=>grounds.surveyed(i+1)),grounds.field(1,[20,30])]){
    const {frame,context,finish,fighter}=stage(pitch,'official',competition.fighter(finals[pitch.region-1]));
    const early=frame(40),start=frame(700);
    assert.equal(early.raster,start.raster);
    assert.deepEqual(context.position,pitch.starts[0]);
    assert.deepEqual(start.names,['shadow','caller']);
    assert.equal(early.images[1].pose.row,0);
    assert.equal(start.images[1].pose.row,-1);
    assert.equal(start.angles.length,2);
    assert.ok(early.angles[0]>start.angles[0]);
    const screenX=([x,y])=>16*(x-y);
    const offset=screenX(pitch.starts[0])-start.positions[0][0];
    assert.ok(offset>38 && offset<55, 'The first flag must fit beside the fighter on a phone');
    context.vw=388;
    const desktop=frame(800);
    const [x,y]=pitch.starts[0];
    const depth=8*(x+y+1)-desktop.positions[0][1];
    assert.ok(depth>0 && depth<=60,'Move the flags below the desktop status and navigation panels');
    assert.deepEqual(frame(3600).images,[]);
    finish({outcome:'win',kind:pitch.region===8?'title':'mark'});
    context.updatePilgrimageWatch(0);
    assert.equal(context.map.ents.filter(e=>e.pilgrimageSpectator).length,0);
    const call=frame(3800),stamp=frame(4800),pass=frame(6200);
    assert.equal(stamp.raster,start.raster);
    assert.ok(call.names.includes(fighter.id));
    assert.ok(!call.names.includes('ui/seal.webp'));
    assert.deepEqual(stamp.names.slice(-2),['i/tome.webp','ui/seal.webp']);
    assert.ok(stamp.angles[0]<0);
    const gate=screenX(pitch.gate);
    const awayFromBoard=Math.sign(gate-screenX(pitch.board));
    assert.ok((stamp.positions.at(-1)[0]-gate)*awayFromBoard>0);
    assert.ok((stamp.positions.at(-1)[0]-pass.positions.at(-1)[0])*awayFromBoard>10);
    assert.deepEqual(frame(7200).images,[]);
    context.updatePilgrimageWatch(0);
    assert.equal(context.map.ents.filter(e=>e.pilgrimageSpectator).length,2);
  }
});

test('no award for an ordinary win, draw, concession, defeat, failed write or unofficial bout',()=>{
  for(const outcome of ['win','tie','yield','loss']){
    const {frame,finish}=stage(grounds.surveyed(6));
    finish({outcome,kind:'bout'});
    assert.equal(frame(1200).angles.length,2);
    assert.ok(!frame(2000).names.includes('i/tome.webp'));
  }
  for(const [mode,result,back] of [
    ['official',null,true],['official',{opponentId:'unknown'},true],['official',{region:3},true],
    ['official',{},false],['practice',{},true],['exhibition',{},true]
  ]){
    const {frame,finish}=stage(grounds.field(1,[50,50],mode==='practice'?mode:'official'),mode);
    if (mode!=='official') assert.deepEqual(frame(400).images,[]);
    finish(result && {kind:'mark',outcome:'win',...result},back);
    assert.deepEqual(frame(2000).images,[]);
  }
});

test('all tournament pitches and rims follow world material size on the first bake only',()=>{
  const pitches=['trail','planks','trail','planks','dry','dry','trail','beach'];
  for(const [i,name] of pitches.entries()){
    const {frame,context}=stage(grounds.surveyed(i+1));
    frame(30);
    const count=context.ground.length;
    if(name!=='dry')assert.ok(context.ground.some(([f,x,y])=>f==='g/'+name+'.webp'&&x<1&&y<1),name);
    assert.ok(context.ground.some(([f])=>f==='g/marble.webp'||f==='g/planks.webp'));
    frame(500);
    assert.equal(context.ground.length,count);
  }
});
