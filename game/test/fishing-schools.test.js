const assert=require('node:assert/strict');
const {test}=require('node:test');
const FishingSchools=require('../src/fishing_schools');
const FishingCast=require('../src/fishing_cast');
const Geography=require('../src/geography');
const PersonalBoats=require('../src/personal_boats');

const owner={uid:'school-survey'};
const now=Date.UTC(2026,11,8,18);
function aboard(x,y,hull){
  return {id:17,owner:owner.uid,world:0,hull,x:x+1,y};
}

function stamped(x,y,water,boat){
  const portion=[x-x%2,y-y%2];
  return {...water,x,y,access:'boat',waterTile:[x,y],boatId:boat.id,worldId:boat.world,
    stance:[boat.x,boat.y],patchReachable:true,patchCell:portion,patchTiles:[[x,y]],
    patchFootprint:[portion],patchId:'test-generation',patchExpires:now+1000};
}

function marine(id,habitat,hull='fishing-lugger'){
  const site=PersonalBoats.waters.find(site=>site.id===id);
  const {x,y,region}=site;
  const boat=aboard(x,y,hull);
  const water=stamped(x,y,{groundId:id,region,waterHabitat:habitat,bodyId:'outer-sea',
    salinity:'salt',depth:'deep',openWater:true},boat);
  return {water,boat};
}

test('authored shelf and bluewater registers use the occupied hull and preserve trophy precedence',()=>{
  const shelves=[
    ['west-tallyport-shelf','shelf-break'],['western-warm-shelf','warm-shelf'],
    ['offshore-rocks','cold-shelf'],['highwatch-outer-shelf','deep-slope'],
  ];
  for(const [id,habitat] of shelves){
    const {water,boat}=marine(id,habitat);
    for(const hull of ['fishing-lugger','offshore-boat']){
      assert.deepEqual(FishingSchools.at(water,{...boat,hull}),{id,kind:'shelf',generation:water.patchId});
    }
  }
  const {water,boat}=marine('western-outer-bank','outer-bank');
  assert.equal(FishingSchools.at(water,boat).kind,'shelf');
  assert.equal(FishingSchools.at(water,{...boat,hull:'offshore-boat'}).kind,'trophy');
  for(const [id,habitat] of [['western-warm-current','warm-current'],['western-canyon','canyon']]){
    const {water,boat}=marine(id,habitat,'offshore-boat');
    assert.equal(FishingSchools.at(water,boat).kind,'trophy');
    assert.equal(FishingSchools.at(water,{...boat,hull:'fishing-lugger'}),null);
  }
  assert.equal(FishingSchools.at(water,{...boat,hull:'riverboat'}),null);
  assert.equal(FishingSchools.at(water,{...boat,hull:'coastal-skiff'}),null);
});

test('the Highwatch alternate remains a bounded school on unmodified legal cold-shelf water',()=>{
  const x=1647,y=213;
  const boat=aboard(x,y,'fishing-lugger');
  const native={groundId:'water:7:137:17',region:7,waterHabitat:'cold-shelf',bodyId:'outer-sea',
    salinity:'salt',depth:'deep',openWater:true};
  const water=stamped(x,y,native,boat);
  for(const hull of ['fishing-lugger','offshore-boat']){
    assert.deepEqual(FishingSchools.at(water,{...boat,hull}),
      {id:'highwatch-outer-shelf',kind:'shelf',generation:water.patchId});
  }
  assert.equal(FishingSchools.at({...water,waterHabitat:'salt-shoal'},boat),null);
  assert.equal(FishingSchools.at(water,{...boat,hull:'riverboat'}),null);
  const other=aboard(x,y-1,boat.hull);
  assert.equal(FishingSchools.at(stamped(x,y-1,native,other),other),null);
});

test('only the funded fine tile of the occupied boat can acquire a school descriptor',()=>{
  const {water,boat}=marine('western-outer-bank','outer-bank');
  for(const change of [
    {inspectOnly:true},{access:'shore'},{worldId:2},{boatId:99},{stance:[0,0]},
    {patchId:''},{patchExpires:0},{patchReachable:false},{patchTiles:[]},{patchTiles:{}},{patchFootprint:[]},
    {waterTile:[water.x+1,water.y]},{patchCell:[water.x+2,water.y]},
    {groundId:'water:1:99:99'},{waterHabitat:'warm-current'},{bodyId:'central-lake'},
    {salinity:'brackish'},{openWater:false},{depth:'shallow'},{region:7},
  ])assert.equal(FishingSchools.at({...water,...change},boat),null,JSON.stringify(change));
  assert.equal(FishingSchools.at(water,{...boat,x:boat.x+1}),null);
  assert.equal(FishingSchools.at(water,null),null);
  const farX=water.x+12, moved=aboard(farX,water.y,boat.hull);
  assert.equal(FishingSchools.at(stamped(farX,water.y,water,moved),moved),null);
});

test('native geography gives each surveyed bend live patches with a changing portion and a stable school',()=>{
  const spec=[
    ['kell-cold-bend','Kell Inflow','cold-inflow',1310,1340,15],
    ['haverly-upper-bend','Haverly Inflow','gravel-inflow',1435,1538,15],
    ['four-fords-bend','Four Fords Outlet','river-pool',975,1788,12],
  ];
  const profile=(x,y)=>{
    const water=Geography.freshwaterAt(x,y);
    return water&&{...water,openWater:water.bank>=2,patchReachable:water.bank>=2};
  };
  for(const [id,name,habitat,cx,cy,radius] of spec){
    const candidates=[], boats=new Map();
    for(let y=cy-radius;y<=cy+radius;y++)for(let x=cx-radius;x<=cx+radius;x++){
      const water=profile(x,y);
      if(water?.name!==name||water.habitat!==habitat||!water.patchReachable)continue;
      const boat=aboard(x,y,'riverboat');
      boats.set(x+','+y,boat);
      candidates.push({...stamped(x,y,{...water,waterHabitat:habitat},boat)});
    }
    const groups=new Map();
    for(let i=0;i<5;i++){
      for(const offset of [0,36_000]){
        for(const patch of FishingCast.patches(owner,0,candidates,profile,now+72_000*i+offset,{})){
          const boat=boats.get(patch.x+','+patch.y);
          const school=FishingSchools.at(patch,boat);
          if(!school)continue;
          assert.deepEqual(school,{id,kind:'seam',generation:patch.patchId});
          assert.equal(FishingSchools.at(patch,{...boat,hull:'coastal-skiff'}),null);
          const portions=groups.get(school.generation)||new Set();
          portions.add(patch.patchCell.join(','));
          groups.set(school.generation,portions);
        }
      }
    }
    assert.ok(groups.size>1,id);
    assert.ok(new Set([...groups.values()].map(portions=>[...portions].sort().join('|'))).size>1,id);
  }
});
