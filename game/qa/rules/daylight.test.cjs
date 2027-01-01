'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {sourcePath}=require('../source.cjs');
const env=require(sourcePath('seasonal_environment')), calendar=require(sourcePath('world_calendar'));
const game=fs.readFileSync(sourcePath('game'),'utf8');
const FieldProjection=require(sourcePath('field_projection'));
const layerPixel=FieldProjection.pixel;

test('Camera origin covers free caves, map edges, small rooms, insets and negative coordinates',()=>{
  const {pixel,origin}=FieldProjection;
  assert.equal(FieldProjection.density,3);
  for(const i of [-100000,-103,-1,0,1,53,100000]){
    for(const noise of [-1e-10,0,1e-10]){
      assert.equal(Math.abs(pixel((i+.5)/3+noise)-(i+1)/3),0);
    }
  }
  assert.equal(origin(-21.2,88,64,160,0),-56);
  assert.equal(origin(-21.2,88,64,160,0,0,true),-109-1/3);
  assert.equal(origin(0,100,500,200,8,-64),-72);
  assert.equal(origin(490,100,500,200,8),292);
  assert.equal(origin(250.51,100,500,200,8),150+2/3);
});

test('A high-density walk lands on the nearest device pixel without exposing a stage edge',()=>{
  const cv={style:{}};
  for(const [zoom,dpr] of [[2.3,3],[2.3,2],[3.45,2],[3.45,3],[4.25,2.625]]){
    for(const width of [320,375,390,414,720,1100,1560]){
      const span=FieldProjection.span(width,zoom,dpr);
      cv.width=span*3;
      cv.height=span*3;
      for(let i=-120;i<=120;++i){
        const x=38251+i/53,y=-1028-i/37;
        const camera=FieldProjection.screen(x,y,zoom,dpr);
        FieldProjection.present(cv,camera,zoom);
        for(const [desired,grid,shift] of [[x,camera.x,camera.dx],[y,camera.y,camera.dy]]){
          assert.ok(Math.abs(Math.round(grid*3)-grid*3)<1e-7);
          assert.ok(Math.abs((grid*zoom+shift)*dpr-Math.round(desired*(zoom*dpr)))<1e-7);
          assert.ok(shift<=0&&shift>-zoom/3-1e-7);
          assert.ok(span*zoom+shift>=width-1e-7);
        }
      }
    }
  }
  const label={style:{}};
  FieldProjection.place(label,135,32,'center',{dx:-.5,dy:-.25});
  assert.match(label.style.transform,/translate\(134.5px,31.75px\)/);
  assert.match(cv.style.transform,/translate3d/);
  FieldProjection.present(cv,null,2.3);
  assert.equal(cv.style.transform,'');
  assert.equal(cv.style.width,cv.width/3*2.3+'px');
  assert.equal(FieldProjection.screen(10,1,3.45,1),null);
  assert.equal(FieldProjection.span(345,3.45,1),100);
});

test('Ordinary rocks keep their exact raster offset from grass in four travel directions',()=>{
  const world={w:3000,h:3000}, P={},cam={};
  const ctx={FieldProjection,layerPixel,viewportInsets:{top:0,left:0},zoom:2.3,dpr:3,venueLift:()=>0,
    world,map:world,P,cam,T:16,K:3,TallyportPlan:{tileMetres:1.5},vw:170,vh:287,host:{},
    lessonFrame:null,currentDojo:()=>null,townWindowFrame(){},regionalRoofFrame(){},onWaterLevel:()=>false,
    regionalElevation:()=>0,householdGroundElevation:()=>0,lw:im=>im.width/3};
  const draw=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const placement=draw.match(/const X = ([^;]+?), w = lw\(im\) \* \(sc \|\| 1\), h = layer\.drawnHeight/);
  assert.ok(placement,'Use the actual layer blit placement');
  const sample=require('node:vm').runInNewContext(fs.readFileSync(sourcePath('scene_tallyport_view'),'utf8')+`
    (x,y,width)=>{
      setFieldCamera(P.fx,P.fy,85,143.5,170,287);
      const ox0=cam.x,oy0=cam.y;
      const rock=[y*T+15,{width},x*T+8-width/K/2,y*T+15-(42/K-1)];
      tallySceneryLayers([rock]);
      const [,,px,py]=rock,layer=rock;
      const X = ${placement[1]};
      const [gx,gy]=tallyView.project(x+.5,y+.5);
      return [Math.round(X*K)-Math.round(gx*K),Math.round(Y*K)-Math.round(gy*K)];
    }`,ctx);
  for(const [x,y] of [[1026,2043],[1420,1176]])for(const width of [52,53])
    for(const [a,b] of [[1,1],[-1,-1],[1,-1],[-1,1]]){
      const offsets=new Set();
      for(let i=0;i<240;i++){
        P.fx=x+a*i*.05;P.fy=y+b*i*.05;
        offsets.add(sample(x+5,y+5,width).join(','));
      }
      assert.equal(offsets.size,1,'Rock shifted against terrain '+[...offsets].join(' / '));
    }
});

