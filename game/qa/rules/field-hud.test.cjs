'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {sourcePath}=require('../source.cjs');
const Tracking=require(sourcePath('task_tracking'));
const Competition=require(sourcePath('pilgrimage_competition'));
const Calendar=require(sourcePath('world_calendar'));

test('Bag fills against normal carrying weight while penalties and the STOP badge remain distinct',()=>{
  const game=fs.readFileSync(sourcePath('game'),'utf8');
  const style={},button={style:{setProperty:(key,val)=>style[key]=val},dataset:{},setAttribute(){}};
  let mg=0;
  const render=new Function('$','S','carried','CarryLoad','carryLabel',
    game.slice(game.indexOf('  function showLoadBadge('),game.indexOf('  function renderNav('))+';return showLoadBadge')(
      ()=>button,{path:'mage'},()=>({mg,factor:mg>120?0:mg>80?.5:1}),{normalMg:80},String);
  for(const [weight,load,hue,badge] of [[0,0,109],[60,75,54],[80,100,0],[105,100,0,'−50%'],[130,100,0,'STOP'],[20,25,109]]){
    mg=weight;render();
    assert.equal(style['--bag-load'],load.toFixed(2)+'%');
    assert.equal(style['--bag-tone'],'hsl('+hue+' 62% 53%)');
    assert.equal(button.dataset.carry,badge);
  }
});

test('kill XP merges and stays for four seconds from the latest award',()=>{
  const code=fs.readFileSync(sourcePath('scene_b'),'utf8'),floats=[];
  let now=0;
  const award=new Function('P','floats','performance','return ({'+
    code.slice(code.indexOf('    killXP(amount)'),code.indexOf('    fall() {',code.indexOf('    killXP(amount)')))+'}).killXP')({},floats,{now:()=>now});
  award(12);now=3600;award(7);award(-1);
  assert.equal(floats.length,1);
  assert.equal(floats[0].txt,'+19 XP');
  assert.equal(floats[0].duration,4);
  assert.equal(floats[0].born,3600);
  now=7600;award(3);assert.equal(floats[1].xp,3);
});

test('Walking keeps ordered nearby scenery, distant exceptions, and live house references',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const start=src.indexOf('  function nearbyScenery(');
  assert.ok(start>=0,'a short walk should not search the whole world every frame');
  const select=new Function('HARBOUR_VESSELS',src.slice(start,src.indexOf('  function measuredVenueProp(',start))+';return nearbyScenery')({pi_dhow:1});
  const prop=(x,kind='tree0',y=40)=>({x,y,kind});
  const home={x:1001,y:40,w:7,h:8,walkInEstate:true};
  let reads=0;
  const far={get x(){reads++;return 999;},y:50,kind:'stall'};
  const m={props:[far,prop(18),prop(840,'lamp'),prop(24),prop(31.2),prop(410,'pi_dhow'),
    prop(51),prop(234,'pi_hull'),{...prop(530),berth:{}},prop(61,'stall',72),prop(78)],
    blds:[{x:14,y:15,w:6,h:10},home,{x:54,y:77,w:7,h:2},{x:54,y:89,w:7,h:2},{x:850,y:39,w:5,h:7}]};
  const exact=(set,l,t,r,b)=>[
    set.props.filter(o=>o.x>=l&&o.x<=r&&o.y>=t&&o.y<=b||o.berth||['pi_dhow','pi_hull','lamp'].includes(o.kind)),
    set.blds.filter(o=>o.walkInEstate||o.x+o.w>=l&&o.x<=r&&o.y+o.h>=t&&o.y<=b+7)
  ];
  const check=(l,t,r,b)=>{
    const subset=select(m,l,t,r,b);
    const got=exact(subset,l,t,r,b),expected=exact(m,l,t,r,b);
    for(let i=0;i<2;i++){
      assert.equal(got[i].length,expected[i].length);
      got[i].forEach((o,j)=>assert.equal(o,expected[i][j]));
    }
    return subset;
  };
  const first=check(20,25,80,70);
  assert(!first.props.includes(far));assert(!first.blds.includes(m.blds.at(-1)));
  assert.equal(check(20,25,80,82),first,'outermost building row at the reuse boundary');
  reads=0;
  for(let j=0;j<120;j++)assert.equal(select(m,20+j/30,25,80+j/30,70),first);
  assert.equal(reads,0,'a stationary distant object must stay out of the per-frame loop');
  for(const x of [28,31.2,51,90,300,345,800,950,32,0])check(x,21,x+75,74);
  check(-400,-350,980,1000);
  m.props=[prop(23),...m.props.slice(1)];check(20,25,80,70);
  m.blds=[{x:22,y:29,w:6,h:9},...m.blds.slice(1)];check(20,25,80,70);
  m.blds.push({x:43,y:35,w:2,h:2});check(20,25,80,70);
  m.blds=m.blds.slice(1);check(20,25,80,70);
  // Restoring a new home can remove and add before the very next frame.
  for(const mutation of ['m.blds.splice(k,1)','m.blds.push(o); m.lights.push']){
    const at=src.indexOf(mutation);assert.ok(at>0);
    assert.match(src.slice(at-80,at+140),/m\.fieldScenery\s*=\s*null/);
  }
});

test('The pursuit badge skips the second roster search only when the field can rule it out',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const select=new Function(src.slice(src.indexOf('  function fieldActors('),src.indexOf('  function minimapBounds('))+';return fieldActors')();
  const far={x:800,y:800,fx:800,fy:800};
  const scan=(allowed=()=>false)=>select([far],[0,0,20,20],null,allowed);
  assert.equal(scan().checkBadge,false);
  for(const flags of [{chase:2,npcHunter:true},{engaged:true,dying:1},{combat:{phase:'chase'},pilgrimageSpectator:true}]){
    Object.assign(far,flags);
    assert.equal(scan().checkBadge,true);
    assert.equal(scan().pursuit,null);
    for(const key of Object.keys(flags))delete far[key];
  }
  assert.equal(scan().checkBadge,false);
  assert.equal(scan(false).checkBadge,true,'room roster may differ');
  far.chase=1;assert.equal(scan(()=>true).pursuit,far);
});

test('Minimap tracking skips irrelevant stable queries and preserves forage and animal boundaries',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  let senses=0,sense,tracking=false,visible=true;
  const P={x:0,y:0};
  const host={farmSenses:()=>{senses++;return sense},findForage:()=>true,farmTracking:()=>tracking};
  const tracked=new Function('P','host','Farm','clearSight','isSwimming',src.slice(src.indexOf('  function trackedFarmEntity('),
    src.indexOf('  let farmRefreshAt='))+';return trackedFarmEntity')(P,host,{crops:{seed:{regions:[2]}}},()=>visible,()=>false);
  const seen=(kind,x,y=0,hidden=false)=>tracked({kind,x,y,hidden,crop:'seed'});
  for(const k of ['guard','boatseller','fish','folk','no-such-marker'])assert.equal(seen(k,1),false);
  assert.equal(seen('farmplant',9),false);assert.equal(seen('mon',0,13),false);
  assert.equal(senses,0);
  assert.equal(seen('farmplant',3,4),true);
  visible=false;assert.equal(seen('farmplant',3,4),false);
  sense='hart';assert.equal(seen('farmplant',8,0,true),true);
  assert.equal(seen('farmplant',8,1,true),false);
  for(sense of ['elk','glasshorn']){
    assert.equal(seen('mon',12),true);assert.equal(seen('farmwild',0,12),true);assert.equal(seen('mon',12,1),false);
  }
  sense=null;assert.equal(seen('farmwild',1),false);tracking=true;assert.equal(seen('mon',9),true);
});
test('A moving view classifies each tile once, preserving ice, lava and bridge water',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8'),env=fs.readFileSync(sourcePath('scene_environment'),'utf8');
  const water=env.slice(env.indexOf('  function paintEnvironmentGround('),env.indexOf('  function dormantTreeWeight('));
  const begin=src.indexOf('    const ph = now / 520'),end=src.indexOf('    if(map.layout?.diagonal)diagonalRipples',begin);
  assert.ok(begin>0&&end>begin&&water);
  const draw=new Function('map','world','WaterDepth','Hydrology','g',water+
    'const T=16,ox0=0,oy0=0,now=0,x0=0,x1=3,y0=2,y1=2,surface=null,environmentSeasons=null,hash=()=>0;'+
    src.slice(begin,end)+';return vl');
  const m={w:4,b:Array(8).fill(0).concat([0,1,2,1]),pal:[{},{},{liquid:'lava'}],regionalWaterUnder:new Set([11])};
  const calls=[],painted=[];
  const run=world=>draw(m,world,{surfaceWater(map,i){calls.push(i);return i!==8;}},
    {iceAt:(map,x,y)=>x===1.5?'stable':'open'},{fillRect(){painted.push(this.fillStyle)}});
  assert.deepEqual(run(m),[{x:2.5,y:2.5,r:34,c:2}]);
  assert.deepEqual(painted,['#a3bcc6','#bed2d7','#ffe08a','#f0a03a','#f0a03a']);
  assert.deepEqual(calls,[8,9,10,11]);
  calls.length=painted.length=0;
  m.layout={diagonal:true};m.dt={9:2};
  run({});
  assert.equal(painted.length,6);assert.equal(painted.at(-1),'rgba(190,220,225,.21)');
  assert.deepEqual(calls,[8,9,10,11]);
});

test('Fallen leaves query only tree cells, including the two-cell border, in paint order',()=>{
  const src=fs.readFileSync(sourcePath('scene_landscape'),'utf8');
  const from=src.indexOf('  function landscapeGround('),end=src.indexOf('\n  }',from);
  const looked=[],painted=[],m={w:8,h:8,o:new Uint8Array(64),landscape:{trails:[],trees:{get(i){looked.push(i);return {r:i}}}}};
  const ground=new Function('map','world','gpat','landscapePiece','Landscape',src.slice(from,end+4)+';return landscapeGround')(m,m,()=>null,r=>{painted.push(r)},{visible:()=>[]});
  m.o[0]=1;m.o[9]=1;m.o[12]=2;m.o[15]=3;m.o[36]=4;m.o[45]=3;
  ground({},0,0,3,3,3,3);
  assert.deepEqual(painted,[9,12,45]);
  assert.deepEqual(looked,painted);
  m.o[9]=0;looked.length=0;
  ground({},0,0,3,3,3,3);
  assert.deepEqual(looked,[12,45]);
});

