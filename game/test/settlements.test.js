const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Buildings = require('../src/buildings');
const Interiors = require('../src/interiors');
const ServicePlaces = require('../src/service_places');
const TerrainEdges = require('../src/terrain_edges');
const WorldAtlas = require('../src/world_atlas');
const Geography = require('../src/geography');
const Navigation = require('../src/navigation');

const neighbors = [[0,-1],[1,0],[0,1],[-1,0]];

test('town plans reserve civic parcels and put every bank door and regional gate on public ground', () => {
  const source = fs.readFileSync(require.resolve('../src/scene_towns'), 'utf8');
  const {townPlans:plans,townPoint,townPublicGround} = vm.runInNewContext(
    source + '\n({townPlans,townPoint,townPublicGround})',{WorldAtlas,Geography,TOWN:WorldAtlas.towns});
  const lakefront = WorldAtlas.lakefront;
  const [left,top,right,bottom]=lakefront.bounds;
  const {size:[w]}=WorldAtlas;
  const footing=[...Object.values(lakefront.protectedLots),...Object.values(lakefront.parcels).map(p=>[...p.at,...p.span])];
  const ground={w,townPublic:Object.create(null)};
  townPublicGround(ground,4,()=>{});
  const isPublic=(x,y)=>ground.townPublic[y*w+x]===4;
  const dry=(x,y)=>Geography.land(x,y)&&!Geography.inlandWater(x,y)&&
    !footing.some(([px,py,pw,ph])=>x>=px&&x<px+pw&&y>=py&&y<py+ph);
  const local=Navigation.create(right-left+1,bottom-top+1,(x,y)=>dry(left+x,top+y));
  function fitsPublicApproach(at,forecourt){
    const [x,y]=at;
    if(!dry(x,y))return false;
    for(let dy=forecourt?0:-24;dy<=(forecourt?4:24);dy++){
      for(let dx=-24;dx<=24;dx++){
        const px=x+dx,py=y+dy;
        if(forecourt&&(px<forecourt[0]||px>=forecourt[0]+forecourt[1]))continue;
        if(!isPublic(px,py))continue;
        const route=local.route([x-left,y-top],[px-left,py-top],[],forecourt?60:2400);
        if(route&&(!forecourt||route.path.every(([u,v])=>u+left>=forecourt[0]&&u+left<forecourt[0]+forecourt[1]&&v+top>=y&&v+top<=y+4)))return true;
      }
    }
    return false;
  }
  const onPublic = (plan, x, y) => [...plan.courts, ...plan.lanes].some(([left,top,right,bottom]) =>
    x >= left && x <= right && y >= top && y <= bottom);
  for (let r = 1; r <= 8; r++) {
    const plan = plans[r];
    assert.ok(onPublic(plan,...plan.arrival), 'arrival ' + r);
    for (const [slot,[x,y]] of Object.entries(plan.lots)) {
      const {w,h,diagram} = slot === 'civic' ? Interiors.civic[r] : Interiors.landmarkPlan(slot,r);
      for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)
        assert.ok(!onPublic(plan,x+dx,y+dy), 'street inside ' + slot + ' in region ' + r);
      if(slot==='civic')continue;
      const label=slot+' door in region '+r;
      if(r!==4)assert.ok(onPublic(plan,x+(w>>1),y+h),label);
      else {
        const {outside}=Buildings.compile({id:slot+'-4',w,h,diagram,doors:['south']}).doors[0];
        const [frontX]=townPoint(r,[x,y]);
        const approach=townPoint(r,[x+outside.x,y+outside.y]);
        assert.ok(fitsPublicApproach(approach,[frontX,w]),label+' connects through its dry forecourt');
      }
    }
  }
  for (const [a,b] of Geography.roadLinks) for (const [r,other] of [[a,b],[b,a]])
    assert.ok(r===4?fitsPublicApproach(townPoint(r,plans[r].gates[other])):onPublic(plans[r],...plans[r].gates[other]),
      'land approach '+r+' to '+other);
});

test('every regional casino frontage has three distinct stations with reachable dealer and patron approaches', () => {
  for (let r=1; r<=8; r++) {
    const {w,h,stations}=Interiors.casinoFor(r);
    const plan = Buildings.compile({id:'casino-'+r,w,h,doors:['south'],diagram:Interiors.landmarkPlan('casino',r).diagram});
    const occupied = new Set();
    for (const {footprint,dealer,seats} of stations) for (const [x,y] of [...footprint,dealer,...seats]) {
      assert.equal(plan.tiles[y*w+x],Buildings.FLOOR);
      assert.ok(!occupied.has(y*w+x),`fixture collision at ${r}:${x},${y}`);
      occupied.add(y*w+x);
    }
    const {inside} = plan.doors[0], queue = [[inside.x,inside.y]], seen = new Set([inside.y*w+inside.x]);
    assert.ok(!occupied.has(inside.y*w+inside.x));
    for (let head=0;head<queue.length;head++) for(const [dx,dy] of neighbors){
      const [x,y] = [queue[head][0]+dx,queue[head][1]+dy], i = y*w+x;
      if (!Buildings.walkable(plan,x,y) || occupied.has(i) || seen.has(i)) continue;
      queue.push([x,y]); seen.add(i);
    }
    for (const {key,dealer,seats} of stations) for (const [x,y] of [dealer,...seats])
      assert.ok(neighbors.some(([dx,dy])=>seen.has((y+dy)*w+x+dx)),`${key} approach in region ${r}`);
  }
});