test('Names retain fractional head positions and still yield to overlapping fixture controls',()=>{
  const code=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const style={},label={style,classList:{toggle(){}}},person={},plate={label,width:40,height:24};
  const tallyView={screen:null};
  const place=require('node:vm').runInNewContext(code.slice(code.indexOf('function placeNpcLabels('),
    code.indexOf('function discoveryGlimmer('))+';placeNpcLabels',
    {FieldProjection,tallyView,ov:{width:1170},dpr:3,GUIDE:null,clamp:(n,min,max)=>Math.max(min,Math.min(max,n)),
      npcLabels:new Map([[person,plate]]),labelTargets:[],placeMurdererTaunt(){}});
  for(let i=0;i<30;i++){
    plate.x=174+i*2.3/3;plate.y=288-i*2.3/3;
    place([person],null,null);
    const at=style.transform?.match(/translate\(([\d.]+)px,\s*([\d.]+)px\)/);
    assert.equal(at?Number(at[1]):parseFloat(style.left),plate.x);
    assert.equal(at?Number(at[2]):parseFloat(style.top),plate.y);
    assert.equal(style.pointerEvents,'');
  }
  const previousY=plate.y;
  tallyView.screen={dx:-.5,dy:-.25};
  plate.x=127;plate.y=201;place([person],null,null);
  assert.match(style.transform,/translate\(126.5px,200.75px\)/);
  tallyView.screen=null;
  plate.y=previousY;
  plate.x=0;place([person],{left:0,right:28,top:230,bottom:300},null);
  assert.equal(style.pointerEvents,'none');
  assert.match(style.transform,/translate\(23px,/);
  plate.x=158;plate.y=352;
  place([person],null,null,[{left:172,right:190,top:305,bottom:341}]);
  assert.match(style.transform,/translate\(158px,302px\)/);
  assert.equal(style.pointerEvents,'');
});

test('Combat controls follow fractional plate centers through lane changes and edge clamps',()=>{
  const code=fs.readFileSync(sourcePath('scene_combat'),'utf8');
  const actor={id:'gull'},other={id:'wolf'},targets=[];
  function control(){
    return {style:{},dataset:{},classList:{toggle(){}},getAttribute(){},setAttribute(){},
      children:[{dataset:{}},{dataset:{}},{}]};
  }
  const tallyView={screen:null};
  const plates=new Map([[actor,control()],[other,control()]]);
  const render=require('node:vm').runInNewContext(code.slice(code.indexOf('function renderCombatPlates('),
    code.indexOf('function combatState('))+';renderCombatPlates',{
    FieldProjection,tallyView,LiveCombat:require(sourcePath('live_combat')),cam:{x:0,y:0},K:3,
    combatPlateLayer:{},ov:{width:1170},dpr:3,host:{},combatPlates:plates,
    clamp:(n,min,max)=>Math.max(min,Math.min(max,n)),labelTargets:targets,
    combatLabelTraits:()=>({}),combatLabels(){}
  });
  for(const screen of [null,{dx:-.5,dy:-.25}])
  for(const [x,y] of [[159.7,273.1],[159.7,272.77],[22.23,251.68]]){
    tallyView.screen=screen;
    targets.length=0;
    render([actor,other].map(e=>({e,x,y,width:86,selected:e===actor,text:e.id})),null,[]);
    assert.equal(targets.length,2);
    for(const [i,target] of targets.entries()){
      assert.equal(target.x,Math.max(x,46));
      assert.equal(target.y,y-13-i*26);
      assert.equal(plates.get(target.e).style.transform,
        'translate('+(target.x+(screen?.dx??0))+'px,'+(y-i*26+(screen?.dy??0))+'px) translate(-50%,-100%)');
    }
  }
  // The guard's name would cover the Bank face in the first two lanes.
  targets.length=0;
  render([actor,other].map((e,i)=>({e,x:158+i*140,y:352,width:86,text:e.id})),null,[],
    [{left:172,right:190,top:305,bottom:341}]);
  assert.deepEqual(targets.map(t=>t.y),[287,339]);
});

test('Road sign letters keep one raster at fractional coordinates and bound retained captions',()=>{
  const captions=require(sourcePath('field_captions'));
  const images=[],positions=[];
  let painted=0,outline=0;
  const mk=(width,height)=>({width,height,addEventListener(name,fn){this.lost=fn;},
    getContext:()=>({strokeText(){outline++;},fillText(){painted++;}})});
  assert.throws(()=>captions.create(mk,1024,0),RangeError);
  const {draw,clear}=captions.create(mk,1024*1024,4);
  const g={font:'36px serif',lineWidth:9,fillStyle:'#fff',strokeStyle:'#000',save(){},restore(){},
    measureText:()=>({width:255,actualBoundingBoxAscent:43,actualBoundingBoxDescent:10}),
    drawImage(im,x,y){images.push(im);positions.push([x+im.width/2,y+54]);}};
  for(let i=0;i<12;i++)draw(g,'Town signpost',151.2,217.3+i*2.3);
  assert.equal(painted,1);
  assert.equal(outline,1);
  assert.equal(positions[1][0],151.2);
  assert.ok(Math.abs(positions[1][1]-219.6)<1e-8);
  for(let i=0;i<4;i++)draw(g,'Post '+i,151,217);
  draw(g,'Town signpost',151,217);
  assert.notEqual(images[0],images.at(-1));
  assert.equal(images[0].width,0);
  const replaced=images.at(-1);
  images[0].lost();
  assert.ok(replaced.width>0);
  replaced.lost();
  assert.equal(replaced.width,0);
  draw(g,'Town signpost',151,217,false);
  assert.equal(outline,6);
  draw(g,'Town signpost',151,217,true,200);
  assert.equal(outline,7);
  clear();
  assert.ok(images.every(img=>!img.width));
  let direct=0;
  const fallback={...g,strokeText(){},fillText(){direct++;}};
  captions.create(mk,250).draw(fallback,'Too wide',0,0);
  captions.create(()=>({getContext:()=>null})).draw(fallback,'No context',0,0);
  assert.equal(direct,2);
});

test('night light follows the player without terrain rounding while lamps stay on the ground grid',()=>{
  const beams=[];
  const brush={fillRect(){},clearRect(){},save(){},restore(){},drawImage(){},
    createRadialGradient(x,y,inner,u,v,radius){
      if(this===mask)beams.push({x,y,radius});
      return {addColorStop(){}};
    }};
  const mask={...brush};
  const world={pal:[{}],lights:[{x:11,y:10,r:12}]}, P={fx:10,fy:10};
  const scene={FieldProjection,zoom:3.45,dpr:1,layerPixel,T:16,K:3,TallyportPlan:{tileMetres:1.5},world,map:world,P,vw:240,vh:160,
    host:{},lessonFrame:null,currentDojo:()=>null,townWindowFrame(){},regionalRoofFrame(){},
    onWaterLevel:()=>false,regionalElevation:()=>0,householdGroundElevation:()=>0,
    SeasonalEnvironment:{settings:()=>({})},ambNow:0,curB:0,lightCv:{getContext:()=>mask}};
  const source=['scene_tallyport_view','scene_environment'].map(name=>fs.readFileSync(sourcePath(name),'utf8')).join('\n');
  const paint=require('node:vm').runInNewContext(source+`
    (g,dx,dy,night)=>{
      environmentEmitters.length=0;
      environmentLight.night=night;
      setTallyCamera(P.fx+dx,P.fy+dy,120,80);
      paintEnvironmentLight(g,[],0,0,0,[0,0,20,20]);
    }`,scene);
  paint(brush,0,0,0);
  assert.equal(beams.length,0,'No personal light at noon');
  for(const [x,y,dx,dy] of [[10,10,0,0],[10.041,10.007,0,0],[10.088,10.052,0,0],[10.19,10.06,1.3,-.4]]){
    P.fx=x;P.fy=y;
    beams.length=0;
    paint(brush,dx,dy,1);
    const [player,lamp]=beams;
    assert.equal(player.radius,58);
    assert.ok(Math.abs(player.x-(120-16*(dx-dy)))<1e-8,'Horizontal player light drift');
    assert.ok(Math.abs(player.y-(76-8*(dx+dy)))<1e-8,'Vertical player light drift');
    const snap=n=>Math.round(n*3)/3;
    assert.ok(Math.abs(lamp.x-snap(120+16*(1-x-dx+y+dy)))<1e-8);
    assert.ok(Math.abs(lamp.y-snap(80+8*(20-x-dx-y-dy)))<1e-8);
  }
});

test('Walking keeps a fixed pose, its shadow and reveal steady while terrain and NPCs share the snapped grid',()=>{
  const world={w:600,h:600}, P={fx:100,fy:100};
  const scene={FieldProjection,zoom:3.45,dpr:1,layerPixel,world,map:world,P,T:16,K:3,TallyportPlan:{tileMetres:1.5},vw:170,vh:314,host:{},
    lessonFrame:null,currentDojo:()=>null,townWindowFrame(){},regionalRoofFrame(){},performance:{now:()=>0},
    onWaterLevel:()=>false,regionalElevation:()=>0,householdGroundElevation:()=>0,householdWindowActor(){},
    revealedVenue:()=>null,dojoDrillPose:()=>null,cam:{x:0,y:0}};
  const placement=fs.readFileSync(sourcePath('scene_b'),'utf8').match(/const X = ([^;]+?), w = lw\(im\) \* \(sc \|\| 1\), h = layer\.drawnHeight/);
  assert.ok(placement);
  const sample=require('node:vm').runInNewContext(fs.readFileSync(sourcePath('scene_tallyport_view'),'utf8')+`
    (dx,dy)=>{
      setTallyCamera(P.fx+dx,P.fy+dy,85,157);
      const x=P.fx*16+8,y=P.fy*16+15;
      const layers=()=>[[0,{},x-6,y-1],[0,{},x-12,y-24]];
      const actor=layers(),npc=layers();
      tallyActorLayers(P,actor,0,true,0);
      tallyActorLayers({...P,npcLook:true},npc,0,false,0);
      const ground=tallyView.project(0,0);
      const screen=tallyView.screen;
      const final=actor.map(layer=>{
        const [,,px,py]=layer,ox0=cam.x,oy0=cam.y;
        const X = ${placement[1]};
        return [X,Y];
      });
      return {actor,npc,ground,final,offset:screen?[screen.dx/zoom,screen.dy/zoom]:[0,0],focus:tallyView.focus,snap:[tallyView.snapX,tallyView.snapY]};
    }`,scene);
  const first=sample(0,0);
  for(const map of [world,{w:600,h:600,layout:{diagonal:true}},{w:600,h:600,estateRoom:true}])
  for(const [zoom,dpr] of [[3.45,1],[2.3,3],[3.45,2]])
  for(const dir of [-1,1])for(const side of [-1,1])for(let i=0;i<120;i++){
    Object.assign(scene,{zoom,dpr,map});
    P.fx=100+dir*i*.01447;P.fy=100+side*i*.01447;
    const s=sample(0,0);
    for(const axis of [0,1]){
      const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
      near(s.ground[axis]*3,Math.round(s.ground[axis]*3));
      for(const j of [0,1]){
        near(s.actor[j][axis+2]+s.offset[axis],first.actor[j][axis+2]);
        near(s.final[j][axis]+s.offset[axis],first.final[j][axis]);
        near(s.npc[j][axis+2],s.actor[j][axis+2]+s.snap[axis]);
        near(s.actor[j][0],s.npc[j][0]);
      }
      const key=axis?'y':'x';
      near(s.focus[key]+s.offset[axis],first.focus[key]);
      const moving=sample(.21,-.12);
      near(moving.actor[1][axis+2]+moving.offset[axis]-s.actor[1][axis+2]-s.offset[axis],axis?-.72:-5.28);
    }
  }
});

test('seasonal sunlight supplies only tint, with warm mornings, neutral noon and warmer afternoons',()=>{
  for(const day of [0,5,15,25,35,39]){
    const sunrise=calendar.phaseStart(day,'day'), sunset=calendar.phaseStart(day,'dusk');
    const sun=(hour,kind='clear',inside=0)=>{
      const elapsed=Math.round(sunrise+(sunset-sunrise)*hour);
      const now=calendar.snapshot({elapsedMs:elapsed});
      const light=env.daylight(now,calendar.phaseStart);
      return env.sunlight(elapsed,sunrise,sunset,light.night,inside,{kind,intensity:1});
    };
    const early=sun(.1), noon=sun(.5), late=sun(.9);
    assert.deepEqual(Object.keys(early).sort(),['morning','warmth']);
    assert.equal(early.morning,true);
    assert.equal(late.morning,false);
    assert.ok(Math.abs(early.warmth-.058*.64)<.00001);
    assert.ok(noon.warmth<.00001);
    assert.ok(Math.abs(late.warmth-.083*.64)<.00001);
    for(const kind of ['rain','mist','snow','ash']){
      assert.ok(Math.abs(sun(.1,kind).warmth-early.warmth*.14)<.00001);
    }
    assert.equal(sun(.1,'clear',.5).warmth,early.warmth/2);
    assert.equal(sun(.1,'clear',1),null);
    assert.equal(env.sunlight(sunset+600000,sunrise,sunset,1,0,{}),null);
  }
});

test('the quest marker distinguishes ordinary corpses from personal and adventurer recoveries',()=>{
  const at=game.indexOf('mark(e) {\n      if(e.kind===\'guide\'');
  const mark=new Function('BRASS','return ({'+game.slice(at,game.indexOf('\n    beforeInteract(e)',at))+'}).mark')('gold');
  const body={kind:'corpse'};
  assert.equal(mark(body),null);
  assert.equal(mark({...body,mine:true})[1],'gold');
  assert.equal(mark({...body,adventurer:{}})[1],'gold');
  assert.equal(mark({...body,mine:true,empty:1}),null);
});

test('sale settlement refreshes the HUD without advancing the guide, only a purchase sounds coins',()=>{
  const calls=[];
  const at=game.indexOf('afterTrade(result) {');
  const trade=new Function('Sound','renderHud','gEnter','return ({'+game.slice(at,game.indexOf('\n    });',at))+'}).afterTrade')(
    {sfx:name=>calls.push(name)},()=>calls.push('hud'),()=>calls.push('guide'));
  trade({receipt:{direction:'Sold'},advanceGuide:true});
  assert.deepEqual(calls,['hud']);
  trade({receipt:{direction:'Bought'}});
  assert.deepEqual(calls,['hud','coins','hud']);
});

test('special sales and hides keep their receipts without a purchase flourish',()=>{
  const calls=[];
  const at=game.indexOf('afterPurchase(pageId,result) {');
  const purchase=new Function('Sound','renderHud','return ({'+game.slice(at,game.indexOf('\n    });',at))+'}).afterPurchase')(
    {sfx:name=>calls.push(name)},()=>calls.push('hud'));
  purchase('shop.special-sales',{receipt:{amount:12}});
  purchase('shop.resident',{receipt:{sold:true,amount:8}});
  assert.deepEqual(calls,['hud','hud']);
  purchase('shop.resident',{receipt:{amount:10}});
  assert.deepEqual(calls,['hud','hud','hud','coins']);
});

test('only a deliberate close postpones a valid Bilge visit',()=>{
  const close=new Function('deliberate','fitPanel','bilgeSpeechCurrent','scheduleRegisteredReturn',
    'const sceneUp=false, visit={}; let SB={bilge:visit},deferredBilgeSpeech=null;'+
    game.slice(game.indexOf('function closeSay('),game.indexOf('const bye = {'))+
    'closeSay(deliberate);return deferredBilgeSpeech===visit;');
  assert.equal(close(true,()=>{},()=>true,()=>{}),true);
  assert.equal(close(false,()=>{},()=>true,()=>{}),false);
  assert.equal(close(true,()=>{},()=>false,()=>{}),false);
});

test('regional leaf timing and snow painting leave the date and safe ice calendar alone',()=>{
  const north=7,south=2, weather=require(sourcePath('world_weather'));
  const advance=day=>calendar.snapshot({elapsedMs:day*calendar.DAY});
  assert.ok(env.seasons(advance(1),north).spring<env.seasons(advance(1),south).spring);
  assert.ok(env.seasons(advance(20),north).autumn>env.seasons(advance(20),south).autumn);
  assert.equal(advance(1).season,'spring');
  assert.equal(env.snow(advance(35),{},south,calendar.phaseStart),0);
  assert.ok(env.snow(advance(35),{kind:'clear'},north,calendar.phaseStart)>.75);
  const seed=42;
  const snow=weather.eventsBetween({seed},1,30*calendar.DAY,40*calendar.DAY).find(e=>e.kind==='snow');
  const at=elapsedMs=>env.snow(calendar.snapshot({elapsedMs}),weather.at({elapsedMs,seed},1),1,calendar.phaseStart);
  assert.equal(at(snow.atMs),0);
  assert.equal(at(snow.endMs),.24);
  let last=.24;
  for(let elapsed=snow.endMs;elapsed<=snow.thawMs;elapsed+=calendar.MINUTE){
    const layer=at(elapsed);
    assert.ok(layer<=last);
    last=layer;
  }
  assert.equal(at(snow.thawMs),0);
});