test('An offscreen stadium expires its signal without computing match dates',()=>{
  const code=fs.readFileSync(sourcePath('scene_pilgrimage'),'utf8');
  const start=code.indexOf('  function drawPilgrimageGrounds(');
  const pitch={mode:'official',bounds:{left:18,top:8,right:22,bottom:12},tiers:1};
  const world={pilgrimageGrounds:new Map([[1,pitch],[2,pitch]])};
  let calls=0;
  const frames=[];
  const run=new Function('world','map','host','PilgrimageCompetition','PilgrimageCompetitionGrounds',
    'let pilgrimageSignal={start:0},tacticalClock=200,pilgrimageSignalMs=100,pilgrimageWatch,pilgrimageAmbient,paintPilgrimageStadium;'+
    code.slice(start,code.indexOf('\n  }',start)+4)+';return (x)=>{drawPilgrimageGrounds({},0,0,x,14);return pilgrimageSignal}')(world,world,
      {calendar:()=>++calls},{meeting:n=>({phase:n,now:{season:1}})},{paint:(g,b,pt,o)=>frames.push(o.phase)});
  assert.equal(run(4),null);assert.equal(calls,0);
  run(20);run(21);assert.deepEqual(frames,[1,1,2,2]);
});

test('a stationary shore view refreshes shoals, meal hints and the cast arc when the ice changes',()=>{
  const scene=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const surface=fs.readFileSync(sourcePath('scene_seasonal_surface'),'utf8');
  const world={w:16,h:16,t:new Uint8Array(256),hydrology:{iceRevision:0}};
  world.t[8*16+12]=4;
  const P={x:8,y:8,fx:8,fy:8,dir:'f'};
  let frozen=false,profiles=0;
  const context={world,map:world,P,tallyView:null,T:16,zoom:2,FACING_D8:{},DIRV:{f:[0,1]},
    fishingShoreOffsets:[[3,0],[4,0]],BoatRoutes:{castLane:()=>!frozen,SHORE_CAST_RANGE:5},
    Path2D:class{lines=0;moveTo(){}lineTo(){this.lines++;}},
    fishingWaterProfile:(x,y)=>{
      profiles++;
      return !frozen&&x===12&&y===8?{patchReachable:true,salinity:'fresh'}:null;
    },
    host:{fishingLook:items=>items,fishingPatches:items=>items.map(t=>({...t,patchCell:[0,0],patchExpires:Infinity}))},
    SeasonalSurface:{mask:(_,household)=>household},Hydrology:{applyIce:(_,mask)=>{
      if(mask.frozen===frozen)return false;
      world.hydrology.iceRevision++;
      frozen=mask.frozen;return true;
    }}};
  const api=require('node:vm').runInNewContext([
    'let fishingDisplayCache,fishingTargetsCache,fishingIceProbe;',
    surface.slice(0,surface.indexOf('  function stageSurface')),
    scene.slice(scene.indexOf('  function distantFishingTargets'),scene.indexOf('  function chooseFishingTarget')),
    scene.slice(scene.indexOf('  let fishingMealCache'),scene.indexOf('  function fishingPatchLayers')),
    '({refreshIce,distantFishingTargets,fishingMealTargets,fishingRangeHeading,fishingRangeLayer})'
  ].join('\n'),context);
  const observe=now=>{
    const shoals=api.distantFishingTargets(now,[0,0,15,15],P);
    const hints=api.fishingMealTargets({id:'find-freshwater'},now);
    const g={save(){},restore(){},translate(){},stroke(p){this.lines=p.lines;}};
    api.fishingRangeLayer(g,0,0,now);
    return [shoals.length,hints.length,api.fishingRangeHeading()[0]>0,g.lines>0];
  };
  const open=observe(0),reads=profiles;
  assert.deepEqual(open,[1,1,true,true]);
  assert.equal(api.refreshIce({frozen:false}),false);
  assert.deepEqual(observe(10),open);
  assert.equal(profiles,reads);
  assert(api.refreshIce({frozen:true}));
  assert.deepEqual(observe(20),[0,0,false,false]);
  assert.deepEqual(observe(2000),[0,0,false,false]);
  assert(api.refreshIce({frozen:false}));
  assert.deepEqual(observe(2010),open);
});

test('regional barriers probe only marked endpoints, including the intermediate edge on a diagonal',()=>{
  const src=fs.readFileSync(sourcePath('scene_regional_grade'),'utf8');
  const clear=new Function('regionalCellGrade',src.slice(src.indexOf('  function regionalPartitionClear'),
    src.indexOf('  function regionalRetainingFace'))+';return regionalGradeClear')(()=>0);
  let probes=0;
  const m={w:10,regionalLanes:new Map(),regionalGrade:new Map(),regionalGradeCells:new Set([12,22]),
    regionalBarriers:{size:1,has:key=>{probes++;return key==='12:22';}}};
  assert(clear(m,0,0,1,0));
  assert.equal(probes,0);
  assert(!clear(m,2,1,2,2));
  assert(!clear(m,2,2,2,1));
  assert(!clear(m,1,1,2,2));
  assert(clear(m,1,1,1,2));
  delete m.regionalGradeCells;
  assert(!clear(m,2,1,2,2));
});

test('A dry bridge passage is a separate route from the deck and the channel',()=>{
  const src=fs.readFileSync(sourcePath('scene_regional_grade'),'utf8');
  const clear=new Function('regionalCellGrade','Movement',src.slice(src.indexOf('  function regionalPartitionClear'),
    src.indexOf('  function regionalRetainingFace'))+';return regionalGradeClear')(
    (m,x,y)=>m.regionalGrade.get(Math.round(x)+Math.round(y)*m.w)||0,{radius:.2});
  for(const vertical of [true,false]){
    const at=(x,y)=>vertical?x*10+y:x+y*10,ends=[at(2,1),at(2,4)];
    const opening={vertical,along:2,ends},lane={},cells=[at(2,2),at(2,3),at(3,2)];
    const m={w:10,regionalGrade:new Map(cells.map(i=>[i,3])),regionalLanes:new Map(cells.map(i=>[i,lane])),
      bridgePassages:new Map(cells.slice(0,2).map(i=>[i,opening]))};
    const step=(x,y,u,v,walker={},wet=false)=>clear(m,...(vertical?[y,x,v,u]:[x,y,u,v]),wet,walker);
    const below={underBridge:opening};
    assert(step(2,1,2,2)&&step(2,4,2,3));
    assert(step(2,2,2,1,below)&&step(2,3,2,4,below));
    assert(step(2,2,2,3,below)&&step(2,3,2,2,below));
    assert(!step(2,1,2.4,2)&&!step(2,2,2.4,2,below));
    assert(!step(2,2,3,2,below)&&step(2,2,3,2));
    assert(!step(2,2,2,1)&&!step(2,1,2,2,{},true));
    assert(!step(3,1,3,2)&&!step(3,1,2,2));
    assert(!step(2,1,2,2,null));
  }
});

test('Painted banks share projected source samples across chunk joins and keep the ordinary terrain fallback',()=>{
  const terrain=require(sourcePath('terrain_edges'));
  const w=36,m={w,h:w,t:new Uint8Array(w*w),b:new Uint8Array(w*w),waterBed:new Uint8Array(w*w)};
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    if(y<12+Math.round(Math.sin(x*.45)))continue;
    m.t[y*w+x]=4;m.waterBed[y*w+x]=9;
  }
  const bank={},coast={};
  function draw(x0,y0=8,projected=true,available=true){
    const data=[];
    let matrix;
    const pen={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
      setTransform(a,b,c,d,x,y){
        matrix=[a,b,c,d,x-386+(x0-y0)*48,y+(x0+y0)*24].map(n=>Math.round(n*1e5));
      },
      drawImage(sheet,sx,sy,sw,sh,...dest){
        assert(sx>=0&&sy>=0&&sw>0&&sh>0&&sx+sw<=627&&sy+sh<=627);
        assert([...matrix,...dest].every(Number.isFinite));
        data.push(JSON.stringify([sheet===coast,sx,sy,sw,sh,...matrix,...dest]));
      }};
    const tile={width:772,height:386,projected,getContext:()=>pen};
    terrain.paintBanks(m,tile,x0,y0,8,16,3,13,()=>.48,available?bank:null,coast);
    return data;
  }
  const a=draw(8),b=draw(16);
  assert(a.length>0&&b.length>0);
  const shared=new Set(a);
  assert(b.filter(sample=>shared.has(sample)).length>20,'a shared bend must match in both projections');
  assert.deepEqual(draw(8),a,'rebuilding an evicted diamond must repeat the same placement');
  assert.equal(draw(8,8,false).length,0);
  assert.equal(draw(8,8,true,false).length,0);
  m.bridgeWater=new Set();
  m.waterBed.forEach((code,i)=>{if(code)m.bridgeWater.add(i)});
  assert.equal(draw(8).length,0,'leave built decks alone');
  m.bridgeWater.clear();
  m.waterBed.fill(0);
  assert.equal(draw(8).length,0,'without the bed model no painted entry can be inferred');
});

test('A projected stream keeps its narrow apron without inheriting the exposed root strip',()=>{
  const terrain=require(sourcePath('terrain_edges')),w=24;
  const m={w,h:w,t:new Uint8Array(w*w),b:new Uint8Array(w*w).fill(12),waterBed:new Uint8Array(w*w)};
  for(let x=0;x<w;x++){m.t[12*w+x]=4;m.waterBed[12*w+x]=5*8+1;}
  const bank={},coast={},inland={},draws=[];
  const pen={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},setTransform(){},
    drawImage(sheet,sx,sy,sw,sh,dx,dy,dw,dh){draws.push({sheet,sy,sh,dh});}};
  const tile={width:772,height:386,projected:true,getContext:()=>pen};
  const paint=site=>terrain.paintBanks(m,tile,8,8,8,16,3,13,()=>.72,bank,coast,inland,()=>site);
  paint({kind:'stream',narrow:true,bend:'outer'});
  assert(draws.length>0);
  assert(draws.some(d=>d.sheet===inland));
  assert(draws.every(d=>d.dh<5&&(d.sheet===inland?d.sy<=60&&d.sy+d.sh<=120:d.sheet===bank&&d.sy===521/2)));
  draws.length=0;
  m.fo=new Uint8Array(w*w).fill(1);
  paint({kind:'stream',narrow:false,bend:'outer'});
  const roots=draws.filter(d=>d.sheet===bank&&d.sy===279/2);
  assert(roots.length&&roots.every(d=>d.dh<9),'small root patches sit flush on the sloped apron');
  draws.length=0;
  paint({kind:'river',bend:'outer'});
  assert(draws.some(d=>d.sheet===bank&&d.sy===279/2&&d.dh>5));
  draws.length=0;
  paint({kind:'pond'});
  assert(draws.every(d=>d.sheet!==bank||d.sy>=318));
  assert(draws.some(d=>d.sheet===inland));
});

