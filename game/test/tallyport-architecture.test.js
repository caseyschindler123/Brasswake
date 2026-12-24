const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Record actual canvas draw transforms and projection requests. Different textures applied
// to a flat sprite cannot satisfy the return, aperture or chimney face checks.
function paint(id,level,actor) {
  const points=[],images=[],folder=path.join(__dirname,'../src');
  const art=name=>({name,width:60,height:50});
  function canvas(width,height) {
    const c={width,height},stack=[];
    let m=[1,0,0,1,0,0];
    const g={save(){stack.push(m.slice());},restore(){m=stack.pop();},
      transform(a,b,c,d,e,f){
        const [u,v,w,x,y,z]=m;
        m=[u*a+w*b,v*a+x*b,u*c+w*d,v*c+x*d,u*e+w*f+y,v*e+x*f+z];
      },scale(x,y){this.transform(x,0,0,y,0,0);},translate(x,y){this.transform(1,0,0,1,x,y);},createPattern(){return {};},
      getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)};},
      putImageData(){}, createLinearGradient(){return {addColorStop(){}};},
      createRadialGradient(){return {addColorStop(){}};},
      drawImage(source,...box){
        if(source.file==='architecture/roof-deposits.webp')images.push({name:source.file,box,m:m.slice()});
        if(source.file&&box.length===8)c.name=source.file+'/'+box.slice(0,4).join(',');
        if(source.name)images.push({name:source.name,xx:m[0],xy:m[1]});
      }};
    for(const op of ['beginPath','closePath','moveTo','lineTo','ellipse','rect','clip','fill','fillRect','stroke'])g[op]=()=>{};
    c.getContext=()=>g;
    return c;
  }
  const runtime=vm.createContext({Geography:require('../src/geography'),T:16,artVer:1,IMG:{},P:{},performance:{now:()=>1},mk:canvas,
    img:file=>({ok:true,im:{file}}),architecturePiece:(_r,name)=>art(name),worldPiece:art,
    venuePiece:name=>({c:art(name)}),artProp:name=>({c:art(name)}),serviceSign:()=>art('sign'),
    hash:(x,y,r)=>((Math.imul(x,733)^Math.imul(y,1931)^Math.imul(r,421))>>>0)%997/997,
    clamp:(v,lo,hi)=>Math.min(hi,Math.max(lo,v))});
  for(const file of ['buildings','landmark_footprints','measured_floor','pilgrimage_town_plan','tallyport_plan','regional_building_forms',
    'character_profiles','npc_appearance','furnishing_geometry','scene_regional_interiors','scene_tallyport_architecture',
    'scene_tallyport_view','scene_regional_diagonal','seasonal_environment','scene_environment','scene_roof_weather','scene_town_windows','scene_tallyport_harbour','scene_services'])
    vm.runInContext(fs.readFileSync(path.join(folder,file+'.js'),'utf8'),runtime);
  runtime.serviceSign=()=>art('sign');
  const [town,render]=vm.runInContext('[TallyportPlan,tallyArchitectureLayers]',runtime);
  const building=town.buildings.find(b=>b.id===id),queue=[];
  const player=actor&&{x:building.x+actor[0],y:building.y+actor[1],z:actor[2]};
  const faces=render({building,level,player,occupied:!!level,project:(x,y,z=0)=>{
    x-=building.x;y-=building.y;points.push([x,y,z]);return [(x-y)*16,(x+y)*8-z*13.064];
  },add:(depth,draw)=>queue.push([depth,draw])});
  const g=canvas(1200,900).getContext('2d');
  const layers=queue.sort((a,b)=>a[0]-b[0]).map(([depth,draw])=>{
    const from=points.length,firstImage=images.length;
    draw(g);
    return {depth,points:points.slice(from),images:images.slice(firstImage)};
  });
  return {building,points,images,layers,faces,shutter:vm.runInContext('townShutterLeaves',runtime),
    innerDoorTrim:vm.runInContext('TallyportArchitecture.innerDoorTrim',runtime),
    weather:vm.runInContext('RoofWeather',runtime),weatherContext:g,enableWeatherAtlas(){
      const load=runtime.img;
      runtime.img=file=>file==='architecture/roof-deposits.webp'?
        {ok:true,im:{file,naturalWidth:640,naturalHeight:320}}:load(file);
    }};
}
test('the doorway cue clips to the aperture and cuts out the foreground player',()=>{
  const {innerDoorTrim}=paint(1),clips=[],rings=[],weights=[];
  const opening=[[15,8],[35,18],[35,44],[15,34]];
  let path;
  const g={
    save(){},restore(){},
    beginPath(){path=[];},closePath(){},moveTo(...p){path.push(p);},lineTo(...p){path.push(p);},
    ellipse(...p){path.push(p);},clip(rule){clips.push({rule,path});},
    createRadialGradient(...args){rings.push(args);return {addColorStop(){}};},
    stroke(){weights.push(this.lineWidth);},
  };
  const focus={x:33,y:28,r:20,transparency:.8};
  innerDoorTrim(g,opening,{...focus,transparency:0});
  innerDoorTrim(g,opening,{...focus,x:100});
  assert.deepEqual(clips,[]);
  innerDoorTrim(g,opening,focus);
  assert.equal(clips[0].rule,'evenodd');
  assert.deepEqual(clips[0].path.at(-1).slice(0,4),[33,28,6,13]);
  assert.deepEqual(clips[1].path,opening);
  assert.deepEqual(rings,[[33,28,12,33,28,20],[33,28,12,33,28,20]]);
  assert.ok(weights[0]>weights[1],'the dark edge surrounds the green stroke');
});
function has(points,x,y,z) {
  return points.some(p=>[x,y,z].every((v,i)=>Math.abs(p[i]-v)<1e-5));
}
function slopes(images,name) {
  return images.filter(i=>i.name===name&&Math.abs(i.xx)>.001).map(i=>i.xy/i.xx);
}
test('both street elevations use deep shutters and the masonry chimney faces follow the town axes',()=>{
  const card=paint(5),chimney=paint(6);
  for(const [images,material] of [[card.images,'foundation'],
    [chimney.images,'architecture/region-1.webp/307,590,81,76']]){
    const s=slopes(images,material);
    assert.ok(s.some(v=>Math.abs(v-.5)<1e-6));
    assert.ok(s.some(v=>Math.abs(v+.5)<1e-6));
  }
  assert.ok(!card.images.some(i=>i.name==='landmarks/casino-1.webp/465,240,158,129'));
});
test('edge-on east and south shutters retain solid timber and raised rain shutters have an underside',()=>{
  const {shutter}=paint(5),screenX=([x,y])=>16*(x-y);
  for(const [e,normal] of [[[1,0],[0,1]],[[0,1],[1,0]]]){
    const window={a:[0,0],e,normal,sill:.83,head:2.01};
    const edge=shutter({...window,mode:'ajar'}).find(({front})=>
      Math.abs(screenX(front[0])-screenX(front[1]))<1e-8);
    assert.ok(edge);
    assert.ok(Math.abs(screenX(edge.offset))>=.95);
    const [awning]=shutter({...window,mode:'awning'});
    assert.equal(awning.offset[2],-.082);
    assert.ok(awning.front[2][2]<awning.front[0][2]);
    assert.ok(awning.front[2][0]*normal[0]+awning.front[2][1]*normal[1]>.45);
  }
});
test('roof conditions are stable per lot and the historic capital is visibly older than its civic core',()=>{
  const {weather}=paint(5),counts=(r,historic)=>{
    const byCondition={new:0,repaired:0,maintained:0,weathered:0};
    for(let x=301;x<341;x++)for(let y=152;y<169;y++)byCondition[weather.plan(r,x,y,{historic}).condition]++;
    return byCondition;
  };
  const city=counts(8,false),old=counts(8,true),wetland=counts(2,false);
  assert.ok(city.new>old.new&&old.weathered>city.weathered);
  assert.ok(wetland.maintained+wetland.weathered>wetland.new+wetland.repaired);
  assert.equal(weather.plan(7,639,151).condition,weather.plan(7,639,151).condition);
});
test('roof weather samples the deposited image rows and keeps dry repaired roofs clear',()=>{
  const {weather,weatherContext:g,images,enableWeatherAtlas}=paint(5),project=(x,y,z=0)=>[16*(x-y),8*(x+y)-13*z];
  enableWeatherAtlas();
  const first=images.length;
  const dry=weather.plan(7,301,150,{snowy:false,wet:false,baseCondition:2});
  weather.paint(g,project,8,2,dry,{bakedBase:true,smoke:[[1,1]]});
  assert.equal(images.length,first);
  const snow=weather.plan(1,301,150,{snowy:true,wet:false,baseCondition:0});
  weather.paint(g,project,8,2,snow,{shade:.25,bakedBase:true});
  assert.ok(images.slice(first).every(i=>i.name==='architecture/roof-deposits.webp'&&i.box[1]===0));
  assert.ok(images.length>first);
  const damp=weather.plan(2,625,1007,{baseCondition:3});
  weather.paint(g,project,8,2,damp,{bakedBase:true});
  for(let n=0;n<24;n++){
    weather.eave(g,project,[0,0],[2,0],2.4,damp,{face:n});
    weather.eave(g,project,[2,0],[2,2],2.4,damp,{face:n});
  }
  assert.deepEqual([...new Set(images.slice(first).map(i=>i.box[1]))].sort((a,b)=>a-b),[0,80,160,240]);
  const eave=images.slice(first).find(i=>i.box[1]===240);
  assert.ok(eave.m[3]>0,'ivy hangs vertically down from its mounted root');
  assert.equal(weather.stats().atlasBytes,819200);
});
test('exterior caps meet at the shared inner mitre and open interior doorways have two solid jamb returns',()=>{
  const {points,building}=paint(1,'Ground'),h=building.levels.find(l=>l.name==='Ground').height;
  assert.ok(has(points,.30,.30,h)&&has(points,0,0,h));
  const gate=building.levels.find(l=>l.name==='Ground').links[0],z=h-.18;
  for(const edge of [1/6,5/6]){
    const x=gate.x+(gate.side==='S'?edge:0),y=gate.y+(gate.side==='E'?edge:0);
    for(const side of [-1,1])assert.ok(has(points,x+(gate.side==='E'?side*.07:0),y+(gate.side==='S'?side*.07:0),z));
  }
});
test('the occupied dojo gallery is painted to its inset surveyed drum and stair tower at the upper ceiling',()=>{
  const {building,points}=paint(3,'Upper'),upper=building.levels.find(l=>l.name==='Upper');
  const ground=building.levels.find(l=>l.name==='Ground'),z=ground.height+.25+upper.height;
  assert.ok(has(points,upper.drum.x+upper.drum.w,upper.drum.y+upper.drum.ry,z));
  assert.ok(has(points,upper.stairTower.west,upper.stairTower.springNorth,z));
  assert.ok(!has(points,building.w,building.roundCorners[1],z));
});
test('the tower corner walls sort behind the ascending player on the upper landing',()=>{
  const location=[.50,1.49,3.25],{building,layers}=paint(3,'Upper',location);
  const upper=building.levels.find(l=>l.name==='Upper'),z=location[2]+upper.height;
  const cornerY=1.2527955815461829,hero=building.x+building.y+location[0]+location[1];
  const rear=layers.filter(l=>has(l.points,.35,cornerY,z));
  assert.ok(rear.length>=2);assert.ok(rear.every(l=>l.depth<hero));
});
test('projecting service faces follow the outward wall normal on either frontage',()=>{
  for(const id of [3,5]){
    const {building,faces}=paint(id);
    const [a,b]=faces.signs[0].polygon;
    const slope=(b[1]-a[1])/(b[0]-a[0]);
    assert.ok(Math.abs(slope-(building.doors[0].side==='S'?-.5:.5))<1e-6);
    const sign=faces.signs[0],axis=sign.side==='S'?0:1;
    const door=building.doors[0];
    assert.ok(sign.anchor[axis]<(axis?building.y:building.x)+door.k+(door.span-door.widthTiles)/2);
    assert.ok(sign.rail<building.levels[0].height);
    assert.equal(faces.doors.length,building.doors.length);
  }
});
test('every east entrance follows the east wall plane at its full width and height',()=>{
  let checked=0;
  for(let id=1;id<=18;id++){
    const {building,faces}=paint(id);
    for(const [i,d] of building.doors.entries()){
      if(d.side!=='E')continue;
      const [a,b,c,d0]=faces.doors[i].polygon;
      assert.ok(Math.abs((b[1]-a[1])/(b[0]-a[0])+.5)<1e-6);
      assert.ok(Math.abs(d0[1]-a[1]-13.064*d.heightMetres)<1e-6);
      assert.ok(Math.abs(b[0]-a[0]-16*d.widthTiles)<1e-6);
      assert.equal(c[0],b[0]);
      checked++;
    }
  }
  assert.ok(checked>=10);
});
test('stone thresholds are laid down before the east door leaves',()=>{
  const {layers}=paint(5);
  const timber='landmarks/dojo-1.webp/176,524,36,148';
  const door=layers.find(layer=>layer.images.some(i=>i.name==='foundation')&&
    layer.images.some(i=>i.name==='side_wall')&&layer.images.some(i=>i.name===timber));
  assert.ok(door);
  const names=door.images.map(i=>i.name);
  assert.ok(names.indexOf('foundation')<names.indexOf(timber));
  assert.ok(!names.includes('post_inner'));
});
