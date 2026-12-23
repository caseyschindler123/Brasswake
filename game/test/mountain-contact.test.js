const test = require('node:test');
const assert = require('node:assert/strict');
const { contact, frontDepth, indexRanges, visibleRanges } = require('../src/mountain_terrain');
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