test('Painted attacks face the projected target at all eight bearings, including return fire',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const effects=fs.readFileSync(sourcePath('effects'),'utf8');
  const {cue}=new Function(effects+';return CombatVisuals')();
  const actors=src.slice(src.indexOf('  const materialRow='),src.indexOf('  function drawCreatureBreaths'));
  const field={creatureFlights:[]};
  const start={x:30,y:15};
  const angles=[],points=[],paints=[];
  const g={save(){},restore(){},translate:(x,y)=>points.push([x,y]),rotate:a=>angles.push(a)};
  const art=(_g,row,frame)=>paints.push([row,frame]);
  const blade={id:'swords.cleave',discipline:'swords',shape:'arc'};
  assert.equal(cue('flight',start,{x:1,y:NaN},blade),null);
  for(const project of [
    (x,y,z,l,t)=>[x*16-l,y*16-t-z],
    (x,y,z,l,t)=>[16*(x-y)-l,8*(x+y)-z-t],
    (x,y,z,l,t)=>[16*(y+x)-l,8*(y-x)-z-t]
  ]){
    const [draw,enemy]=new Function('map','tallyEffectPoint','paintStrike','Effects',actors+
      ';return [drawCombatCue,drawCreatureFlights]')(field,project,art,{creatureSpell:()=>({})});
    for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
      if(!dx&&!dy)continue;
      const target={x:start.x+dx,y:start.y+dy};
      const [x,y]=project(start.x,start.y,11,2,4);
      const [u,v]=project(target.x,target.y,11,2,4);
      const angle=Math.atan2(v-y,u-x);
      for(const [i,element] of ['fire','cold','poison'].entries()){
        const def={id:element,discipline:'magery',element,travel:.6,cast:.8};
        for(const [phase,frame,p] of [['cast',0,0],['flight',2,.5],['impact',3,1]]){
          points.length=0;
          draw(g,cue(phase,start,target,def),.5,2,4,true);
          assert.equal(angles.pop(),angle);
          assert.deepEqual(points[0],[x+(u-x)*p,y+(v-y)*p]);
          assert.deepEqual(paints.pop(),[i,frame]);
        }
      }
      draw(g,cue('impact',start,target,blade),.33,2,4,true);
      assert.equal(angles.pop(),angle);
      assert.deepEqual(paints.pop(),[3,1]);
      field.creatureFlights=[{attack:{type:'shot',style:'fire'},origin:[target.x,target.y],
        at:[start.x+dx/2,start.y+dy/2],end:[start.x,start.y],age:.16}];
      enemy(g,2,4);
      assert.equal(angles.pop(),Math.atan2(y-v,x-u));
      assert.deepEqual(paints.pop(),[0,2]);
    }
  }
});

const fx=new Function(fs.readFileSync(sourcePath('effects'),'utf8')+';return CombatVisuals')();
const techniques=require(sourcePath('techniques'));
const at={x:30,y:12},aim={x:34,y:12};
function strokes(id,phase,u,{a=[24,63],b=[88,63],reduced=false,extra={}}={}){
  const draws=[],sheet={naturalWidth:1664,naturalHeight:1768},stack=[];
  const g={globalAlpha:1,save(){stack.push([this.x,this.y,this.angle,this.globalAlpha]);},
    restore(){[this.x,this.y,this.angle,this.globalAlpha]=stack.pop();},
    translate(x,y){this.x=x;this.y=y;},rotate(angle){this.angle=angle;},scale(){},
    drawImage(image,x,y,w,h,left,top,width,height){
      assert.equal(image,sheet);
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1664&&y+h<=1768,id+' source bounds');
      assert.ok([this.x,this.y,width,height,left,top,this.globalAlpha].every(Number.isFinite),id+' geometry');
      draws.push({x:this.x,y:this.y,angle:this.angle||0,width,height,src:[x,y],alpha:this.globalAlpha});
    }};
  const def=techniques.get(id),c=fx.cue(phase,at,aim,{...def,travel:.15,...extra});
  assert.ok(c,id+' '+phase);
  assert.ok(fx.draw(g,sheet,c,u,a,b,reduced,[0,1]));
  assert.equal(stack.length,0);
  assert.equal(g.globalAlpha,1);
  assert.ok(draws.length,id+' missing '+phase);
  return draws;
}

test('Every live action selects a packed painting. Heavy contacts stop turning when they land',()=>{
  const actions=[...techniques.catalog,techniques.get('backstab'),...Object.keys(techniques.weapons).map(techniques.basic)];
  assert.equal(actions.length,90);
  for(const d of actions){
    const self=d.target==='self'?{b:[24,63]}:{};
    assert.ok(fx.profile(d.id),d.id);
    strokes(d.id,'impact',.27,self);
    if(d.cast)strokes(d.id,'cast',.66,self);
  }
  assert.equal(fx.profile('basic.invalid'),null);
  for(const id of ['swords.cleave','axes.hew','fencing.drawn-point','maces.judgment']){
    const main=v=>strokes(id,'impact',v).find(x=>x.width>25);
    assert.equal(main(.16).angle,main(.52).angle,id);
  }
  assert.ok(strokes('basic.swords','impact',.3)[0].width<18);
  assert.equal(fx.cue('flight',at,aim,{...techniques.basic('archery'),travel:NaN}),null);
});

test('Arrows start at the bow and point at the target. Throws rotate in flight and lock in either view',()=>{
  for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
    if(!dx&&!dy)continue;
    const b=[24+dx*60,63+dy*39],q0=strokes('basic.archery','flight',0,{b})[0];
    const q1=strokes('basic.archery','flight',1,{b})[0];
    assert.ok(Math.hypot(q0.x-24,q0.y-49)>5);
    assert.ok(Math.abs(q0.angle-Math.atan2(q1.y-q0.y,q1.x-q0.x))<1e-6);
    assert.equal(q1.x,b[0]);
    for(const id of ['axes.axe-hurl','fencing.impale']){
      const prop=(phase,u,reduced=false)=>strokes(id,phase,u,{b,reduced}).find(r=>r.src[0]>1144&&r.src[1]>1664);
      assert.ok(prop('flight',.5).height<=12.2);
      assert.notEqual(prop('flight',.5).angle,prop('flight',1).angle);
      assert.equal(prop('flight',1).angle,prop('impact',.2).angle);
      assert.deepEqual(strokes(id,'impact',.2,{b}).at(-1),prop('impact',.2),'The prop must sit above contact debris');
      assert.equal(prop('impact',.2).angle,prop('impact',.7).angle);
      assert.equal(prop('flight',.4,true).angle,prop('flight',1,true).angle);
    }
  }
});

test('Overhead, ground, return and caster effects retain their different real anchors',()=>{
  const frame=(id,p,u)=>strokes('magery.'+id,p,u);
  assert.ok(frame('force-wave','impact',.25).every(mark=>mark.x===24));
  assert.ok(frame('force-wave','impact',.25)[0].width>70);
  assert.ok(frame('meteor','flight',.3).some(mark=>mark.y<29));
  assert.ok(frame('sunlance','cast',.45).every(mark=>mark.x===88));
  assert.ok(frame('poison-cloud','cast',.55).every(mark=>mark.x===88));
  assert.ok(frame('life-drain','flight',.1)[0].x>frame('life-drain','flight',.9)[0].x);
  assert.ok(frame('fireball','flight',.1)[0].x<frame('fireball','flight',.9)[0].x);
});

test('A real field cue never doubles its projectile or commits a second painted swing',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const code=src.slice(src.indexOf('  function beginPlayerAction('),src.indexOf('  function musicContext('));
  const state=new Function('CombatVisuals',`
    const P={fx:0,fy:0,d8:0},map={},AD={painted:{actions:12}},FACING_D8={f:0},DIRV={f:[0,1]};
    const FieldIntent={remember(){}},Effects={spell:()=>({})};
    const npcFacingTarget=()=>2,who=a=>a==='me'?P:a,emit=()=>{};
    let slashes=[],shots=[];
    ${code}
    return {P,FX,shots,cues:()=>slashes};
  `)(fx);
  const {P,FX,shots,cues}=state;
  const show=(id,phase,extra={})=>{
    const d={...techniques.get(id),travel:.16,...extra};
    FX.painted(fx.cue(phase,at,aim,d),null,d);
  };
  show('magery.fireball','cast',{cast:1.95});
  assert.equal(cues()[0].d,1.95);
  assert.equal(P.atkFacing,2);
  FX.endCast();
  assert.equal(cues().length,0);
  assert.equal(P.atk,0);
  for(const [id,kind] of [['magery.fireball','spell'],['archery.volley','archery'],['axes.axe-hurl','hit'],['swords.cleave','hit']]){
    if(id!=='swords.cleave')show(id,'flight');
    show(id,'impact');
    FX.swing('me',{fx:1,fy:0},kind,{},false,techniques.get(id));
    assert.equal(cues().length,1,id);
    assert.equal(cues()[0].phase,'impact');
    assert.equal(shots.length,0);
    cues().length=0;
  }
  FX.swing('me',{fx:1,fy:0},'archery');
  assert.equal(shots.length,1,'Keep the tutorial path without a live definition.');
});

test('Return fire uses the actual creature impact, style and flight heading',()=>{
  const draws=[],angles=[];
  const g={save(){},restore(){},translate(x,y){draws.push([x,y]);},rotate(theta){angles.push(theta);},
    globalAlpha:1,drawImage(image,sx,sy){draws.push([sx,sy]);}};
  const attack={type:'shot',style:'fire'};
  assert.equal(fx.creature(g,null,attack,'cast',0,0,.5,.2),false);
  assert.equal(fx.creature(g,{},attack,'flight',42,84,-1.77,.5),true);
  assert.deepEqual(draws[0],[42,84]);
  assert.equal(angles[0],-1.77);
  const fire=draws[1];
  draws.length=0;
  assert.ok(fx.creature(g,{},{type:'shot',style:'frost'},'flight',1,2,1.77,.5));
  assert.notDeepEqual(draws[1],fire);
  assert.ok(fx.creature(g,{},{type:'shot',style:null},'flight',0,0,2.1,.2));
  assert.equal(angles.at(-1),2.1);
});

test('The tracked tournament counts played days across a new year while the Journal keeps the date',()=>{
  const road=(absoluteDay,phase,status='closed')=>{
    const elapsedMs=Calendar.phaseStart(absoluteDay,phase);
    const board={status,region:1,venue:'Tallyport',meeting:Competition.meeting({elapsedMs})};
    return Tracking.regional({},{pilgrimage:{board},towns:{towns:[]}})[0];
  };
  for(const [day,due] of [[38,'In 3 days'],[40,'Tomorrow'],[41,'Today']]){
    const row=road(day,'dawn');
    assert.equal(row.preview,'Tournament · Tallyport · '+due);
    assert.equal(row.action,'Next tournament · Tallyport · Spring day 2, year 2');
    assert.deepEqual(row.progress,{label:'Marks',current:0,total:7});
    assert.deepEqual(row.target,{kind:'pilgrimageBoard',region:1});
  }
  assert.equal(road(39,'day','settlement').preview,'Tournament · Tallyport · In 2 days');
  const open=road(41,'day','eligible');
  assert.equal(open.preview,undefined);
  assert.equal(open.action,'Enter the tournament · Tallyport');
});