test('water or a pier under a foundation or its margin rejects the parcel before terrain stamping', () => {
  const src=fs.readFileSync(require.resolve('../src/scene_world'),'utf8');
  const place=vm.runInNewContext(src+'\nworldGrownBuilding',{Geography,BuildingCache:{create(){}}});
  const m={w:16,h:16,t:new Uint8Array(256)};
  for(const terrain of [4,6])for(const [x,y] of [[4,4],[3,3],[6,8],[9,9]]){
    m.t.fill(0);
    m.t[y*m.w+x]=terrain;
    assert.equal(place(m,4,4,5,5,'shop',1),null);
    assert.equal(m.t[y*m.w+x],terrain);
  }
});

test('when a town has no eligible nearby plot, a dry edge parcel supplies the same venue without moving fixed sites', () => {
  const w=320,h=320,r=7,n=w*h;
  const m={w,h,t:new Uint8Array(n).fill(9),reg:new Uint8Array(n).fill(r),solid:new Uint8Array(n),o:new Uint8Array(n),
    keep:new Uint8Array(n),seen:new Uint8Array(n),props:[{x:193,y:156}]};
  const {w:bw,h:bh}=Interiors.casino;
  for(const [x,y,land] of [[192,152,0],[232,154,5]])for(let yy=y-1;yy<=y+bh;yy++)for(let xx=x-1;xx<=x+bw;xx++){
    m.t[yy*w+xx]=land;m.seen[yy*w+xx]=1;
  }
  const source=fs.readFileSync(require.resolve('../src/scene_venues'),'utf8');
  const {venueParcel}=vm.runInNewContext(source+'\n({venueParcel})',{
    TOWN:{7:[160,160]}, Geography:{inTown:()=>false}, chartOpen:(m,x,y)=>m.t[y*m.w+x]<9,
    Interiors, host:{regionName:()=> 'Highwatch'}, worldGrownBuilding:(_m,x,y,w,h,type,r,options)=>({x,y,w,h,type,r,id:options.id}),
  });
  assert.deepEqual({...venueParcel(m,r,'casino',bw,bh,{id:'casino-7'})},
    {x:232,y:154,w:bw,h:bh,type:'casino',r,id:'casino-7'});
  assert.deepEqual(m.props,[{x:193,y:156}]);
});

test('business signs inspect the rendered premises, accept a 44 px target and leave service actions to physical interaction', () => {
  const building = {x:5,y:5,by:175}, door={x:4,y:5,side:'south'};
  const place={kind:'service',id:'stable-1',name:'Harbour Stables',type:'stable',r:1,building,door};
  const world={cartography:{destinations:[place]}}, events=[], noop=()=>{};
  const context={world,map:world,zoom:1,K:3,T:16,vw:195,vh:360,cam:{x:65.13,y:40.22},
    host:{inspectService:p=>events.push(p)}, ServicePlaces:{...ServicePlaces,paint:noop},
    architecturePiece:()=>null,worldPiece:()=>null,lw:c=>c.width/3,lh:c=>c.height/3,
    mk:(width,height)=>({width,height,getContext:()=>new Proxy({}, {
      get:(_,key)=>key==='getImageData'?()=>({data:[0,0,0,255]}):key==='createLinearGradient'?()=>({addColorStop(){}}):noop
    })})};
  const source=fs.readFileSync(require.resolve('../src/scene_services'),'utf8');
  const {inspectServiceSign,serviceLayers}=vm.runInNewContext(source+'\n({inspectServiceSign,serviceLayers})',context);
  const list=[];
  serviceLayers(list);
  assert.equal(list.length,1);
  const [,sign,x,y]=list[0], align=n=>Math.round(n*3)/3;
  const sx=(x-align(context.cam.x))+sign.width/6,sy=(y-align(context.cam.y))+sign.height/6;
  assert.equal(inspectServiceSign(sx+21.5,sy),false,'padding does not take precedence over actors');
  assert.equal(inspectServiceSign(sx+21.5,sy,false),true,'padding beyond the painted sign is selectable');
  assert.deepEqual(events,[{id:'stable-1',name:'Harbour Stables',type:'stable',r:1,services:['Buy a horse']}]);
  assert.equal(inspectServiceSign(sx+22.5,sy,false),false);
  assert.equal(list[0].drawnHeight,undefined,'a service plaque draws at its natural height');
  const foreground=[900,sign,x,y];
  foreground.drawnHeight=17;
  list.push(foreground);
  assert.equal(inspectServiceSign(sx,sy),false,'an opaque layer in front of the plaque blocks taps');
  list.pop();
  assert.equal(inspectServiceSign(sx,sy),true,'the face takes a direct tap');
  building.inside=true;
  assert.equal(inspectServiceSign(sx,sy),false,'a cutaway interior cannot pick an exterior sign');
  assert.equal(ServicePlaces.typeFor({slot:'palace',civic:true}),'civic');
  assert.equal(ServicePlaces.typeFor({slot:'stable',stalls:Interiors.stable.stalls}),'stable');
  assert.equal(ServicePlaces.typeFor({slot:'stable'}),null,'private farm shelters are not horse shops');
});

