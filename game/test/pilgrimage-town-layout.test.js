const test = require('node:test');
const assert = require('node:assert/strict');
const plan = require('../src/pilgrimage_town_plan');
const grounds = require('../src/pilgrimage_competition_grounds');

test('relocated lots keep unique addresses and avoid each other and all eight stadium parcels', () => {
  assert.equal(plan.moves.length, 26);
  const seen = new Set(), totals = Array(8).fill(0);
  for (const [r,x,y,u,v,w,h] of plan.moves) {
    totals[r-1]++;
    assert.deepEqual(plan.destination(r,x,y), [u,v]);
    const p = grounds.surveyed(r).parcel;
    assert.ok(u+w<=p.x || p.x+p.w<=u || v+h<=p.y || p.y+p.h<=v, 'lot overlaps stadium '+r);
    for (let a=u;a<u+w;a++) for (let b=v;b<v+h;b++) {
      const key = a+','+b;
      assert.ok(!seen.has(key), 'two new lots on '+key);
      seen.add(key);
    }
  }
  assert.deepEqual(totals,[10,1,1,0,4,4,3,3]);
});

test('eight signed walks join the public approach and continue down a clear aisle into the ring', () => {
  for (let r=1;r<=8;r++) {
    const pitch = grounds.surveyed(r);
    const {approach,entrance,direction:[dx,dy],gate,board,bounds,parcel} = pitch;
    const route = [];
    plan.walk(plan.streets[r][0],(x,y)=>route.push([x,y]));
    assert.deepEqual(route.at(-1), approach);
    assert.deepEqual([gate[0]+dx,gate[1]+dy], approach);
    assert.ok(pitch.contains(...entrance));
    assert.ok(!pitch.contains(...pitch.railView));
    const [u,v]=pitch.watchView;
    assert.ok(u>=parcel.x&&u<parcel.x+parcel.w&&v>=parcel.y&&v<parcel.y+parcel.h);
    assert.ok(!pitch.contains(u,v)&&!pitch.solid(u,v));
    assert.ok(pitch.contains(u-dx,v-dy),'watch beside the rail in region '+r);
    assert.ok(Math.hypot(u-pitch.railView[0],v-pitch.railView[1])>=3);
    assert.ok(!pitch.solid(...board));
    assert.equal(Math.abs(board[0]-gate[0])+Math.abs(board[1]-gate[1]),1);
    const length = Math.abs(entrance[0]-gate[0])+Math.abs(entrance[1]-gate[1]);
    assert.ok(length>0 && length<Math.max(parcel.w,parcel.h));
    for (let n=0;n<=length;n++) {
      const x=gate[0]-dx*n,y=gate[1]-dy*n;
      assert.ok(!pitch.solid(x,y),'aisle '+r);
      if (n===length) assert.deepEqual([x,y],entrance);
    }
    for (const point of pitch.covers) assert.ok(pitch.solid(...point));
    for (const point of pitch.starts) assert.ok(pitch.contains(...point)&&!pitch.solid(...point));
    for (const stand of pitch.stands) {
      if (stand.edge==='corner') continue;
      const north=stand.edge==='north';
      for (let j=stand.from;j<=stand.to;j++) for (let k=1;k<=stand.rows;k++)
        assert.ok(pitch.solid(north?j:bounds.left-k,north?bounds.top-k:j),'stand '+r);
    }
  }
});