test('The seventh mark points to the Grand Tournament in the Journal and on the field',()=>{
  const board={status:'closed',region:8,venue:'Aldermoot',meeting:Competition.meeting({elapsedMs:0})};
  const row = pilgrimage => Tracking.regional({},{pilgrimage,towns:{towns:[]}})[0];
  assert.equal(row({board}).preview,'Grand Tournament · Aldermoot · Tomorrow');
  assert.equal(row({board}).action,'Next Grand Tournament · Aldermoot · Spring day 2, year 1');
  assert.equal(row({board:{...board,status:'eligible'}}).action,'Enter the Grand Tournament · Aldermoot');
  assert.equal(row({board:{...board,status:'resume'}}).action,'Continue the Grand Tournament · Aldermoot');
  const objective={region:8,place:'coliseum',tournament:true,label:'Next Grand Tournament'};
  assert.deepEqual(row({next:{objective}}).target,{kind:'pilgrimageBoard',region:8});
  assert.deepEqual(row({next:{objective:{...objective,tournament:false}}}).target,{kind:'npc',role:'odalys',region:8});
});

test('Location fades once per area and expires independently of pursuit and building changes',()=>{
  const source=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const from=source.indexOf('  function updateLocationLabel(');
  const to=source.indexOf('  function resetWorld(',from);
  assert.ok(to>from&&from>0);
  const update=new Function(`
    let lastPlace='',placeUntil=0,locked=false,place,now,chased;
    const world={},map=world,P={x:0,y:0};
    const performance={now:()=>now},locationFacts=()=>place;
    const host={activePursuit:()=>chased,regionName:()=>'Tallyport'};
    const locationLabel={hidden:true},locationName={hidden:false,style:{}},pursuitBadge={hidden:true};
    ${source.slice(from,to)}
    return (time,facts,chasing=false)=>{
      now=time;place=facts;chased=chasing;
      updateLocationLabel();
      return [locationLabel.hidden,locationName.hidden,pursuitBadge.hidden,locationName.textContent,locationName.style.opacity];
    };`)();
  const town={id:'town:1',name:'Tallyport'},home={id:'estate:23:1',estate:true,name:'My house',region:1};
  assert.deepEqual(update(0,town),[false,false,true,'Tallyport','']);
  assert.deepEqual(update(9650,home),[false,false,true,'Tallyport','0.5']);
  assert.deepEqual(update(10000,town,true),[false,true,false,'Tallyport','']);
  assert.deepEqual(update(10001,home),[true,true,true,'Tallyport','']);
  assert.deepEqual(update(10002,{id:'wild:1',name:'Wilderness'}),[false,false,true,'Wilderness','']);
});

test('Surface rows and chunks retain every projected edge at fractional camera offsets',()=>{
  const src=fs.readFileSync(sourcePath('scene_tallyport_view'),'utf8');
  const windowFor=new Function('T',src.slice(src.indexOf('  function surfaceWindow('),src.indexOf('  function sceneGroundPoint('))+';return surfaceWindow')(16);
  for(const [width,height] of [[170,314],[372,232],[1114,627]]){
    for(const delta of [-.333,0,.667,7.25]){
      const project=(x,y)=>[width/2+delta+16*(x-y),height/2-1600+8*(x+y)-delta];
      const view=windowFor({project},width,height);
      let visible=0;
      for(let y=24;y<176;y++)for(let x=24;x<176;x++){
        const [u,v]=project(x+.5,y+.5);
        const inside=x>=view.first(y)&&x<=view.last(y);
        const touches=u>=-18&&u<=width+18&&v>=-10&&v<=height+10;
        assert.equal(inside,touches);
        if(!inside)continue;
        visible++;
        assert.ok(view.intersects(x&~7,y&~7,8));
      }
      const span=(width+2*height)/32;
      assert.ok(visible>0&&visible<.6*span*span,'Reject the invisible corners');
    }
  }
});

test('only a live measured venue owns its matching street prop',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const map={blds:[{}, {measured:true,plan:{id:4}}, {plan:{id:5}}]};
  const has=new Function('map',src.slice(src.indexOf('  function measuredVenueProp('),src.indexOf('  function fieldActors('))+';return measuredVenueProp')(map);
  assert.equal(has({venueId:4}),true);
  assert.equal(has({venueId:'4'}),false);
  assert.equal(has({venueId:5}),false);
  map.blds=[{measured:true,plan:{id:5}}];
  assert.equal(has({venueId:4}),false);
  assert.equal(has({venueId:5}),true);
});

test('The local actor list keeps draw order, distant charges and separate map markers',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const select=new Function(src.slice(src.indexOf('  function fieldActors('),src.indexOf('  function minimapBounds('))+';return fieldActors')();
  const all=[0,14,55,30,80,99,103].map(x=>({x,fx:x,y:23,fy:23}));
  all[4].combat={windup:1};
  all[5].atlasDesk={};
  const query=()=>select(all,[20,20,35,35],{sx0:0,sy0:0,mw:63,mh:63});
  assert.deepEqual(query().local,[all[1],all[3],all[4],all[5]]);
  assert.deepEqual(query().markers,all.slice(0,4));
  all[4].combat.windup=0;all[6].x=all[6].fx=22;
  assert.deepEqual(query().local,[all[1],all[3],all[5],all[6]]);
});

test('Cold terrain spends its slot on the player before distant gaps and ahead of travel',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const map={w:160,h:160,chunks:new Map()};
  const prepare=new Function('map','P','DIRV','CS',src.slice(src.indexOf('  function prepareTerrain('),src.indexOf('  function trim(limit'))+';return prepareTerrain')(map,{fx:20,fy:20,path:[1],dir:0},[[1,0]],8);
  // The same three visible chunks. The next one is initially eight tiles
  // away, then two tiles from entering the viewport.
  const next=(edge=30)=>prepare({intersects:(x,y)=>y===16&&x>=8&&x<=edge},8,16,31,23,14);
  assert.deepEqual(next(),{count:3,next:{x:2,y:2,on:true}});
  for(const x of [1,2,3])map.chunks.set(2000+x,{});
  assert.equal(next(24).next,null,'Do not spend a slot on a distant row');
  assert.deepEqual(next().next,{x:4,y:2,on:false});
  map.chunks.set(2004,{});
  assert.equal(next().next,null);
});

test('The leading edge does not cycle through more hidden chunks than can fit',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const map={w:160,h:160,chunks:new Map()};
  const prepare=new Function('map','P','DIRV','CS',src.slice(src.indexOf('  function prepareTerrain('),src.indexOf('  function trim(limit'))+';return prepareTerrain')(map,{fx:20,fy:20,path:[1],dir:0},[[1,0]],8);
  const visible={intersects:(x,y)=>y>=8&&y<=24&&x>=8&&x<=30};
  // Nine visible squares, three possible neighbors, room to keep just one.
  for(let x=1;x<=3;x++)for(let y=1;y<=3;y++)map.chunks.set(1000*y+x,{});
  for(let i=0;i<12;i++){
    const {next}=prepare(visible,8,8,31,31,10);
    if(!i)assert.deepEqual(next,{x:4,y:2,on:false});
    else assert.equal(next,null,'Repeated hidden raster at steady velocity');
    if(next)map.chunks.set(1000*next.y+next.x,{});
  }
});

test('A phone releases old ground canvases without cutting into the visible set',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const map={chunks:new Map()};
  const extent=new Function('map','vw','vh','zoom',src.slice(src.indexOf('  function terrainLimit('),
    src.indexOf('  /* ---------- movement and interaction'))+';return {terrainLimit,trim}');
  const {terrainLimit,trim}=extent(map,170,314,2.3);
  // Each projected diamond has twice the raw canvas area. Keep the same
  // normal RGBA byte ceilings, even as portrait switches to landscape.
  assert.equal(terrainLimit(14)*772*386*4,28*386*386*4);
  assert.equal(extent(map,314,170,2.3).terrainLimit(10),14);
  assert.equal(terrainLimit(38),38);
  assert.equal(extent(map,372,232,3.45).terrainLimit(35)*772*386*4,70*386*386*4);
  const tiles=Array.from({length:70},(_,i)=>({width:772,height:386}));
  tiles.forEach((c,i)=>map.chunks.set(i,c));
  trim(terrainLimit(14));
  assert.equal(map.chunks.size,14);
  assert.ok(tiles.slice(0,56).every(c=>!c.width&&!c.height));
  assert.ok(tiles.slice(56).every(c=>c.width===772&&c.height===386));
});

test('Projected surface detail is drawn once, travels by whole pixels and expires with its owner',()=>{
  const terrain=require(sourcePath('projected_terrain'));
  const chunks=new Map();
  let raw={width:386,height:386,tx:0,gv:77,retryAt:1234};
  let painted=0,lost;
  const make=(width,height)=>({
    width,height,addEventListener(name,fn){assert.equal(name,'contextlost');lost=fn;},
    getContext:()=>({
      setTransform(...args){assert.deepEqual(args,[1,.5,-1,.5,386,0]);},
      drawImage(src,x,y){assert.equal(src,raw);assert.equal(src.width,386);assert.equal(this.imageSmoothingEnabled,false);assert.deepEqual([x,y],[0,0]);painted++;}
    })
  });
  const tile=terrain.project(raw,make,chunks,25);
  chunks.set(25,tile);
  assert.deepEqual([raw.width,raw.height,tile.width,tile.height],[0,0,772,386]);
  assert.deepEqual([tile.tx,tile.gv,tile.retryAt],[0,77,1234]);
  assert.ok(tile.projected);
  let depth=0;
  const calls=[];
  const pen={save(){depth++;},restore(){depth--;},setTransform(...args){assert.deepEqual(args,[1,0,0,1,0,0]);},
    drawImage(img,x,y){assert.equal(depth,1);assert.equal(img,tile);calls.push([x,y]);}};
  for(let i=-100;i<=100;i++){
    const view={project:(x,y)=>[16*(x-y)+i/3,8*(x+y)-i/3]};
    terrain.draw(pen,tile,view,0,0,3);
    terrain.draw(pen,tile,view,8,0,3);
    terrain.draw(pen,tile,view,0,8,3);
    assert.deepEqual(calls.splice(0),[[i-386,0-i],[i-2,192-i],[i-770,192-i]]);
  }
  assert.equal(depth,0);
  assert.equal(painted,1);
  raw={...raw,width:386,height:386};
  const late=lost, replacement=terrain.project(raw,make,chunks,25);
  chunks.set(25,replacement);
  late();
  assert.equal(chunks.get(25),replacement);
  lost();
  assert.equal(chunks.size,0);
  assert.equal(replacement.width,0);
});

