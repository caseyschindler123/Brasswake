const assert = require('node:assert/strict');
const {test} = require('node:test');
const Fishing = require('../src/world_expansion_fishing');
const now = 1_800_000_000_000;
const expiry = now + 32_000;
const water = (bodyId, region) => ({bodyId,region,patchReachable:true});
const lake = water('central-lake',4);
const salt = water('outer-sea',7);
const pool = water('fresh-pool:1:2',3);
function adapt(before, after, extras={}) {
  return {
    moveSurface:([x,y],r,body)=>body==='central-lake'?[x+791,y+990]:[x+10,y+20],
    legacyWaterAt:(x,y)=>before.get(x+','+y)||null,
    currentWaterAt:(x,y)=>after.get(x+','+y)||null,
    now,
    ...extras,
  };
}
function paid(uid, world, target, bodyId, region, options={}) {
  const id=world+':'+uid+':cast:1';
  const cell=target.map(x=>x-x%2);
  const candidate={id:'fish-reed-perch',tackle:'plain',massMg:214000,landingDraw:.23,find:{version:1,roll:.57,seed:7}};
  const context={access:'boat',boatId:1,bodyId,region,fid:'unchanged-fid',orderSite:'unchanged-site',
    stance:[target[0],target[1]+1],waterTile:target,saleWater:'site'};
  const book={actor:uid,world,sequence:1};
  if(options.full)book.last={id,status:'landed',endedAt:now-1000,cargoDisposition:{catch:'pending'},
    landing:{sequence:1,species:candidate.id,massMg:candidate.massMg,skill:45,tackle:candidate.tackle,
      bodyId,region,site:context.orderSite,waterTile:target,find:candidate.find,
      destination:{access:'boat',boatId:1,owner:uid,world}}};
  else book.active={id,phase:'sql',target:{x:target[0],y:target[1]},patch:{id:'unchanged-patch',cell,expires:expiry},
    context,candidate,task:{id:'sql-page',sql:'SELECT fish FROM bank'},draft:'SELECT fish',draw:.42,
    startedAt:now-9000,readyAt:now-4000,hookedAt:now-1000,elapsed:1500,skill:45};
  return {uid,fishingLayout:3,wv:4,fishingCast:book,boats:{active:1,fleet:[{id:1,owner:uid,world}]},fishd:{today:1}};
}
const options=(oldWater,newWater,extras={})=>adapt(new Map(oldWater),new Map(newWater),extras);

test('odd lake translation splits an unowned portion without granting a new cast',()=>{
  const world={fishingLayout:3,slots:[],fishingWater:{'388,578':expiry,'390,578':now-1,'192,31':expiry,'garbage':expiry}};
  const result=Fishing.migrate(world,options([['388,578',lake],['389,578',lake],['390,578',lake]],[
    ['1179,1568',lake],['1180,1568',lake],['1181,1568',lake]],{marker:'fishingLayout'}));
  assert.equal(result.ok,true);
  assert.deepEqual(world.fishingWater,{'1178,1568':expiry,'1180,1568':expiry});
  assert.equal(result.oldCells,1);
});

test('mixed old tiles retain independent water identities and a collision keeps max expiry',()=>{
  const world={wv:3,slots:[],fishingWater:{'10,10':expiry,'12,10':expiry+4000}};
  const moved={
    '10,10':[100,120],'11,11':[104,120],'12,10':[104,121],
  };
  const result=Fishing.migrate(world,options([['10,10',lake],['11,11',salt],['12,10',salt],['10,11',{...pool,patchReachable:false}]],[
    ['100,120',lake],['104,120',salt],['104,121',salt],['101,120',pool]],{
    moveSurface:point=>moved[point.join(',')],searchRadius:0,
  }));
  assert.equal(result.ok,true);
  assert.deepEqual(world.fishingWater,{'100,120':expiry,'104,120':expiry+4000});
});

