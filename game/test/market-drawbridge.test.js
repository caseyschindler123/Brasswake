const test = require('node:test');
const assert = require('node:assert/strict');
const Bridge = require('../src/market_drawbridge');
const Boats = require('../src/boat_routes');

const makeBridge=()=>Bridge.create(994,999,2109.22,2111.78,.68);
const access=(bridge,from,to)=>Bridge.walkClear(bridge,from,2110,to,2110,.16);

test('either bank can drain a pedestrian before the requested span lifts',()=>{
  for(const [bank,deck,otherBank] of [[993,994,999],[999,998,993]]) {
    const bridge=makeBridge();
    assert.ok(access(bridge,bank,deck));
    bridge.requested=true;
    Bridge.step(bridge,1,true,false);
    assert.equal(bridge.angle,0);
    assert.ok(!access(bridge,bank,deck));
    assert.ok(access(bridge,deck,otherBank));
    bridge.requested=true;
    Bridge.step(bridge,2,false,false);
    assert.ok(Bridge.open(bridge));
    assert.ok(!access(bridge,otherBank,deck));
  }
});

test('the bridge waits for a fractional stern and reverses for another approach',()=>{
  const bridge=makeBridge();
  const boat={hull:'riverboat',heading:0};
  const touches=(y,heading=0)=>Boats.hullTouchesBox(Boats.skiffPose({...boat,heading},996,y,null),
    bridge.west,bridge.north,bridge.east,bridge.south);
  assert.ok(touches(2106.9));
  assert.ok(touches(2113.30));
  assert.ok(!touches(2113.34));
  assert.ok(touches(2113.30,4));
  assert.ok(!touches(2106.6,4));
  Bridge.restore(bridge,true);
  Bridge.step(bridge,5,false,touches(2113.30));
  assert.ok(Bridge.open(bridge));
  Bridge.step(bridge,1,false,touches(2113.34));
  assert.ok(Bridge.open(bridge));
  Bridge.step(bridge,.7,false,false);
  const closingAngle=bridge.angle;
  assert.ok(closingAngle>0&&!Bridge.open(bridge));
  bridge.requested=true;
  Bridge.step(bridge,.2,false,false);
  assert.ok(bridge.angle>closingAngle);
  assert.ok(!access(bridge,993,994));
});

test('reconciliation clears a restored hull and an abandoned request releases the crossing',()=>{
  const bridge=makeBridge();
  for(const angle of [0,.25,Math.PI/2]) {
    bridge.angle=angle;
    bridge.requested=true;
    Bridge.restore(bridge,true);
    assert.ok(Bridge.open(bridge));
    assert.equal(bridge.requested,false);
    assert.ok(!access(bridge,993,994));
    Bridge.restore(bridge,false);
    assert.equal(bridge.angle,0);
    assert.ok(access(bridge,993,994));
  }
  bridge.requested=true;
  Bridge.step(bridge,.4,false,false);
  assert.ok(bridge.angle>0);
  Bridge.step(bridge,1,false,false);
  Bridge.step(bridge,2,false,false);
  assert.equal(bridge.angle,0);
  assert.ok(access(bridge,999,998));
});