test('Only the oldest offscreen projection is recycled and its loss follows the new key',()=>{
  const terrain=require(sourcePath('projected_terrain')),chunks=new Map(),ops=[];
  let allocations=0;
  const make=(width,height)=>{
    const canvas=Object.assign(new EventTarget(),{width,height});
    const g={setTransform(...v){ops.push(['transform',...v]);},
      clearRect(...v){ops.push(['clear',...v]);},
      drawImage(){ops.push(['copy']);},beginPath(){},isContextLost(){return !!canvas.lost;}};
    canvas.getContext=()=>g;allocations++;
    return canvas;
  };
  const create=(key,visible=()=>false,limit=2)=>{
    const {raw,pen}=terrain.source(386,make,chunks);
    assert.equal(raw.retryAt,undefined);
    const tile=terrain.project(raw,make,chunks,key,pen,{limit,visible});
    chunks.set(key,tile);
    return tile;
  };
  const first=create(1),second=create(2);
  assert.equal(allocations,3,'one shared source and two complete projections');
  first.retryAt=3000;
  ops.length=0;
  const third=create(3,k=>k===2);
  assert.equal(third,first);
  assert.deepEqual([...chunks.keys()],[2,3]);
  assert.equal(third.retryAt,undefined);
  assert.equal(allocations,3);
  assert.deepEqual(ops.slice(-4),[['transform',1,0,0,1,0,0],['clear',0,0,772,386],['transform',1,.5,-1,.5,386,0],['copy']]);
  const fourth=create(4,k=>k===2);
  assert.notEqual(fourth,second,'no visible or younger target');
  assert.equal(chunks.get(2),second);
  third.dispatchEvent(new Event('contextlost'));
  assert.deepEqual([...chunks.keys()],[2,4]);
  assert.equal(third.width,0);
  const fresh=create(2);
  assert.notEqual(fresh,second,'replacement keeps the old tile alive until success');
  second.dispatchEvent(new Event('contextlost'));
  assert.equal(chunks.get(2),fresh);
  const square=terrain.source(386,make,chunks);
  terrain.project(square.raw,make,chunks,7,square.pen,{limit:14,visible:()=>false});
  terrain.release(chunks);
  assert.equal(square.raw.width,0);
  assert.equal(fresh.width,772);
});

test('A usable raw fallback cannot be overwritten by the next terrain paint',()=>{
  const terrain=require(sourcePath('projected_terrain')),chunks=new Map();
  const make=(width,height)=>Object.assign(new EventTarget(),{width,height,getContext:()=>width===386?{}:null});
  const {raw,pen}=terrain.source(386,make,chunks);
  const tile=terrain.project(raw,make,chunks,12,pen,{limit:1,visible:()=>false});
  assert.equal(tile,raw);
  chunks.set(12,tile);
  const later=terrain.source(386,make,chunks);
  assert.notEqual(later.raw,tile);
  assert.equal(tile.width,386);
});

test('A failed ground paint may leave a nested clip and must surrender the source square',()=>{
  const terrain=require(sourcePath('projected_terrain')),chunks=new Map();
  const make=(width,height)=>Object.assign(new EventTarget(),{width,height,getContext:()=>({
    setTransform(){},drawImage(){},beginPath(){},clearRect(){},save(){},clip(){this.clipped=true;}
  })});
  const {raw,pen}=terrain.source(386,make,chunks);
  try{pen.save();pen.clip();throw Error('paint failed');}
  catch{raw.retryAt=1000;}
  const tile=terrain.project(raw,make,chunks,7,pen,{limit:14,visible:()=>false});
  assert.equal(tile.retryAt,1000);
  assert.equal(raw.width,0);
  const next=terrain.source(386,make,chunks);
  assert.notEqual(next.raw,raw);
  assert.ok(!next.pen.clipped);
});

test('A lost or unavailable projection target retains usable raw terrain',()=>{
  const terrain=require(sourcePath('projected_terrain'));
  for(const context of [null,{isContextLost:()=>true},{setTransform(){},drawImage(){throw new DOMException('lost','InvalidStateError');}}]){
    const raw=Object.assign(new EventTarget(),{width:386,height:386}),bad={width:772,height:386,getContext:()=>context};
    const chunks=new Map();
    assert.equal(terrain.project(raw,()=>bad,chunks,1),raw);
    chunks.set(1,raw);
    assert.deepEqual([raw.width,raw.height],[386,386]);
    raw.dispatchEvent(new Event('contextlost'));
    assert.deepEqual([chunks.size,raw.width,raw.height],[0,0,0]);
    assert.deepEqual([bad.width,bad.height],[0,0]);
  }
});

test('Raw surface failure cannot cache empty terrain or leak its pixels',()=>{
  const terrain=require(sourcePath('projected_terrain'));
  for(const get of [()=>null,()=>({isContextLost:()=>true}),()=>{throw new DOMException('full','QuotaExceededError')}]){
    const raw={width:386,height:386,getContext:get};
    assert.equal(terrain.source(386,()=>raw),null);
    assert.deepEqual([raw.width,raw.height],[0,0]);
  }
  const raw={width:386,height:386};
  assert.equal(terrain.project(raw,()=>assert.fail('projected lost input'),new Map(),9,{isContextLost:()=>true}),null);
  assert.equal(raw.width,0);
  assert.throws(()=>terrain.source(386,()=>{throw new Error('logic error')}),/logic error/);
});

test('Source pressure backs off, preserves visible tiles and releases only offscreen ground',()=>{
  const code=fs.readFileSync(sourcePath('scene_b'),'utf8');
  let now=0,paints=0,output=null;
  const cache=new Function('performance','paintChunk','CS',code.slice(code.indexOf('  let terrainRetryAfter='),
    code.indexOf('  // Twice the backing area'))+';return cacheChunk')({now:()=>now},()=>{paints++;return output;},8);
  const old={width:772,height:386},hidden={...old},surface={intersects:x=>x<16};
  const map={chunks:new Map([[0,old],[3,hidden]])};
  assert.equal(cache(map,1,0,surface),undefined);
  assert.deepEqual([...map.chunks.keys()],[0]);
  assert.equal(hidden.width,0);
  assert.equal(cache(map,0,0,surface),old);
  assert.equal(old.width,772);
  assert.equal(paints,1);
  now+=501;
  output={...old};
  assert.equal(cache(map,1,0,surface),output);
  assert.equal(paints,2);
  assert.equal(map.chunks.get(1),output);
});

test('Missing poses can use a matching visible fallback without retaining offscreen wardrobes',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const {pose,end}=new Function(src.slice(src.indexOf('  const lastHumanFrame='),src.indexOf('  // Depth-sort both arcs'))+
    ';return {pose:humanFallback,end:retireHumanFallbacks}')();
  const actor={},art={};
  assert.equal(pose(actor,false,art),art);
  end();
  const provisional={pendingParts:true};
  assert.equal(pose(actor,false,provisional),provisional);
  end();
  assert.equal(pose(actor,false,null),art,'A provisional turn keeps the last complete costume');
  end();
  assert.equal(pose(actor,false,null),art);
  assert.equal(pose(actor,true,null),null);
  end();end();
  assert.equal(pose(actor,false,null),null);
});

test('Window culling skips hidden costumes but preserves the same visible actor layers',()=>{
  const read=name=>fs.readFileSync(sourcePath(name),'utf8');
  const scene=read('scene_b'),view=read('scene_tallyport_view');
  const src=[read('scene_town_windows'),
    view.slice(view.indexOf('function tallyLayer('),view.indexOf('function tallyStreetLayer(')),
    scene.slice(scene.indexOf('const lastHumanFrame='),scene.indexOf('// Depth-sort both arcs')),
    scene.slice(scene.indexOf('function npcDraw('),scene.indexOf('const DOLL_PAINT'))].join('\n');
  const b={x:0,y:0,enter:true,plan:{id:'inn'}},world={w:8,venueRoofs:new Map([[0,b]])};
  const noop=()=>{},art={tag:'coat',width:256,height:256,originX:128,originY:128,anchor:[20,128]};
  const cam={x:500,y:900},shadow={tag:'shadow',width:36,height:10};
  function paint(legacyImages,{openings,props={},row=-1,scale=1,previous}){
    const actor={fx:0,fy:0,x:0,y:0,npcLook:{},name:'Keeper',venueId:b.plan.id,...props};
    let requests=0,poses=0;
    const draws=[],ctx={
      world,map:world,cam,vw:320,vh:240,zoom:2,artVer:1,fieldLab:{legacyImages},
      tallyView:{weight:1,project:(x,y,z)=>[100+16*(x-y),92+8*(x+y)-z*13]},
      AD:{painted:{width:256,height:256},twoBodyMovement:{origin:[128,128]}},
      T:16,K:3,TALLY_ADULT_SCALE:1,bars:[],selectedNpc:null,lessonFrame:null,
      FieldIntent:require(sourcePath('field_intent')),buildingContainsPlayer:()=>false,
      revealedVenue:noop,regionalElevation:()=>0,tallyElevation:()=>0,dojoDrillPose:noop,
      npcPose(){poses++;return {row,scale,lean:0}},fieldPose:(e,p)=>p,
      npcFrame(){requests++;return previous?null:art},actorBounds:()=>({top:0,bottom:1,left:0,right:1}),
      humanShadow:()=>shadow,lw:im=>im.width/3,lh:im=>im.height/3,performance:{now:()=>0},
      householdWindowActor:noop,environmentLight:{night:0},regionalPath:noop,
      tradeDisplay:(e,list)=>list.push([1.04,{...shadow,tag:'trade'},cam.x+185,cam.y+100]),
      FACING_D8:{},tallyFacing:()=>0,tallyChair:()=>({anchor:.5,rear:true,foreground:{...shadow,tag:'chair'}})
    };
    const api=require('node:vm').runInNewContext(src+
      '\n({npcDraw,townWindowFrame,townWindowDraw,townWindowCapture,tallyActorLayers,humanFallback})',ctx);
    api.townWindowFrame();
    if(previous)api.humanFallback(actor,false,previous);
    const windows=openings.map(([x,depth=3,y=110],i)=>api.townWindowDraw(b,'tally-door'+i,
      (u,v,z)=>[x+20*u,y-20*z],{a:[0,depth],e:[1,depth-1],sill:0,head:1},()=>[]));
    const list=[];
    api.npcDraw(actor,8+(actor.ax||0)*16,15+(actor.ay||0)*16,0,list,0);
    api.tallyActorLayers(actor,list,0,false,0,0);
    api.townWindowCapture(actor,list,0);
    assert.equal(poses,1);
    assert.equal(list.length,0);
    assert.equal(actor.rendered,null);
    const g={save:noop,restore:noop,beginPath:noop,clip:noop,fillRect:noop,translate:noop,
      drawImage:im=>draws.push(im.tag)};
    for(const w of windows)w.paint(g);
    return {requests,draws};
  }
  function check(options,requests,expected){
    const prior=paint(true,options),current=paint(false,options);
    assert.deepEqual(prior,{requests:1,draws:expected});
    assert.deepEqual(current,{requests,draws:prior.draws});
  }
  check({openings:[[180]],props:{tradeRole:'merchant'}},0,['trade']);
  check({openings:[[100,.75]]},0,[]);
  check({openings:[[100,1.00005]]},1,['shadow']);
  check({openings:[[180],[140]],row:0},1,['coat']);
  check({openings:[[160]],row:5,scale:1.5},1,['coat']);
  check({openings:[[160]],props:{ox:24}},1,['coat']);
  check({openings:[[185]],previous:{...art,width:440}},1,['coat']);
  check({openings:[[100,.9]],props:{ax:-.25}},1,['shadow','coat']);
  check({openings:[[100]],row:23,props:{venueSeated:true}},1,['shadow','coat','chair']);
  check({openings:[[100,3,210]],row:23,props:{venueSeated:true}},0,[]);
  check({openings:[[185]],row:10},1,[]);
  check({openings:[[185]],props:{engaged:true}},1,[]);
  check({openings:[[185]],props:{dojoDrill:{}}},1,[]);
});

