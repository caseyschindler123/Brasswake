const test = require('node:test');
const assert = require('node:assert/strict');
const { contact, frontDepth, fitCrest, reliefMesh, reliefStyles, reliefPatch, reliefCache, reliefScratch,
  paintReliefPatch, finishReliefPatch, indexRanges, visibleRanges } = require('../src/mountain_terrain');
const Movement = require('../src/movement');

test('Highwatch boulder stops a real swept foot beyond the old sheared painting', () => {
  const stride = 3000;
  const cells = [[1590,444],[1591,444],[1589,445],[1590,445],[1591,445]];
  const keys = cells.map(([x,y]) => y*stride+x);
  const shape = contact(keys,stride);
  const hero = {x:1591,y:447,fx:1591,fy:447};
  Movement.advanceOnFoot(hero,0,-1,3,(x,y) => keys.includes(y*stride+x));
  assert.ok(Math.abs(hero.fy-445.66)<1e-6);
  const footY = hero.fy+.5-Movement.radius;
  const u = hero.fx+.5-footY;
  const oldHalfWidth = 80/6;
  assert.ok(16*(u-(1590.5-446))>oldHalfWidth);
  assert.ok(Math.abs(frontDepth(shape,u)-(hero.fx+.5+footY))<1e-6);
  assert.equal(shape.hi,1591-444);
});

test('front depth follows exposed sides on both axes, including shared and separated diamonds', () => {
  const stride=100, cells=[103,104,202,203,304,405,901];
  assert.equal(contact([],stride),null);
  const shape=contact(cells,stride);
  for(let u=-10.125;u<=6;u+=.25){
    const depths=cells.map(i=>{
      const x=i%stride,y=Math.floor(i/stride);
      const lineX=Math.min(x+1,y+1+u),lineY=lineX-u;
      return lineX>=x&&lineY>=y ? lineX+lineY : -Infinity;
    });
    assert.equal(frontDepth(shape,u),Math.max(...depths),'line x − y = '+u);
  }
});

test('visible range buckets retain flipped and raised paintings only once across boundaries', () => {
  const a={x:50,y:70,w:34,h:26.257,flip:1},b={x:190,y:24,w:20,h:14,flip:0};
  const index=indexRanges([a,b]);
  assert.deepEqual([...visibleRanges(index,60,60,75,75)],[a]);
  assert.deepEqual([...visibleRanges(index,128,0,220,60)],[b]);
});

test('a projected road behind a rock face constrains the crest while the ground stays blocked', () => {
  const stride = 100;
  const cells = new Set();
  for (let y=12; y<=16; y++) for (let x=10; x<=15; x++) cells.add(y*stride+x);
  const shape = contact([...cells],stride);
  const roads = [[9,12],[9,13],[9,14]];
  const old = fitCrest(shape,16,128,()=>null);
  const fitted = fitCrest(shape,16,128,(x,y)=>roads.some(([a,b])=>a===x&&b===y)?0:null);
  function obscures(crest,[x,y]) {
    const depth = x+y+1, column = x-y;
    const px = (column-shape.lo+1)*16, py = (depth-shape.back)*8;
    return depth<frontDepth(shape,column) && px>=crest.left && px<=crest.left+crest.width &&
      py>=crest.top && py<=crest.top+crest.height;
  }
  assert.ok(roads.some(road=>obscures(old,road)));
  assert.ok(fitted.height>64);
  assert.ok(roads.every(road=>!obscures(fitted,road)));
  // The face sits behind a road on the viewer's side of the rock.
  assert.deepEqual(fitCrest(shape,16,128,(x,y)=>x===15&&y===17?0:null),old);
  const blocked = (x,y)=>cells.has(y*stride+x);
  const runner = {x:9,y:14,fx:9,fy:14};
  Movement.advanceOnFoot(runner,0,-1,2,blocked);
  assert.equal(runner.y,12);
  Movement.advanceOnFoot(runner,1,0,3,blocked);
  assert.ok(Math.abs(runner.fx-9.34)<1e-6);
});

test('local mountain relief follows the same rock corners through a pass in all regions', () => {
  const stride=64,cells=[],walkable=new Set();
  for(let y=10;y<24;y++)for(let x=10;x<28;x++){
    if(x===19||x===20)walkable.add(y*stride+x);
    else cells.push(y*stride+x);
  }
  const geometry=region=>{
    const heights=new Map(),shades=new Set();
    let peak=0,triangles=0;
    reliefMesh(cells,stride,region,16,(a,b,c,shade)=>{
      for(const [x,y,z] of [a,b,c]){
        const key=x+','+y;
        if(heights.has(key))assert.equal(z,heights.get(key));
        heights.set(key,z);
        assert.ok(z>=0&&z<reliefStyles[region].rise);
        peak=Math.max(peak,z);
      }
      const cx=Math.floor((a[0]+b[0]+c[0])/3),cy=Math.floor((a[1]+b[1]+c[1])/3);
      assert.ok(!walkable.has(cy*stride+cx));
      assert.ok(shade>=0&&shade<8);
      shades.add(shade);
      triangles++;
    });
    assert.equal(triangles,cells.length*8);
    for(let y=10;y<=24;y++){
      assert.equal(heights.get('19,'+y),0);
      assert.equal(heights.get('21,'+y),0);
      assert.ok(!heights.has('20,'+y));
    }
    assert.ok(shades.size>2);
    return {heights,peak};
  };
  const samples=Array.from({length:8},(_,i)=>geometry(i+1));
  assert.deepEqual(samples[6],geometry(7));
  assert.ok(samples[6].peak>samples[0].peak*1.5);
  assert.ok(samples[1].peak<samples[3].peak);
});