test('terrain uses joined masonry and leaves paths and rock to the material painter', () => {
  const w=5, m={w,h:w,t:new Uint8Array(w*w),reg:new Uint8Array(w*w).fill(1),solid:new Uint8Array(w*w)};
  for(const [x,y,t] of [[1,1,3],[2,1,3],[1,2,3],[1,3,2],[2,3,2],[3,3,2],[4,3,2]])m.t[y*w+x]=t;
  const before=m.t.slice(), paths=[], marks=[];
  let points;
  const g={beginPath(){points=[];},moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},
    closePath(){},fill(){paths.push(points);},stroke(){marks.push(points);},fillRect(...rect){marks.push(rect);},save(){},restore(){}};
  TerrainEdges.paint(m,g,0,0,w,48);
  assert.deepEqual(m.t,before);
  assert.ok(m.solid.every(n=>n===0));
  assert.ok(paths.some(p=>p.some(([x,y])=>x===48&&y===48)&&p.some(([x,y])=>x>48&&y>48)),'mitered outer block');
  assert.ok(paths.some(p=>p.some(([x,y])=>x===96&&y===48)&&p.some(([x,y])=>x>96&&y===48)),'masonry continues past the tile seam');
  const masonry=paths.slice();
  m.t.fill(0);m.t[6]=2;m.t[12]=9;
  TerrainEdges.paint(m,g,0,0,w,48);
  assert.deepEqual(paths,masonry,'flat rock and dirt paths have no perimeter polygons');
  assert.deepEqual(marks,[],'dirt and rock have no tile wash or drawn grass stripe');
});

test('paved waterfronts show a retaining face and coping on every exposed side', () => {
  const w=4,m={w,h:w,t:new Uint8Array(w*w).fill(4),reg:new Uint8Array(w*w)};
  m.t[5]=3;m.t[6]=3;
  const paths=[],faces=[];
  let points;
  const g={beginPath(){points=[];},moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},
    closePath(){},fill(){paths.push(points);},save(){},restore(){},transform(){},
    drawImage(...args){faces.push(args.slice(5));}};
  TerrainEdges.paint(m,g,0,0,w,48,{width:96,height:72});
  assert.equal(TerrainEdges.kind(3,4),'quay');
  assert.equal(faces.length,6,'the join between two paving tiles gets no wall face');
  assert.equal(faces.filter(([,y])=>y===-48*.36).length,2,'south edges show the taller face');
  assert.ok(paths.some(path=>path.some(([x,y])=>y>96&&x>48&&x<144)),'contact shadow lands on the water');
});

test('timber rims finish exposed water sides and landings without drawing across the deck', () => {
  const w=4,m={w,h:w,t:new Uint8Array(w*w).fill(4),reg:new Uint8Array(w*w),solid:new Uint8Array(w*w)};
  m.t[5]=6;m.t[6]=6;m.t[7]=0;
  const before=m.t.slice(),paths=[];
  let points;
  const g={beginPath(){points=[];},moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},
    closePath(){},fill(){paths.push(points);}};
  TerrainEdges.paint(m,g,0,0,w,48);
  assert.deepEqual(m.t,before);
  assert.deepEqual([...m.solid],new Array(w*w).fill(0));
  assert.ok(paths.some(path=>path.every(([x])=>x>=137)&&path.some(([x,y])=>x===144&&y>54&&y<90)),'end board across the landing');
  assert.ok(paths.some(path=>path.some(([x,y])=>x<48&&y>54&&y<90)),'outer edge shadows the water');
  assert.ok(!paths.some(path=>path.every(([x])=>Math.abs(x-96)<8)
    &&path.some(([,y])=>y<60)&&path.some(([,y])=>y>84)),'no transverse strip between deck tiles');
});