test('hit reactions share only identical painted recovery cells',()=>{
  const src=fs.readFileSync(sourcePath('character_field'),'utf8');
  const key=new Function('look','pose',`
    const CharacterIdentity={resolve:()=>look},FieldMotion={plan:()=>pose.motion};
    const clothRow=()=>({layout:'turn'}),travelSuit=l=>l.suit;
    const daily=new Map([['plate/Man/recover',{seq:[0,0,1,2,3,3]}]]);
    const body=()=>'Man',family=x=>x,headings=['S','SW'];
    const clamp=(i,len)=>Math.min(len-1,Math.max(0,Math.floor(i)));
    ${src.slice(src.indexOf('  function frame(a,pose,e)'),src.indexOf('    if(motion?.previous)'))}
      return key;
    }
    return frame({},pose);
  `);
  const at=(frame,extra={},keyId='blue')=>key({key:keyId,suit:'plate'},{row:20,source:0,frame,...extra});
  assert.equal(at(0),at(3));
  assert.notEqual(at(3),at(4));
  assert.notEqual(at(0),at(0,{source:1}));
  assert.notEqual(at(0),at(0,{},'green'));
  assert.notEqual(at(0,{drill:'drillHit'}),at(3,{drill:'drillHit'}));
  assert.notEqual(at(0,{row:16}),at(3,{row:16}));
  const pending={row:16,motion:{pending:true}};
  assert.equal(at(0,pending),at(3,pending));
  assert.notEqual(at(0,pending),at(0,{row:16,motion:{sample:{},key:'spell/0'}}));
  assert.notEqual(at(0,pending),at(3,{...pending,source:1}));
  assert.notEqual(at(0,{...pending,row:5}),at(3,{...pending,row:5}));
});

test('Actor silhouette includes painted extremities and ignores the faint halo',()=>{
  const src=fs.readFileSync(sourcePath('character_field'),'utf8');
  const bounds=new Function(src.slice(src.indexOf('  function silhouette('),src.indexOf('  function frameMetadata('))+';return silhouette')();
  const pixels=new Uint8ClampedArray(8*5*4);
  for(const [x,y,alpha] of [[0,0,45],[2,1,46],[6,3,190],[3,3,255],[7,4,40]])pixels[(y*8+x)*4+3]=alpha;
  assert.deepEqual(bounds(8,5,pixels),{left:2,right:6,top:1,bottom:3});
});

test('Phone lab variants change independent world passes and leave the hero, occupancy and combat running',async()=>{
  const read=name=>fs.readFileSync(sourcePath(name),'utf8').replaceAll('\r','');
  const slice=(name,from,to)=>{
    const text=read(name),start=text.indexOf(from),end=text.indexOf(to,start);
    assert.ok(start>=0&&end>start,from);
    return text.slice(start,end);
  };
  const scene=(from,to)=>slice('scene_b',from,to);
  // Exercise production branch points against one occupied lot and one
  // chunk. No device timers, network requests, player data or app boot.
  const run=new Function('CrashLab','BuildingCache',`
    const document={createElement:()=>({})},noop=()=>{},T=16,CS=8;
    ${slice('scene_a','  const fieldLab =','  const rng =')}
    ${slice('scene_world','  const WORLD_BUILDING_CACHE','  // Original packed')}
    ${['measured_floor','scene_tallyport_architecture','scene_regional_forms','scene_regional_diagonal','scene_pilgrimage_stadium'].map(read).join('\n')}
    ${scene('  function labStats()','  function draw()')}
    ${scene('  function warmScene(','  let paintedGearLoading')}
    ${scene('  let terrainRetryAfter=','  // Twice the backing area')}
    const hero={},npc={npcLook:{},fx:0,fy:0,regionalDuty:true},lot={x:0,y:0,w:1,h:1,measured:true};
    const world={chunks:new Map(),ents:[npc],blds:[lot]},map=world,P={fx:0,fy:0},host={},events=[];
    const AD={},size=noop,packs=()=>[],curReg=1,vw=80,vh=80,heroArt=noop,requireRegionArt=noop;
    const preloadFiles=async(_,tasks)=>{for(const [,start] of tasks)await start()};
    const CharacterField={warm:async look=>{events.push(look===hero?'hero':'npc');return [true]}};
    function tick(dt){
      const locked=false,updatePilgrimageWatch=()=>events.push('tournament');
      const guideStep=noop,reidLessonStep=noop,stepDockCat=noop,combatStep=()=>events.push('combat');
      const stepStreetHours=()=>events.push('street'),stepAdventurers=()=>events.push('travel');
      const stepTownWatch=noop,stepWidowVisit=noop,stepBlackwakeSuspicion=noop,updateWildActivity=noop;
      const regionalResidentStep=()=>{events.push('resident');return false};
      ${scene('    const freezeNpcs=','    if(pilgrimageWatch)')}
      ${scene('    if(!freezeNpcs){\n      guideStep','      if(e.kind===\'farmwild\'){startleFarmAnimal')}
      }
    }
    const paintChunk=()=>Object.assign(mk(4,4),{tx:true}),roomFade=()=>events.push('room');
    function frame(){
      const x0=0,y0=0,x1=1,y1=1,ox0=0,oy0=0,g={save:noop,restore:noop,drawImage:noop,fillRect:()=>events.push('lot')};
      const K=3,surface={intersects:()=>true},prepareTerrain=()=>({count:1}),trim=noop,terrainLimit=noop;
      const paintMissingWorldGround=()=>events.push('ground');
      ${scene('    let budget = map !== world','    if(map===world)RiverSurface')}
      const diagonalHouseholds=true,tallyView={},now=0,rdt=.02,scenery=map;
      const drawEstateGround=noop,householdYardLayers=noop,livingDraw=noop,drawPilgrimageGrounds=()=>events.push('stadium');
      ${scene('    const simpleBuildings=','    const fishingTargets=localFishingTargets')}
      const list=[],measuredVisible=[],woodedParcels=[],regionalVisible=[],vFloor=null;
      const tallySceneryLayers=noop,regionalDesignLayers=noop,pilgrimageTerraceRail=noop,tallyPierEdges=noop,lakeMooringLayers=noop,regionalCityWall=noop;
      let tallyLayers;
      const tallyBuildings=(_,lots)=>{
        for(const b of lots)WORLD_BUILDING_CACHE.get(b,0,()=>({floor:mk(2,2),roof:mk(2,2),furniture:[],walls:[]}));
      };
      ${scene('    if(!simpleBuildings){\n      for (const o of scenery.blds)','    const fr=(now/260')}
      const visibleActors=map.ents;
      ${scene('    if(fieldLab)fieldLab.visibleNpcs=','      if (e.sv !== entityArtVer(e)) dress(e)')}
        events.push('sprite');
      }
    }
    return async()=>{
      await warmScene(hero);tick(.03);frame();frame();
      return {stats:labStats(),events,occupant:world.ents[0]===npc&&npc.fx===0};
    };
  `);
  const cache=require(sourcePath('building_cache'));
  const baseline=await run(undefined,cache)();
  assert.equal(baseline.stats,null);
  assert.deepEqual(baseline.events,['hero','npc','tournament','combat','street','travel','resident','room','stadium','sprite','room','stadium','sprite']);
  for(const mode of ['',null,'AG','Z'])assert.deepEqual(await run({mode},cache)(),baseline);
  for(const mode of 'ABCDEFGHIJKLMNO'){
    const {stats,events,occupant}=await run({mode},cache)();
    const [b,c,d,e,f]=[...'BCDEF'].map(letter=>+(mode===letter||mode==='G'));
    assert.ok(occupant&&events.includes('hero')&&events.includes('combat')&&events.includes('room'),mode);
    assert.ok(Object.values(stats).every(Number.isFinite),mode);
    assert.deepEqual([stats.simpleBuildings,stats.hideNpcs,stats.freezeNpcs,stats.smallCache,stats.simpleTerrain],[b,c,d,e,f]);
    assert.deepEqual([stats.terrainChunks,stats.terrainBytes,stats.terrainBuilds,stats.terrainFallbacks],[1-f,64*(1-f),1-f,2*f]);
    assert.deepEqual([stats.buildingBuilds,stats.buildingBytes,stats.buildingFootprints,stats.buildingBudget],[1-b,32*(1-b),2*b,(e?22:88)*1024**2]);
    assert.deepEqual([stats.canvasAllocs,stats.canvasAllocBytes],[2*(1-b)+1-f,32*(1-b)+64*(1-f)]);
    assert.deepEqual([stats.npcTicks,stats.npcWarms,stats.visibleNpcs,stats.suppressedNpcs],[1-d,1-c,1,c]);
    assert.equal(events.includes('stadium'),!b);
    assert.equal(events.includes('ground'),!!f);
    for(const event of ['npc','sprite'])assert.equal(events.includes(event),!c);
    for(const event of ['tournament','street','travel','resident'])assert.equal(events.includes(event),!d);
    if(!(b||c||d||e||f))assert.deepEqual(events,baseline.events);
  }
});

test('Stationary fixtures skip distance checks without skipping death, return or chase updates',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const begin=src.indexOf('    for (const e of map.ents)',src.indexOf('    stepAdventurers(dt);'));
  const end=src.indexOf('      const safeGround=',begin);
  assert.ok(begin>0&&end>begin);
  const tick=new Function('map','host',
    'const P={fx:0,fy:0},dt=.25,locked=false,combatEntity=e=>!!e.combat,endChase=e=>{e.returning=true;};'+
    src.slice(begin,end)+'}');
  const fixture={kind:'board',get fx(){throw Error('unused position');}};
  const corpse={kind:'mon',dead:true,decay:.1};
  const npc={fx:80,fy:0,t:1,kind:'guard',chase:.2};
  const busy={...npc,busy:true};
  const active={...npc,combat:{phase:'chase'}};
  let checks=0;
  tick({ents:[fixture,corpse,npc,busy,active]},{chasing:()=>true,combatEnabled:()=>++checks});
  assert.equal(corpse.dying,.4);
  assert.equal(npc.t,.75);
  assert.equal(busy.chase,0);
  assert.equal(busy.t,1);
  assert.equal(active.chase,.2);
  assert.equal(checks,1);
});

