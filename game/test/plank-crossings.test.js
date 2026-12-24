const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const Geography=require('../src/geography');
const WorldRoutes=require('../src/world_routes');
const atlas=require('../src/world_route_atlas');

// Run the scene's route and grade passes on sparse patches of the real water
// survey, without constructing the towns, the regional flights or the fleet.
const decks=[[2,1035,1039,2088,4],[4,1452,1456,1449,6],[18,1027,1029,2106,2],[19,1497,1499,1203,2]];
const [w,h]=Geography.size;
const at=(x,y)=>y*w+x;
const context=vm.createContext({WorldRoutes,Geography,RegionalWalks:[null],
  WorldRouteAtlas:{streamCrossings:atlas.streamCrossings.filter(([,type])=>type==='plank'),northernCrossings:[]}});
for(const file of ['scene_routes','scene_regional_grade'])
  vm.runInContext(readFileSync(require.resolve('../src/'+file),'utf8'),context);

function surface(){
  const m={w,h,solid:{},t:{},keep:{},o:{},fo:{},surface:{},freshwater:new Set(),
    bridgeWater:new Map(),occ:new Map(),raisedBridges:[],blds:[]};
  for(const [,west,east,north] of decks)
    for(let y=north-4;y<=north+6;y++)for(let x=west-2;x<=east+3;x++){
      if(!Geography.freshwaterAt(x,y))continue;
      const i=at(x,y);
      m.freshwater.add(i);
      m.solid[i]=1;
      m.t[i]=4;
    }
  return m;
}

test('four short decks join dry approaches in both lanes, with side rails and open water below',()=>{
  const m=surface();
  // The integrated world has a loose rock at the inside of the Kell bend.
  const rock=at(1501,1200);
  m.t[rock]=0;
  m.o[rock]=5;
  m.solid[rock]=1;
  context.surveyedRoadCrossings(m);
  context.applyRegionalGround(m);
  assert.equal(m.surveyCrossingFailures.length,0);
  assert.equal(m.surveyRoadCrossings.length,4);
  const clear=(...args)=>context.regionalGradeClear(m,...args);
  const open=(x,y)=>!m.solid[at(x,y)]&&[2,6].includes(m.t[at(x,y)]);
  for(const [id,west,east,north,water] of decks){
    const crossing=m.surveyRoadCrossings.find(c=>c.route===id);
    assert.equal(crossing.wet.length,water);
    assert.equal(WorldRoutes.audit(crossing.walk,open,clear),null);
    for(const y of [north,north+1]){
      const path=WorldRoutes.axisPath([west-1,y],[east+1,y]);
      assert.equal(WorldRoutes.audit(path,open,clear),null);
      for(const x of [west-1,west,east,east+1])assert.ok(!m.freshwater.has(at(x,y)));
      assert.equal(context.regionalElevation(m,west-.5,y),0);
      assert.equal(context.regionalElevation(m,east+.5,y),0);
      assert.ok(context.regionalElevation(m,west+1,y)>0);
      for(let x=west;x<=east;x++){
        const i=at(x,y),outside=y===north?y-1:y+1;
        assert.ok(m.regionalDecks.has(i));
        assert.equal(m.regionalWaterUnder.has(i),m.freshwater.has(i));
        if(m.freshwater.has(i))assert.equal(m.bridgeWater.get(i),0);
        assert.ok(clear(x,north,x,north+1));
        assert.ok(!clear(x,y,x,outside)&&!clear(x,outside,x,y));
      }
    }
  }
  assert.equal(m.t[at(1453,1452)],4,'the replaced pool bend remains a stream');
  assert.equal(m.t[at(1501,1201)],2,'east trail reaches the bend south of Kell');
  assert.equal(WorldRoutes.audit([[1500,1203],[1500,1202],[1500,1201],[1501,1201],[1502,1201],[1502,1200]],
    open,clear),null,'the trail skirts the rock on dry terrain');
  assert.deepEqual([m.t[rock],m.o[rock],m.solid[rock]],[0,5,1]);
});

test('a blocked second landing rejects the entire span before any stream tile changes',()=>{
  const m=surface();
  m.occ.set(at(1029,2106),{kind:'counter'});
  context.surveyedRoadCrossings(m);
  assert.ok(m.surveyCrossingFailures.some(c=>c.id===18));
  for(const row of [2106,2107]){
    assert.equal(m.t[at(1028,row)],4);
    assert.ok(!m.bridgeWater.has(at(1028,row)));
  }
});
