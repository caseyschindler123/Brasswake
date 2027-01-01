'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {sourcePath}=require('../source.cjs');

test('Walking reuses private same-size chart surfaces and drops them on failure, loss or resize',()=>{
  const src=fs.readFileSync(sourcePath('scene_cartography'),'utf8');
  const chart={},world={w:16,h:16,cartography:chart,reg:new Uint8Array(256),blds:[]};
  const made=[];
  const mk=(width,height)=>{
    const ctx={save(){},restore(){},drawImage(){},clearRect(){},scale(){},fill(){},isContextLost(){return this.lost;}};
    const out={width,height,getContext:()=>ctx};
    made.push(out);return out;
  };
  let fail=false;
  const local=new Function('world','host','mk','localChartTerrain','Path2D','Cartography',
    src.slice(src.indexOf('function localChart('),src.indexOf('function townChart('))+';return localChart;')(
    world,{},mk,(w,[l,t,r,b],s,prior)=>{
      if(fail)throw Error('bad paint');
      return prior||mk((r-l)*s,(b-t)*s);
    },class{rect(){}},{exploredAt:()=>true});
  const open=(left,kind='miniDetail',scale=5)=>local([left,0,left+8,8],scale,[],{},0,kind);
  const first=open(0),terrain=chart.miniDetail.terrain;
  assert.equal(open(8)===first,true,'keep the same scratch image after a band crossing');
  assert.equal(chart.miniDetail.terrain,terrain);
  assert.equal(made.length,2);
  assert.notEqual(open(0,'townDetail'),open(8,'townDetail'));
  assert.equal(chart.miniDetail.image,first);
  fail=true;
  assert.throws(()=>open(0),/bad paint/);
  fail=false;
  const clean=open(8);
  assert.notEqual(clean,first);
  clean.getContext('2d').lost=true;
  assert.notEqual(open(0),clean);
  const resized=open(8,'miniDetail',6);
  assert.equal(resized.width,48);
  assert.equal(chart.miniDetail.terrain.width,48);
});

function fixture(){
  const w=768,h=133,n=w*h;
  const colour={g:'#ffffff',G:'#0a1e32',d:'#ddccaa',p:'#102030',w:'#010204',s:'#181818',df:'#123456',mt:'#aaaaaa'};
  const world={w,h,t:new Uint8Array(n).fill(3),fo:new Uint8Array(n),reg:new Uint8Array(n).fill(1),
    cartography:{},hydrology:{},blds:[],pal:[colour]};
  let allocations=0,known=false;
  const fog=[];
  const mk=(width,height)=>{
    allocations++;
    const pixels=new Uint8ClampedArray(width*height*4);
    const ctx={
      fillRect(x,y,w,h){
        assert.equal(this.fillStyle,'#000');
        fog.push([x,y,w,h]);
        for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)pixels.set([0,0,0,255],4*(j*width+i));
      },
      createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};},
      putImageData(image,x,y,sx=0,sy=0,cols=image.width,rows=image.height){
        for(let row=sy;row<sy+rows&&y+row<height;row++){
          const start=4*(row*image.width+sx);
          pixels.set(image.data.subarray(start,start+4*cols),4*((y+row)*width+x+sx));
        }
      }
    };
    return {pixels,width,height,getContext:()=>ctx};
  };
  const source=name=>fs.readFileSync(sourcePath(name),'utf8');
  const scene=new Function('world','mk','host','BoatRoutes','Cartography','blackwakeChartCell',
    "const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));\n"+
    source('scene_regional_towns')+'\n'+source('scene_cartography')+
    '\nreturn {regionalWorldMini,worldMiniImage,cartographyMap,chartPixels};')(
      world,mk,{blackwakeKnown:()=>known},{SHORE_CAST_RANGE:4},{cellSize:4},(m,x,y)=>x===20&&y===1?{tile:2,bio:0,woods:0,region:2}:null);
  const snapshot=()=>world.chartSource=scene.regionalWorldMini(world,{palette:()=>0});
  return {world,snapshot,scene,fog,allocations:()=>allocations,discover:()=>{known=true;}};
}

function pixel(image,x,y){
  const p=4*(y*image.width+x);
  return Array.from(image.pixels.subarray(p,p+4));
}

