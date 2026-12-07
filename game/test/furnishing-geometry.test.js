const test = require('node:test');
const assert = require('node:assert/strict');
const furniture = require('../src/furnishing_geometry');

test('quarter turns keep the prop contact on its named surface', () => {
  const parent = {x:8,y:12,z:2,turn:1};
  const prop = furniture.placeProp('drafting-desk',parent,'top','display-long',{x:.15,y:-.12});
  assert.deepEqual(prop,{x:8.12,y:12.15,z:2.63,turn:1});
  assert.deepEqual(furniture.contact('display-long',prop),[8.12,12.15,2.63]);
  assert.ok(furniture.surface('drafting-desk',parent,'top').outline.every(point => point[2]===prop.z));
  assert.equal(furniture.placeProp('drafting-desk',parent,'top','display-long',{x:.3,y:0}),null);
  assert.equal(furniture.placeProp('drafting-desk',parent,'top','display-long',{x:0,y:0,turn:1}),null);
  assert.equal(furniture.placeProp('drafting-desk',parent,'top','chair',{x:0,y:0}),null);
  assert.equal(furniture.placeProp('drafting-desk',parent,'upper','cup',{x:0,y:0}),null);
});

test('case backs meet the opaque interval and turn toward the aisle', () => {
  for(const [a,b,inward,axis] of [
    [[3,4],[5,4],[0,1],1], [[3,4],[3,6],[-1,0],0],
    [[3,4],[5,4],[0,-1],1], [[3,4],[3,6],[1,0],0],
  ]){
    const pose=furniture.againstWall('wall-bookcase',a,b,inward,[9,9]);
    const corners=furniture.footprint('wall-bookcase',pose);
    for(const point of corners.slice(0,2))assert.ok(Math.abs(point[axis]-a[axis])<1e-9);
    assert.equal(Math.sign(corners[3][axis]-corners[0][axis]),inward[axis]);
    assert.ok(corners.every(point => point[1-axis]>a[1-axis]&&point[1-axis]<b[1-axis]));
  }
  assert.equal(furniture.againstWall('wall-bookcase',[0,0],[.72,0],[0,1],[0,0]),null);
});

test('the expanded navigation chart and compass both fit the drafting top', () => {
  const pose={x:0,y:0,turn:0};
  const chart=furniture.placeProp('drafting-desk',pose,'top','navigation-chart',{x:-.21,y:0});
  const compass=furniture.placeProp('drafting-desk',pose,'top','desk-compass',{x:.48,y:-.13});
  assert.ok(chart&&compass);
  assert.equal(chart.z,compass.z);
  const edges=id=>furniture.footprint(id,id==='navigation-chart'?chart:compass).map(([x])=>x);
  assert.ok(Math.max(...edges('navigation-chart'))<Math.min(...edges('desk-compass')));
});