test('World terrain chooses the same ground and biome without sampling unused layers',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const land=Uint8Array.from([0,2,1,1,1,1,1,1,1,1]);
  const m={reg:[1,1,7,1,1,1,1,1,2,1],b:[],t:[]};
  const town=Array.from({length:9},()=>[100,100]);
  const bio=town.map((_,r)=>({liquid:r===2?'lava':'water'}));
  const generate=new Function('TOWN','BIO','WW',src.slice(src.indexOf('  function generateTerrainRow('),
    src.indexOf('  function* generateWorld('))+';return generateTerrainRow')(town,bio,land.length);
  const used=[];
  const noise=Array.from({length:10},(_,i)=>(x,y)=>{
    const tile=Math.round(x*({0:6,1:6,4:38,5:12,6:50,8:27})[i]);
    used.push([i,tile]);
    if(i===4||i===5)return tile===2?.71:tile===3?.65:.5;
    if(i===8)return tile===4?.85:tile===5?.74:.4;
    if(i===6)return tile===6?.7:.4;
    if(i===1)return .71;
    return tile===9?.6:.5;
  });
  generate(m,0,land,noise,[],[],Array(9).fill(.8),Array(9).fill(.72));
  assert.deepEqual(m.t,[4,5,9,0,4,5,0,0,5,1]);
  assert.deepEqual(Array.from({length:10},(_,i)=>m.b[i]||0),[0,1,10,11,1,1,9,1,2,1]);
  assert.deepEqual(used.filter(([i])=>i===1),[[1,8]]);
  assert.deepEqual(used.filter(([i])=>i===6),[[6,6],[6,7],[6,9]]);
});

// Drive the shipped scheduler with a single synthetic display and faulting callbacks.
function frameHarness(initialFade=1,images){
  const source=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const extract=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
  const events=[],steps=[],requests=[],faults={};
  const stage=Array.from({length:4},()=>new EventTarget());
  const run=new Function('events','steps','requests','faults','stage','FieldProjection','fade','IMG',`
    let now=0,raf=0,serial=0,running=false,last=0,farmRefreshAt=Infinity,depth;
    const performance={now:()=>now},requestAnimationFrame=cb=>{requests.push(cb);return ++serial;};
    const inputAvailable=()=>false,map={},world={},P={},document=stage[2],window=stage[3];
    let timer;
    window.setInterval=(fn,ms)=>{
      if(timer||!(ms>=1000))throw Error('Expected one low-frequency field timer');
      timer={fn,ms,next:now+ms};
    };
    let [cv,ov]=stage;
    const cancelAnimationFrame=()=>{requests.length=0};
    let cx={reset:()=>events.push('reset-world'),isContextLost:()=>!!faults.lost,
      getImageData:()=>({data:[0,0,0,faults.blank?0:255]})},ox={reset:()=>events.push('reset-overlay')};
    const wrap={clientWidth:390,clientHeight:720},K=3,miniCanvas=null,lessonFrame=null,lightCv={};
    let vw=0,vh=0,zoom=0,dpr=0,locationLeft=0;
    cv.style={};window.devicePixelRatio=3;
    for(const c of [cv,ov])c.replaceWith=next=>{stage[stage.indexOf(c)]=next;};
    function mk(){
      const canvas=new EventTarget();
      canvas.style={};
      canvas.getContext=()=>({reset(){},getImageData:()=>({data:[0,0,0,255]})});
      return canvas;
    }
    const host={recovery:kind=>events.push(kind)};
    function clearSceneControls(){events.push('clear')}
    function syncSceneControls(){}
    function draw(){events.push('draw');if(faults.draw)throw new Error('draw failure');completedDraws++}
    function step(dt){
      steps.push(dt);
      if(faults.reenter){pause();resume();}
      if(faults.step)throw new Error('step failure');
    }
    ${extract('  let frameCapture =','  const cameraZoom=')}
    ${extract('  const cameraZoom=', '  /* ---------- public ----------')}
    ${extract('  function resume() {','  function act()')}
    watchSceneContexts();
    return {resume,pause,size,wrap,map,crashState,arrival:()=>paintArrival(),
      drop(clear=false){if(clear)raf=0;return requests.shift();},
      tick(ms){requests.shift()(now+=ms)},
      wait(ms){
        const end=now+ms;
        while(timer&&timer.next<=end){
          now=Math.max(now,timer.next);
          timer.next=now+timer.ms;
          timer.fn();
        }
        now=end;
      }};
  `)(events,steps,requests,faults,stage,require(sourcePath('field_projection')),initialFade,images);
  run.resume();
  return {...run,events,steps,requests,faults,stage};
}

test('Arrival paints under the cover without advancing and passes failures back to the entry retry',()=>{
  const f=frameHarness();
  f.pause();
  f.map.pending=true;
  assert.throws(f.arrival,/ready/);
  assert.deepEqual(f.events,['clear']);
  f.map.pending=false;
  f.faults.draw=true;
  assert.throws(f.arrival,/draw failure/);
  f.faults.draw=false;
  f.arrival();
  assert.deepEqual(f.events.slice(-3),['reset-world','reset-overlay','draw']);
  f.stage[1].dispatchEvent(new Event('contextlost'));
  assert.throws(f.arrival,/display/);
  assert.equal(f.steps.length,0);
});

test('Scene diagnostics count only loaded image pixels and outstanding requests at sample time',()=>{
  let reads=0;
  const im={get naturalWidth(){reads++;return 200;},naturalHeight:100,width:10,height:10};
  const images={a:{ok:true,im},b:{ok:false,im},c:{ok:false,failed:true,im}};
  const f=frameHarness(0,images);
  f.tick(16);f.tick(16);
  assert.equal(reads,0);
  const sample=f.crashState();
  assert.equal(sample.sceneBytes,80000);
  assert.equal(sample.scenePending,1);
  assert.equal(reads,1);
  images.b.ok=true;
  assert.equal(f.crashState().sceneBytes,160000);
  delete images.a;
  const next=f.crashState();
  assert.equal(next.sceneBytes,80000);
  assert.equal(next.scenePending,0);
  assert.equal(reads,4);
});

test('A missing field callback during entry fade repaints once, then continues on a fresh clock',()=>{
  for(const clear of [false,true]){
    const f=frameHarness(),late=f.drop(clear);
    assert.equal(late.name,'loop','Keep the field benchmark observing scene work');
    assert.equal(f.crashState().queued,!clear);
    f.wait(1999);
    assert.equal(f.requests.length,0);
    f.wait(1001);
    assert.equal(f.requests.length,1);
    assert.equal(f.crashState().stalls,1);
    assert.equal(f.crashState().fadePct,100);
    const before=f.crashState();
    late(12);
    assert.deepEqual(f.crashState(),before,'Late callback cannot clear or advance the replacement');
    f.tick(16);
    assert.equal(f.steps.length,0);
    assert.deepEqual(f.events,['stall','clear','reset-world','reset-overlay','draw','wake']);
    assert.equal(f.crashState().wakes,1);
    assert.equal(f.requests.length,1);
    f.tick(17);
    assert.deepEqual(f.steps,[.017]);
    assert.equal(f.requests.length,1);
  }
});

test('A second stall before a full scene frame offers Resume without another animation callback',()=>{
  for(const repaint of [false,true]){
    const f=frameHarness();
    f.drop();f.wait(3000);
    if(repaint)f.tick(16);
    const late=f.drop();
    f.wait(4000);
    assert.equal(f.events.at(-1),'paused');
    assert.equal(f.crashState().running,false);
    assert.equal(f.crashState().queued,false);
    assert.equal(f.steps.length,0);
    f.resume();f.wait(5000);
    assert.equal(f.requests.length,0);
    f.arrival();f.resume();
    late(31);
    assert.equal(f.steps.length,0);
    f.tick(16);
    assert.deepEqual(f.steps,[.016]);
    assert.equal(f.requests.length,1);
  }
});

test('Only a visible active field can stall, independent of input and layout changes',()=>{
  const f=frameHarness(),doc=f.stage[2];
  f.pause();f.tick(16);f.wait(4000);
  assert.equal(f.requests.length,0);
  f.resume();
  const late=f.drop();
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  f.wait(4000);
  assert.equal(f.requests.length,0);
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
  late(20);
  assert.equal(f.crashState().callbacks,1);
  f.tick(16);
  f.map.pending=true;f.wait(4000);
  f.map.pending=false;
  f.wrap.clientWidth=0;f.size();f.wait(4000);
  f.wrap.clientWidth=844;f.size();f.wait(1100);
  assert.equal(f.requests.length,1);
  f.tick(16);
  assert.equal(f.crashState().stalls,0);
  assert.equal(f.steps.length,1);
  f.drop();f.wait(4000);
  assert.equal(f.crashState().stalls,1);
  f.tick(16);f.tick(16);
  assert.equal(f.steps.length,2);
  assert.equal(f.crashState().wakes,1);
});

test('A slow delivered frame on a settled field gets a fresh observation window',()=>{
  const f=frameHarness(0);
  f.tick(3600); // A blocking task delayed both the callback and the observer.
  f.wait(1900);
  assert.equal(f.crashState().stalls,0);
  assert.equal(f.crashState().fadePct,0);
  f.drop();f.wait(1100);
  assert.equal(f.crashState().stalls,1);
  f.pause();
  f.wrap.clientWidth=844;f.wrap.clientHeight=353;f.size();
  f.tick(16);f.wait(6000);
  assert.equal(f.crashState().running,false);
  assert.equal(f.crashState().wakes,1);
  assert.equal(f.requests.length,0);
  assert.deepEqual(f.steps,[.05]);
  assert.equal(f.events.includes('paused'),false,'A menu pause must not open the recovery cover');
});

test('A failed stall repaint pauses immediately and a successful full frame permits a later rescue',()=>{
  const f=frameHarness();
  f.drop();f.wait(3000);f.tick(16);f.tick(17);
  f.drop();f.wait(4000);f.faults.blank=true;f.tick(16);
  assert.equal(f.events.at(-1),'paused');
  assert.equal(f.crashState().stalls,2);
  assert.equal(f.crashState().wakes,1);
  assert.equal(f.requests.length,0);
  assert.deepEqual(f.steps,[.017]);
});

test('Combat can open and resize the live SQL workspace even when its next draw fails',()=>{
  const f=frameHarness();
  f.faults.draw=true;
  f.resume();
  f.pause();
  f.wrap.clientHeight=412;
  f.size();
  f.resume();
  assert.equal(f.requests.length,1);
  assert.ok(!f.events.includes('draw'));
  f.tick(16);
  assert.ok(f.events.includes('frame'));
  f.faults.draw=false;
  f.tick(16);
  assert.equal(f.events.at(-1),'draw');
  assert.equal(f.steps.length,1);
});

test('Return to a paused scene repairs both screens without advancing tactics or needing a gesture',()=>{
  const f=frameHarness();
  f.pause();f.tick(16);
  const [cv,ov,doc,win]=f.stage;
  const width=cv.width;
  assert.ok(width>0);
  cv.width=0;
  win.dispatchEvent(new Event('pageshow'));
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(f.requests.length,1);
  f.tick(16);
  assert.equal(cv.width,width);
  assert.equal(f.events.at(-1),'draw');
  assert.equal(f.requests.length,0);
  ov.dispatchEvent(new Event('contextlost'));
  ov.dispatchEvent(new Event('contextrestored'));
  f.tick(16);
  assert.equal(f.steps.length,0);
  assert.equal(f.events.at(-1),'draw');
  assert.equal(f.requests.length,0);
});

