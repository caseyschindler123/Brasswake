const {test}=require('node:test');
const assert=require('node:assert/strict');
const RiverSurface=require('../src/river_surface');

const hash=()=>.53;
function fixture(w=40,h=40){
  const map={w,h,t:new Uint8Array(w*h).fill(4),b:new Uint8Array(w*h),
    riverSurface:{currents:new Map()},riverNavigation:new Map(),hydrology:{iceRevision:0}};
  const ice=new Set();
  global.Hydrology={
    iceAt:(m,x,y)=>ice.has(Math.floor(y)*m.w+Math.floor(x))?'stable':'open',
    currentAt:(m,x,y,out)=>Object.assign(out,y<12?{x:1.8,y:0}:{x:0,y:.42}),
    sample:(m,x,y,out)=>Object.assign(out,{hazard:y<12?'rapids':null}),
  };
  global.document={createElement(){
    const canvas={};
    const context={
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:image=>{canvas.data=image.data.slice();},
    };
    return Object.assign(canvas,{getContext:()=>context});
  }};
  const screen={images:new Map(),save(){},restore(){},fillRect(){},
    drawImage(canvas,x,y){this.images.set([Math.round(x+3.2),Math.round(y+3.2)].join(','),canvas);}};
  return {map,ice,screen,draw(time=0,{x0=0,y0=0,x1=23,y1=15,ox=0,reducedEffects=false}={}){
    screen.images.clear();
    RiverSurface.paint(screen,map,x0,y0,x1,y1,ox,0,time,16,hash,{reducedEffects});
    return screen.images;
  }};
}
const rasterIndex=(u,v)=>(v+1)*42+u+1;
const visible=(canvas,u,v)=>canvas.data[rasterIndex(u,v)*4+3];

test('world-space detail survives camera movement and reduced effects retains the rapid',()=>{
  const {draw}=fixture();
  const first=draw(0,{reducedEffects:true}).get('0,0').data.slice();
  assert.ok(first.some((alpha,index)=>index%4===3&&alpha>55));
  const moved=draw(700,{ox:5,reducedEffects:true}).get('-5,0').data;
  assert.deepEqual(moved,first);
  const moving=draw(700).get('0,0').data;
  assert.notDeepEqual(moving,first);
});

test('deck and ice mask liquid and reopen locally without replacing a distant chunk',()=>{
  const {map,ice,draw}=fixture();
  map.bridgeWater=new Map([[3+3*map.w,3]]);
  const before=draw(), original=before.get('0,0'), distant=before.get('256,0');
  assert.equal(visible(original,17,17),0);
  assert.ok(original.data.some((alpha,index)=>index%4===3&&alpha>0));
  ice.add(4+4*map.w);
  map.hydrology.iceRevision++;
  const frozen=draw(100);
  assert.equal(original.width,0);
  assert.equal(visible(frozen.get('0,0'),22,22),0);
  assert.strictEqual(frozen.get('256,0'),distant);
  ice.clear();
  map.hydrology.iceRevision++;
  const reopened=draw(180).get('0,0');
  assert.ok([20,21,22,23,24].some(u=>visible(reopened,u,22)>0));
  RiverSurface.invalidate(map,3,3,3,3);
  assert.equal(reopened.width,0);
  assert.equal(distant.width,42);
});

test('lazy masks and raster storage stay bounded as new reaches enter view',()=>{
  const {map,draw}=fixture(1100,40);
  for(let i=0;i<130;i++)draw(i*84,{x0:i*8,x1:i*8+31,y1:23});
  const metrics=RiverSurface.stats(map);
  assert.ok(metrics.evictions>0);
  assert.ok(metrics.chunks<=90);
  assert.ok(metrics.bytes<2.2*1024*1024);
  assert.ok(metrics.maxUpdates<=8);
  assert.ok(metrics.particles<=24);
});

test('debris follows actual current once per elapsed presentation step',()=>{
  const {map,draw}=fixture();
  draw(0);
  const [leaf]=map.riverSurface.motion.particles;
  assert.ok(leaf);
  const {x,y}=leaf;
  draw(84);
  assert.ok(Math.abs(leaf.x-x-.15)<1e-8);
  assert.equal(leaf.y,y);
  draw(84,{ox:2});
  assert.ok(Math.abs(leaf.x-x-.15)<1e-8);
  draw(3000,{reducedEffects:true});
  assert.equal(map.riverSurface.motion.particles.length,0);
});

test('a support masks the surface and deflects nearby visual flow symmetrically',()=>{
  const {map,draw}=fixture();
  map.waterSupportCells=new Set([3+3*map.w]);
  const local=draw().get('0,0');
  assert.equal(visible(local,17,17),0);
  const {dx,dy}=map.riverSurface.motion.chunks.get(0).field;
  assert.ok(dx[rasterIndex(22,17)]<1.8);
  assert.ok(dy[rasterIndex(22,12)]<0);
  assert.ok(dy[rasterIndex(22,22)]>0);
  assert.equal(dy[rasterIndex(37,22)],0);
});

test('moving drawbridge leaves uncover animated water while fixed decking stays masked',()=>{
  const {map,draw}=fixture();
  const moving=3+3*map.w,fixed=5+3*map.w;
  map.t[moving]=map.t[fixed]=6;
  map.bridgeWater=new Map([[moving,3],[fixed,3]]);
  map.marketDrawbridge={cells:new Set([moving]),angle:0};
  draw();
  const chunk=map.riverSurface.motion.chunks.get(0);
  const {alpha}=chunk.field;
  assert.ok(alpha[rasterIndex(17,17)]>0);
  assert.equal(alpha[rasterIndex(27,17)],0);
  map.marketDrawbridge.angle=Math.PI/2;
  draw(100);
  assert.strictEqual(map.riverSurface.motion.chunks.get(0),chunk);
});

test('still water reuses its raster while rapids update and retain the same cache bounds',()=>{
  const {map,draw}=fixture();
  Hydrology.currentAt=(m,x,y,out)=>Object.assign(out,y<9?{x:1.8,y:0}:{x:0,y:0});
  draw(0,{y1:23});
  draw(0,{y1:23});
  const rapid=map.riverSurface.motion.chunks.get(0);
  const still=map.riverSurface.motion.chunks.get(16*map.w);
  assert.equal(rapid.tick,0);
  assert.equal(still.tick,0);
  draw(84,{y1:23});
  assert.equal(rapid.tick,1);
  assert.equal(still.tick,0);
  draw(510,{y1:23});
  assert.equal(still.tick,6);
});

test('neighbor water rasters sample the same flow in an alpha-weighted overlap',()=>{
  const {map,draw}=fixture();
  draw();
  const west=map.riverSurface.motion.chunks.get(0).field;
  const east=map.riverSurface.motion.chunks.get(8).field;
  for(const u of [39,40]){
    const a=rasterIndex(u,20),b=rasterIndex(u-40,20);
    assert.ok(west.alpha[a]>0&&east.alpha[b]>0);
    assert.equal(west.alpha[a]+east.alpha[b],255);
    assert.equal(west.dx[a],east.dx[b]);
    assert.equal(west.dy[a],east.dy[b]);
  }
});