test('World chart snapshots preserve runs, clamped colors and roofs before later construction',()=>{
  const {world:m,scene,snapshot,allocations}=fixture();
  // Adjacent runs of 255, 256, and 257. The following row is uniform.
  m.t.fill(1,255,511);
  m.t.fill(0,511,m.w);
  m.blds.push({x:10,y:63,w:2,h:2,plan:{roof:[1,0,0,1]}},{x:-1,y:63,w:3,h:2},
    {x:14,y:63,w:2,h:2,blackwake:true});
  const source=snapshot();
  assert.equal(allocations(),0);
  assert.deepEqual(source.bands.map(b=>b.length>0),[true,true,true]);
  assert.deepEqual(Array.from(source.bands[0].slice(0,4),v=>(v>>>24)+1),[255,256,256,1]);
  m.t.fill(4);m.blds.length=0;
  const clip={width:1,data:new Uint8ClampedArray(8)};
  scene.chartPixels(source,clip,11,63,2);
  assert.deepEqual([...clip.data],[16,32,48,255,90,58,42,255]);
  const image=scene.worldMiniImage();
  assert.deepEqual(pixel(image,254,0),[16,32,48,255]);
  assert.deepEqual(pixel(image,255,0),[8,26,42,255]);
  assert.deepEqual(pixel(image,510,0),[8,26,42,255]);
  assert.deepEqual(pixel(image,511,0),[217,217,217,255]);
  assert.deepEqual(pixel(image,767,0),[217,217,217,255]);
  assert.deepEqual(pixel(image,0,1),[16,32,48,255]);
  assert.deepEqual(pixel(image,10,63),[90,58,42,255]);
  assert.deepEqual(pixel(image,0,64),[90,58,42,255]);
  assert.deepEqual(pixel(image,14,64),[16,32,48,255]);
  assert.deepEqual(pixel(image,m.w-1,m.h-1),[16,32,48,255]);
  assert.equal(scene.worldMiniImage(),image);
  assert.equal(allocations(),1);
});

test('Dirty chart reads stay clipped and independent from previews, ice and private discoveries',()=>{
  const {world:m,scene,snapshot,allocations,discover,fog}=fixture();
  const ice=64*m.w+259;
  m.t[ice]=4;
  snapshot();
  const mask=new Uint8Array(Math.ceil(m.w/4*Math.ceil(m.h/4)/6));
  const reveal=(x,y)=>{
    const cell=Math.floor(y/4)*(m.w/4)+Math.floor(x/4);
    mask[Math.floor(cell/6)]|=1<<(cell%6);
  };
  const map=revision=>scene.cartographyMap(mask,{},0,revision);
  const chart=map(0);
  assert.deepEqual(fog,[[0,0,m.w,64],[0,64,m.w,64],[0,128,m.w,5]]);
  assert.deepEqual(pixel(chart,259,64),[0,0,0,255]);
  const preview=scene.cartographyMap(mask,{},2,0);
  assert.notEqual(chart,preview);
  assert.equal(fog.length,3);
  assert.notEqual(pixel(preview,20,1)[0],0);
  assert.deepEqual(pixel(preview,259,64),[0,0,0,255]);
  // Begin within a run. The short final strip must not overwrite the
  // earlier reveal just below this 68-row dirty rectangle.
  reveal(259,76);reveal(20,1);map(1);
  reveal(259,4);reveal(259,68);reveal(259,64);
  assert.equal(map(2),chart);
  assert.deepEqual(pixel(chart,259,76),[16,32,48,255]);
  assert.deepEqual(pixel(chart,259,64),[1,2,4,255]);
  assert.deepEqual(pixel(chart,20,1),[221,204,170,255]);
  m.hydrology.ice=new Map([[ice,'hole']]);
  assert.deepEqual(pixel(map(2),259,64),[34,69,88,255]);
  m.hydrology.ice=new Map();
  assert.deepEqual(pixel(map(2),259,64),[1,2,4,255]);
  discover();
  assert.deepEqual(pixel(map(2),20,1),[162,138,103,255]);
  const dirty=chart.pixels.slice();
  assert.deepEqual(scene.cartographyMap(mask.slice(),{},0,2).pixels,dirty);
  assert.notEqual(pixel(scene.cartographyMap(mask,{1:true},0,2),100,55)[0],0);
  // A final, partial row of exploration groups still owns its last tile.
  mask.fill(0);
  reveal(m.w-1,m.h-1);
  assert.deepEqual(pixel(map(3),m.w-1,m.h-1),[16,32,48,255]);
  mask.fill(0);
  assert.deepEqual(pixel(map(4),m.w-1,m.h-1),[0,0,0,255]);
  assert.deepEqual(fog.at(-1),[m.w-4,m.h-1,4,1]);
  assert.equal(allocations(),2);
  assert.equal(m.mini,undefined);
});

test('Local charts use painted habitat and fitted banks before the regional fallback',()=>{
  const src=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const world=fs.readFileSync(sourcePath('scene_world'),'utf8');
  const read=new Function(world.slice(world.indexOf('const WORLD_SURFACE'),world.indexOf(';',world.indexOf('const WORLD_SURFACE'))+1)+
    src.slice(src.indexOf('const GB ='),src.indexOf('const MD ='))+
    src.slice(src.indexOf('function resolveGround('),src.indexOf('function paintGround('))+';return chartGround;')();
  const m={w:6,t:[0,0,5,5,0,5],gk:[0,0,0,4,0,13],b:[9,3,1,1,3,3],
    ecology:{palette:i=>[3,9,1,1,3,3][i],habitat:x=>['meadow','desert','meadow','coast','forest','coast'][x]}};
  assert.deepEqual(m.t.map((_,i)=>read(m,i)),['meadow','desert','meadow','beach','forest','beach']);
});