test('held SQL and a full hold move exact targets separately for two actors in one world',()=>{
  const a=paid('boat-a',2,[383,575],'central-lake',4);
  const b=paid('boat-b',2,[734,16],'outer-sea',7,{full:true});
  const world={fishingLayout:3,wv:4,slots:[a,b],fishingWater:{'382,574':expiry,'734,16':expiry+1000}};
  const saved=structuredClone(world);
  const run=options([['383,575',lake],['734,16',salt]],[
    ['1174,1565',lake],['1174,1566',lake],['744,36',salt]],{
    worldId:2,marker:'fishingLayout',
    currentStanceAt:({target,stance})=>stance?.[0]===target[0]&&stance?.[1]===target[1]+1,
  });
  const result=Fishing.migrate(world,run);
  assert.equal(result.ok,true);
  assert.equal(result.converted,2);
  const translated=a.fishingCast.active, initial=saved.slots[0].fishingCast.active;
  assert.equal(translated.id,initial.id);
  assert.deepEqual(translated.candidate,initial.candidate);
  assert.deepEqual(translated.task,initial.task);
  assert.equal(translated.draft,initial.draft);
  assert.equal(translated.draw,initial.draw);
  assert.deepEqual(translated.context.waterTile,[1174,1565]);
  assert.deepEqual(translated.target,{x:1174,y:1565});
  assert.deepEqual(translated.context.stance,[1174,1566]);
  assert.deepEqual(translated.patch.cell,[1174,1564]);
  assert.deepEqual(b.fishingCast.last.landing.waterTile,[744,36]);
  assert.deepEqual(b.fishingCast.last.landing.destination,saved.slots[1].fishingCast.last.landing.destination);
  assert.deepEqual(world.fishingWater,{'1174,1564':expiry,'744,36':expiry+1000});
  world.fishingLayout=4;
  for(const row of world.slots)row.fishingLayout=4;
  const again=JSON.parse(JSON.stringify(world));
  assert.deepEqual(Fishing.migrate(again,run),{ok:true,converted:0,timers:2});
  assert.deepEqual(again,world);
});

test('an old shape with another world owner never authorizes paid coordinates',()=>{
  const stranger=paid('same-id',3,[383,575],'central-lake',4);
  const world={fishingLayout:3,slots:[stranger],fishingWater:{'382,574':expiry}};
  const status=Fishing.migrate(world,options([['383,575',lake]],[['1174,1565',lake]],{worldId:2,marker:'fishingLayout'}));
  assert.equal(status.ok,true);
  assert.equal(status.converted,0);
  assert.deepEqual(stranger.fishingCast.active.context.waterTile,[383,575]);
  assert.deepEqual(world.fishingWater,{'1174,1564':expiry});
});

test('an unresolved actionable fish stops the migration without altering either booking or timers',()=>{
  const slot=paid('still-hooked',1,[353,565],'central-lake',4);
  const world={wv:3,slots:[slot],fishingWater:{'352,564':expiry}};
  const original=structuredClone(world);
  const result=Fishing.migrate(world,options([['353,565',lake]],[
    ['1144,1555',salt],['1145,1555',pool]],{worldId:1,marker:'fishingLayout',searchRadius:1}));
  assert.equal(result.ok,false);
  assert.equal(result.unresolved[0].id,'1:still-hooked:cast:1');
  assert.deepEqual(world,original);
});

test('a water-body alias is currently eligible only inside its explicitly measured reach',()=>{
  const river=water('tallyport-river',1);
  const world={wv:3,slots:[],fishingWater:{'320,930':expiry}};
  const result=Fishing.migrate(world,options([['320,930',river],['321,930',river]],[
    ['330,950',lake],['331,950',lake]],{
    searchRadius:0,
    matchesWater:({source,destination})=>source.bodyId==='tallyport-river'&&destination[0]===330,
  }));
  assert.equal(result.ok,true);
  assert.equal(result.unknownTiles,1);
  assert.deepEqual(world.fishingWater,{'330,950':expiry});
});
