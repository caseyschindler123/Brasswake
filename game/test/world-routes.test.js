const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const Navigation = require('../src/navigation');
const atlas = require('../src/world_route_atlas');
const Movement = require('../src/movement');
const moduleRecord={exports:{}};
vm.runInNewContext(readFileSync(require.resolve('../src/world_routes'),'utf8'),{Navigation,module:moduleRecord});
const routes=moduleRecord.exports;
const plain=value=>JSON.parse(JSON.stringify(value));

test('woodland paths clear only free-standing scenery and leave the surrounding habitat intact',()=>{
  assert.equal(atlas.woodlandPaths.length,3);
  const m={w:12,h:2,occ:new Map([[4,{}]]),doorApproaches:new Set([5]),landmarkCells:new Set([6]),
    solid:new Uint8Array(24).fill(1),o:new Uint8Array(24).fill(2),fo:new Uint8Array(24).fill(1),
    keep:new Uint8Array(24),t:new Uint8Array(24)};
  m.o[1]=5;m.keep[2]=1;m.t[3]=4;m.o[7]=0;m.o[8]=9;m.t[9]=9;
  routes.clearWoodlandPaths(m,[[[0,0],[10,0],[10,1]]]);
  assert.deepEqual(Array.from(m.solid.keys()).filter(i=>!m.solid[i]),[0,1,10,22]);
  for(const i of [0,1,10,22])assert.equal(m.fo[i]+m.o[i],0);
  for(const path of atlas.woodlandPaths)for(let i=1;i<path.length;i++)
    assert.ok(routes.axisPath(path[i-1],path[i]));
});

test('every atlas route has an identity and a valid parent',()=>{
  assert.deepEqual(atlas.routes.map(row=>row[0]),Array.from({length:135},(_,index)=>index+1));
  const byKind={towns:0,ferry:0,site:0,camp:0};
  const targets=new Set();
  for(const [id,parent,destination,anchors] of atlas.routes){
    byKind[destination[0]]++;
    assert.ok(parent===null||parent<id);
    assert.ok(anchors.length>0);
    assert.ok(anchors.every(([x,y])=>x>0&&y>0&&x<2176&&y<3264));
    if(destination[0]==='site'){
      assert.ok(!targets.has(destination[1]));
      targets.add(destination[1]);
    }
  }
  assert.deepEqual(byKind,{towns:9,ferry:8,site:78,camp:40});
  assert.equal(atlas.routes.filter(row=>row[2][0]==='camp'&&row[2][2]).length,9);
  assert.deepEqual(atlas.northernCrossings.map(row=>row[2]),[8,9,9,120]);
  assert.deepEqual(atlas.streamCrossings.map(([id,type])=>[id,type]),
    [[2,'plank'],[4,'plank'],[18,'plank'],[19,'plank'],[21,'ford'],[54,'ford'],[61,'ford'],[91,'ford']]);
});

test('route fit traverses the supplied bridge and rejects a broken edge in either direction',()=>{
  const open=(x,y)=>x>=0&&x<11&&y>=0&&y<9&&(x!==5||y===4);
  const clear=(x,y,nx,ny)=>x===nx||y===ny||(open(nx,y)&&open(x,ny));
  const path=routes.fit(11,9,[1,2],[9,6],[[1,2],[5,4],[9,6]],open,clear);
  assert.ok(path.some(([x,y])=>x===5&&y===4));
  const precise=(x,y,nx,ny)=>clear(x,y,nx,ny)&&[.25,.5,.75,1].every(f=>
    Movement.clear(x+(nx-x)*f,y+(ny-y)*f,(a,b)=>!open(a,b)));
  assert.equal(routes.audit(path,open,precise),null);
  const broken=(x,y,nx,ny)=>precise(x,y,nx,ny)&&!(x===5&&nx===4);
  assert.equal(routes.audit(path,open,broken).reason,'blocked traversal');
  assert.equal(routes.fit(11,9,[1,2],[9,6],[],(x,y)=>open(x,y)&&x!==5,clear),null);
});

test('span requires dry banks and refuses deep or over-wide substitutes',()=>{
  const water=(x,y)=>x>=6&&x<=8&&y>=0&&y<17;
  const dry=(x,y)=>x>=0&&x<18&&y>=0&&y<17&&!water(x,y);
  const span=routes.findSpan([7,8],water,dry,3,1);
  assert.equal(span.across,true);
  assert.deepEqual(plain(span.banks),[[5,8],[9,8]]);
  assert.deepEqual(plain(span.wet),[[6,8],[7,8],[8,8]]);
  assert.equal(routes.findSpan([7,8],water,dry,2,1),null);
  assert.equal(routes.findSpan([7,8],water,(x,y)=>dry(x,y)&&x<9,3,1),null);
});

test('required crossing remains contiguous in both route directions',()=>{
  const open=(x,y)=>x>=0&&x<16&&y>=0&&y<12&&(x!==6||y===3||y===8);
  const clear=(x,y,nx,ny)=>x===nx||y===ny||(open(x,ny)&&open(nx,y));
  const fit=(a,b,survey)=>routes.fit(16,12,a,b,survey,open,clear);
  const walk=routes.axisPath([5,8],[7,8]);
  const planned=[{walk}];
  const points=[[1,3],[13,3]];
  const forward=routes.fitCrossings(points[0],points[1],points,planned,fit,open,clear);
  const reverse=routes.fitCrossings(points[1],points[0],points.slice().reverse(),planned,fit,open,clear);
  assert.equal(routes.audit(forward,open,clear),null);
  assert.equal(routes.audit(reverse,open,clear),null);
  assert.equal(routes.traverses(forward,walk),true);
  assert.equal(routes.traverses(reverse,walk),true);
  assert.equal(routes.traverses(fit(points[0],points[1],points),walk),false);
  assert.equal(routes.fitCrossings(points[0],points[1],points,planned,fit,
    (x,y)=>open(x,y)&&!(x===6&&y===8),clear),null);
});

test('fractional survey hints produce adjacent integer route cells',()=>{
  const open=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<24&&y<20;
  const clear=()=>true;
  const route=routes.fit(24,20,[1,2],[22,15],[[1,2],[12.1,5.9],[22,15]],open,clear);
  assert.ok(route.some(([x,y])=>x===12&&y===6));
  assert.equal(routes.audit(route,open,clear),null);
  assert.equal(routes.audit([[1,2],[3,2]],open,clear).reason,'gap between route cells');
});