test('Page return replaces an orphaned callback and detects loss without an event',()=>{
  const f=frameHarness();
  f.requests.length=0;
  f.stage[3].dispatchEvent(new Event('pageshow'));
  f.tick(16);
  assert.equal(f.steps.length,0);
  assert.equal(f.requests.length,1);
  f.faults.lost=true;
  f.tick(16);f.tick(1600);
  assert.equal(f.events.at(-1),'paused');
  assert.equal(f.steps.length,0);
});

test('A transparent or zero-size world cannot dismiss the loading cover',()=>{
  const f=frameHarness();
  f.faults.blank=true;
  assert.throws(f.arrival,/display/);
  f.faults.blank=false;
  f.wrap.clientWidth=0;
  assert.throws(f.arrival,/display/);
  f.wrap.clientWidth=390;
  f.arrival();
  assert.ok(f.events.includes('replaced'));
  assert.equal(f.events.at(-1),'draw');
  assert.equal(f.steps.length,0);
});

test('A failed field frame recovers by redrawing without replaying simulation or adding a second loop',()=>{
  for(const fault of ['draw','step']){
    const f=frameHarness();
    f.faults[fault]=true;
    f.tick(16);
    assert.deepEqual(f.steps,[.016]);
    assert.ok(f.events.includes('frame'));
    assert.equal(f.requests.length,1);
    f.faults[fault]=false;
    f.tick(200);
    assert.deepEqual(f.steps,[.016]);
    assert.deepEqual(f.events.slice(-3),['reset-world','reset-overlay','draw']);
    f.faults.reenter=true;
    f.tick(20);
    assert.deepEqual(f.steps,[.016,.02]);
    assert.equal(f.requests.length,1);
  }
});

test('Persistent faults stop the field until Resume and a paused screen stays paused',()=>{
  for(const fault of ['draw','step']){
    const f=frameHarness();
    f.faults[fault]=true;
    f.tick(16);f.tick(16);
    if(fault==='step')f.tick(16);
    assert.equal(f.requests.length,0);
    assert.deepEqual(f.events.slice(-2),['clear','paused']);
    f.faults[fault]=false;
    const count=f.steps.length;
    f.resume();
    assert.equal(f.requests.length,0,'Only verified Resume may restart a persistent fault');
    f.arrival();f.resume();
    assert.equal(f.steps.length,count);
    f.tick(16);
    assert.equal(f.steps.length,count+1);
    f.pause();f.tick(16);
    assert.equal(f.requests.length,0);
  }
});

test('Resume replaces a permanently lost overlay once and ignores late loss from the old surface',()=>{
  const f=frameHarness(),[world,overlay]=f.stage;
  overlay.dispatchEvent(new Event('contextlost'));
  f.tick(1600);
  assert.equal(f.events.at(-1),'paused');
  f.arrival();
  assert.equal(f.stage[0],world);
  assert.notEqual(f.stage[1],overlay);
  assert.equal(overlay.width,0);
  overlay.dispatchEvent(new Event('contextlost'));
  f.resume();f.tick(16);
  assert.equal(f.events.filter(k=>k==='replaced').length,1);
  assert.equal(f.steps.length,1);
});

test('Both field canvases must recover before movement resumes, with a bounded wait for restoration',()=>{
  const f=frameHarness();
  const send=(n,type)=>f.stage[n].dispatchEvent(new Event(type));
  send(0,'contextlost');send(1,'contextlost');
  f.tick(16);
  send(0,'contextrestored');f.tick(250);
  assert.equal(f.steps.length,0);
  send(1,'contextrestored');f.tick(16);
  assert.equal(f.events.at(-1),'draw');
  assert.equal(f.steps.length,0);
  f.tick(16);
  assert.deepEqual(f.steps,[.016]);
  send(0,'contextlost');f.tick(16);f.tick(1600);
  assert.equal(f.events.at(-1),'paused');
  send(0,'contextrestored');
  assert.equal(f.requests.length,0);
  f.arrival();f.resume();f.tick(16);
  assert.deepEqual(f.steps,[.016,.016]);
});

test('Northern leaf litter crosses a trail margin gradually and agrees across cached diamonds',()=>{
  const {featherFloor}=require(sourcePath('northern_biomes'));
  const side=48,firstLand=384;
  function sample(origin,edge){
    const field=new Uint8ClampedArray(side*side),raw=new Int16Array(side*side).fill(firstLand);
    for(let i=0;i<field.length;i++){
      const x=i%side+origin;
      if(x<edge)field[i]=192;
      if(x===10)raw[i]=0;
    }
    featherFloor(field,side,new Float32Array(field.length),raw,firstLand);
    return x=>field[20*side+x-origin];
  }
  const left=sample(0,39),right=sample(32,39);
  assert.equal(left(10),0,'no forest floor over open water');
  assert.equal(left(19),192,'dense litter survives the blend');
  for(let x=36;x<=43;x++){
    assert.equal(left(x),right(x));
    assert.ok(left(x)<left(x-1),'no hard step or plateau at the trail');
  }
  assert.equal(right(43),0);
});

test('Natural surfaces use the reviewed footprint without rescaling the water or an unloaded swatch',()=>{
  const scene=fs.readFileSync(sourcePath('scene_a'),'utf8');
  const vm=require('node:vm');
  const pattern=vm.runInNewContext(scene.slice(scene.indexOf('const surfaceTextureScale='),scene.indexOf('function gpat('))+';groundPattern',{
    DOMMatrix:class {scale(x,y){return [x,y];}}
  });
  const ctx={createPattern(source,kind){assert.equal(kind,'repeat');return {setTransform(value){this.scale=value;}};}};
  for(const [name,n] of Object.entries({beach:.36,shingle:.48,lush:.66,marsh:.68,meadow:.7,trail:.77,marble:.52,forest:.28})){
    assert.deepEqual(pattern(ctx,{width:512},name).scale,[n,n],name);
  }
  assert.equal(pattern(ctx,{width:512},'deep').scale,undefined);
  assert.equal(pattern(ctx,{width:8},'beach').scale,undefined);
  assert.equal(pattern({createPattern:()=>null},{width:512},'beach'),null);
});

test('The second dungeon takes a solid square and leaves alternate art and fallbacks intact',()=>{
  const source=fs.readFileSync(sourcePath('scene_dungeon_diagonal'),'utf8');
  const crop=require('node:vm').runInNewContext(source+';diagonalFloorCrop');
  const original={width:289,height:320};
  assert.deepEqual([...crop({r:2},original)],[0,22,289,289]);
  assert.deepEqual([...crop({r:1},original)],[0,0,289,320]);
  assert.deepEqual([...crop({r:2},{width:289,height:289})],[0,0,289,289]);
  assert.deepEqual([...crop({r:2},null)],[0,0,1,1]);
});

test('Stone arches keep their source pixels across all regions and when the frost sheet is unavailable',()=>{
  const scene=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const start=scene.indexOf('function paintRockArch(');
  assert.ok(start>=0,'missing native arch painter');
  const cut=[359,604,129,150],original={width:129,height:150},frost={width:820,height:806};
  let sheet=frost;
  const draw=require('node:vm').runInNewContext(scene.slice(start,scene.indexOf('function paintRock(',start))+';paintRockArch',{
    AD:{scen:{arch:cut}},ridgeSheet:()=>sheet
  });
  const calls=[],g={drawImage(...args){calls.push(args);}},dest=[8,15,110,82];
  for(let r=1;r<=8;r++){
    draw(g,{kind:'sc_arch',r},original,...dest);
    assert.deepEqual(calls.pop(),r===7?[frost,...cut,...dest]:[original,...dest]);
  }
  for(sheet of [null,{width:300,height:500}]){
    draw(g,{kind:'sc_arch',r:7},original,...dest);
    assert.deepEqual(calls.pop(),[original,...dest]);
  }
  assert.doesNotMatch(scene,/frostRockArch|highwatchArchSource/);
});

test('a swimmer tapping the water surface keeps the selected cell over a sloping bed',()=>{
  const src=fs.readFileSync(sourcePath('scene_tallyport_view'),'utf8');
  const FieldProjection=require(sourcePath('field_projection'));
  for(const [width,height,zoom,dpr] of [[390,720,2.3,2],[1280,800,1.5,1]]){
    const world={w:3000,h:3000,steppedBridgeWater:new Set([2098*3000+998])};
    const P={swim:true,x:998,y:2097,fx:997.98,fy:2097.1};
    const vw=width/zoom,vh=height/zoom;
    const taps=require('node:vm').runInNewContext(src+`
      ((dy)=>{
        setTallyCamera(P.fx,P.fy,vw/2,vh/2);
        const [x,y]=tallyView.project(998.5,2100.5,0);
        return tallyGroundTap(x*zoom,y*zoom+dy).map(Math.floor);
      })`,{T:16,TallyportPlan:{tileMetres:1.5},FieldProjection,layerPixel:FieldProjection.pixel,
        zoom,dpr,vw,vh,world,map:world,P,
        host:{},lessonFrame:null,currentDojo:()=>null,townWindowFrame(){},regionalRoofFrame(){},
        householdGroundElevation:()=>0,onWaterLevel:()=>true,regionalElevation:()=>-.593});
    for(const y of [2097,2098,2100]){
      P.y=y;P.fy=y+.1;
      for(const dy of [-1,0,1])assert.deepEqual([...taps(dy)],[998,2100]);
    }
  }
});

test('town signs use whole, distinct paintings and advertise services without a staff directory',()=>{
  const signs=require(sourcePath('service_places'));
  const cells=Object.keys(signs.types).map(type=>signs.cell(type));
  assert.ok(cells.every(cell=>cell&&cell.every(i=>Number.isInteger(i)&&i>=0&&i<6)));
  assert.equal(new Set(cells.map(String)).size,cells.length);
  assert.equal(signs.metres,.96);
  const boards=new Set();
  for(let r=1;r<=8;r++){
    const bank=signs.inspect({type:'bank',r,name:'Bank · Harbour Counting House',roles:['Banker']});
    assert.deepEqual(bank.services,['Deposit and withdraw gold','Store belongings']);
    assert.equal(bank.name,'Harbor Counting House');
    assert.ok(fs.existsSync(require('node:path').join(process.env.BW_GAME_ASSETS||__dirname+'/../../art','venues',bank.board+'.webp')));
    boards.add(bank.board);
  }
  assert.equal(boards.size,8);
  const shared=signs.inspect({type:'cartographer',types:['cartographer','books'],r:4,name:'Four Fords Map Room'});
  assert.deepEqual(shared.services,['Consult charts and buy maps','Buy tomes and field pages','Trade technique pages']);
  assert.equal(shared.board,null);
});
