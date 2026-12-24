const test = require('node:test');
const assert = require('node:assert/strict');
const { contact, frontDepth, fitCrest, indexRanges, visibleRanges } = require('../src/mountain_terrain');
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
