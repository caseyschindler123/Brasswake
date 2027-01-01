'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const worlds=require('../../src/character_worlds');

test('occupied legacy households wait for the fitted surface before moving anyone',()=>{
  const account=worlds.fresh();
  const [legacy,fresh]=account.worlds;
  assert.equal(fresh.watersRevision,1);
  delete legacy.watersRevision;
  legacy.slots[0]={uid:'old-angler',pos:[330,2690],wv:4};
  legacy.fishingSupply={v:1,played:20,actors:{},cells:{'330,2690':9000}};
  legacy.wv=4;
  const before=JSON.stringify(account);
  const loaded=worlds.normalize(JSON.parse(before));
  assert.equal(loaded.worlds[0].watersRevision,0);
  assert.equal(loaded.worlds[1].watersRevision,1);
  assert.deepEqual(loaded.slots[0].pos,[330,2690]);
  assert.equal(loaded.worlds[0].fishingSupply.cells['330,2690'],9000);
  assert.equal(JSON.stringify(account),before);
  assert.equal(worlds.select(loaded,1),true);
  const again=worlds.normalize(JSON.parse(JSON.stringify(loaded)));
  assert.equal(again.worlds[again.world].watersRevision,1);
  assert.equal(worlds.select(again,0),true);
  assert.equal(again.worlds[again.world].watersRevision,0);
  assert.equal(again.slots[0].uid,'old-angler');
});
test('unused households receive the new survey immediately while occupied households await validation',()=>{
  for(const value of [false,0,null,'1',{},[]]){
    const a=worlds.fresh();a.worlds[1].watersRevision=value;
    a.worlds[2].watersRevision=value;
    a.worlds[2].slots[4]={uid:'inactive',surfaceRevision:1,pos:[946,1986]};
    const saved=worlds.normalize(a);
    assert.equal(saved.worlds[1].watersRevision,1);
    assert.deepEqual(saved.worlds[1].slots,Array(5).fill(null));
    assert.equal(saved.worlds[2].watersRevision,0);
    assert.deepEqual(saved.worlds[2].slots[4].pos,[946,1986]);
    assert.equal(saved.worlds[0].watersRevision,1);
  }
});

test('an island, a discovery pocket and adjacent ordinary water never publish one combined patch',()=>{
  const cast=require('../../src/fishing_cast');
  const profile=(x,y)=>x<8||x>13||y<10||y>11?null:{
    bodyId:'outer-sea',region:1,habitat:'salt-cove',salinity:'salt',depth:'mid',openWater:true,
    ...(x<12?{islandId:'O1'}:{}),...(x<10?{discoveryId:'fish-test'}:{})
  };
  const targets=[];
  for(let y=10;y<=11;y++)for(let x=8;x<=13;x++)targets.push({...profile(x,y),x,y});
  const stamps=new Set();
  for(let t=0;t<72000;t+=6000){
    const active=cast.patches({uid:'visitor'},0,targets,profile,1800000000000+t,{});
    for(const site of active){
      stamps.add(site.x>>1);
      for(const [x,y] of site.patchTiles){
        assert.equal(profile(x,y).islandId,site.islandId);
        assert.equal(profile(x,y).discoveryId,site.discoveryId);
      }
    }
  }
  assert.equal(stamps.size,3);
});