test('small outcrops share a smooth footprint and apply the projected clearance limit',()=>{
  const stride=64,cells=[10*stride+10,10*stride+11,11*stride+10,11*stride+11,12*stride+11];
  const levels=new Set(),cut=[],limited=[];
  let triangles=0;
  reliefMesh(cells,stride,7,16,(...face)=>{
    triangles++;
    for(const [x,y,z,depth] of face.slice(0,3)){
      if(y<11)limited.push(z);
      assert.ok(z<reliefStyles[7].rise);
      levels.add(z);
      if(x===10||y===10)cut.push(z);
    }
  },(_x,y,z)=>y<11?Math.min(z,2):z);
  assert.equal(triangles,cells.length*32);
  assert.ok(levels.size>10);
  assert.ok(cut.length>0&&cut.every(z=>z===0));
  assert.ok(limited.some(z=>z>0)&&limited.every(z=>z<=2));
  assert.ok([...levels].some(z=>z>2));
});

test('relief lighting joins across patch edges and leaves a protected strip transparent',()=>{
  const a=[0,0,10,2,.3,.4],b=[32,0,11,2,.6,.4];
  const c=[32,32,12,2,.6,.9],d=[0,32,11,2,.3,.9];
  const mesh=new Float32Array([...a,...b,...c,...a,...c,...d]);
  const clip=(x,y)=>y<6||y>=10;
  const draw=(x,y,size)=>{
    const out=new Uint8ClampedArray(size*size*4);
    return paintReliefPatch(out,reliefScratch(size),mesh,[0,18],7,120,280,x,y,size,size,clip);
  };
  const full=draw(0,0,32),left=draw(0,0,16),right=draw(16,0,16);
  const pixel=(out,size,x,y)=>[...out.slice((y*size+x)*4,(y*size+x)*4+4)];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    assert.deepEqual(pixel(left,16,x,y),pixel(full,32,x,y));
    assert.deepEqual(pixel(right,16,x,y),pixel(full,32,x+16,y));
  }
  for(let y=6;y<10;y++)for(let x=0;x<32;x++)assert.equal(pixel(full,32,x,y)[3],0);
  assert.equal(pixel(full,32,14,12)[3],255);
  assert.equal(pixel(full,32,17,12)[3],255);
  assert.notDeepEqual(pixel(full,32,25,12),pixel(full,32,12,13));
});

test('finished rock patches share both border samples on the world grain lattice',()=>{
  const a=[0,0,10,.47,.3,.4],b=[32,0,11,1.3,.6,.4];
  const c=[32,32,12,2,.6,.9],d=[0,32,11,.85,.3,.9];
  const mesh=new Float32Array([...a,...b,...c,...a,...c,...d]);
  const guard=(x,y)=>y<8||y>=11;
  function draw(region,x,y,solve,detail) {
    const padded=solve+2,coarse=new Uint8ClampedArray(padded*padded*4);
    paintReliefPatch(coarse,reliefScratch(padded),mesh,[0,18],region,-392,807,
      x-1,y-1,padded,padded,guard);
    const out=new Uint8ClampedArray((detail+2)**2*4);
    return finishReliefPatch(out,coarse,region,-392,807,x,y,detail,solve,solve,guard);
  }
  for(const region of [1,7])for(const detail of [22,16]){
    const full=draw(region,0,0,32,detail*2),half=detail+2,wide=detail*2+2;
    for(let v=0;v<2;v++)for(let u=0;u<2;u++){
      const patch=draw(region,u*16,v*16,16,detail);
      // Compare interiors and all four gutters, including equal densities
      // where a gutter sample can be on the last row of the solve buffer.
      for(let y=0;y<half;y++)for(let x=0;x<half;x++){
        const at=(y*half+x)*4,ref=((y+v*detail)*wide+x+u*detail)*4;
        for(let channel=0;channel<4;channel++)assert.ok(Math.abs(patch[at+channel]-full[ref+channel])<=1);
        const sampleY=v*16+(y-.5)*16/detail;
        if(sampleY>=8&&sampleY<11)assert.equal(patch[at+3],0);
      }
    }
  }
});

test('dense relief has space for each visible patch and remains within the backing budget',()=>{
  const {pixels,gutter,archBytes,byteLimit}=reliefPatch;
  const scratch=Object.values(reliefScratch(pixels+2)).reduce((bytes,plane)=>bytes+plane.byteLength,0);
  for(const [demand,detail,maxDetail] of [[1,88],[36,88],[42,80],[49,72],[96,52],[200,36],
    [9,160,160],[13,144,160],[21,112,160]]){
    const plan=reliefCache(demand,maxDetail);
    assert.equal(plan.detail,detail);
    assert.ok(plan.capacity>=demand);
    const backing=4*(detail+2*gutter)**2;
    const total=(plan.capacity+1)*backing+scratch+4*(pixels+2)**2+archBytes;
    assert.ok(total<=byteLimit);
    assert.ok(total+backing>byteLimit);
  }
});
