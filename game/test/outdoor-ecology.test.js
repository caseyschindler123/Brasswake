const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');
const Ecology=require('../src/outdoor_ecology');
const Farm=require('../src/farm');
const Field=require('../src/farm_field');
const {FISH,FISHNEED}=require('../src/quests');

test('all species have a nonzero outcome in their assigned tables',()=>{
  const found=new Set();
  for(const [ground,{region}] of Object.entries(Ecology.routes)){
    for(let index=0;index<4;index++){
      const band=index===3?2:index===2?1:0;
      for(const substitute of [0,.99])for(let i=0;i<48;i++){
        found.add(Ecology.catchForGrade(region,ground,band,index,substitute,(i+.5)/48).id);
      }
    }
    for(const category of ['fungus','plant'])for(const roll of [.3,.8,.96,.985]){
      for(let i=0;i<48;i++){
        const row=Ecology.patchSpecies(ground,category,0,false,roll,(i+.5)/48);
        if(row)found.add(row.id);
      }
    }
  }
  assert.equal(Ecology.entries.length,112);
  assert.equal(new Set(Ecology.entries.map(row=>row.id)).size,112);
  assert.deepEqual(Ecology.fish.filter(row=>row.native).map(row=>row.name),FISH.flat());
  for(const crop of Ecology.entries.filter(row=>row.native&&row.category==='plant')){
    assert.equal(crop.gate,Farm.crops[crop.key].gate);
    found.add(crop.id);
  }
  assert.deepEqual(Ecology.entries.filter(row=>!found.has(row.id)),[]);
  assert.equal(Ecology.species('fungus-liberty-cap').band,2);
  assert.equal(Ecology.species('fish-tench').gate,20);
  assert.equal(Ecology.patchSpecies('b','fungus',0,false,.8,0)?.id==='fungus-liberty-cap',false);
});

test('one named wild life settles once across save and reload',()=>{
  const actor={uid:'founder',sk:{harvesting:100},farmGoods:{}};
  const f=Farm.create();
  const entities=Field.populate(f,1,()=>null,()=>0,()=>{},()=>[316,934]);
  const early=entities.filter(e=>e.ecologyGround==='h');
  assert.deepEqual(early.map(e=>e.crop),[
    'fungus-oyster','fungus-shaggy-inkcap','plant-blackberry','plant-sorrel',
  ]);
  const entity=early[0];
  const req=Field.taskRequest(f,actor,'harvest',{view:'wild',entity});
  assert.equal(Field.resolve(f,actor,req,1,0,()=>{}).progress.samples,1);
  const loaded=Farm.normalize(JSON.parse(JSON.stringify(f)));
  assert.equal(Field.resolve(loaded,actor,req,1,0,()=>{}),null);
  assert.equal(actor.farmGoods['specimen:fungus-oyster'],1);
});

test('studies cannot move to another character through shared stock',()=>{
  for(const id of ['fungus-wavy-cap','fungus-liberty-cap']){
    const key=Ecology.specimen(id), own={[key]:1}, other={};
    assert.equal(Farm.transfer(own,other,key,1),false);
    const f=Farm.create();
    f.chests.home={[key]:1};
    f.stands[1]={...Farm.stand(),listings:{[key]:{...Farm.shelf(),stock:1,price:4}}};
    const reload=Farm.normalize(JSON.parse(JSON.stringify(f)));
    assert.equal(reload.chests.home[key],undefined);
    assert.equal(reload.stands[1].listings[key],undefined);
    assert.equal(Farm.stack(own)[key],1);
    assert.equal(other[key],undefined);
  }
});

test('trade specimens have one shared daily buyer across stands, reprice and reload',()=>{
  const key='specimen:plant-juniper', f=Farm.create();
  for(const region of [1,2])f.stands[region]={...Farm.stand(),paid:4*Farm.day,
    listings:{[key]:{...Farm.shelf(),price:4,stock:3,progress:region===1?.75:.5}}};
  Farm.advance(f,Farm.day/2);
  assert.equal(f.gold,4);
  const saved=Farm.normalize(JSON.parse(JSON.stringify(f)));
  const other=saved.stands[2].listings[key];
  other.price=3;
  other.stock-=1; // Withdrawal cannot reset household demand.
  Farm.advance(saved,Farm.day/2-1);
  assert.equal(saved.gold,4);
  Farm.advance(saved,Farm.day/2+1);
  assert.equal(saved.gold,7);
});

test('habitat substitutions respect inland, salt, shore and occupied offshore water',()=>{
  const ground=(region,habitat,access='shore')=>Ecology.fishingGround({region,habitat,access},{});
  assert.equal(ground(1,'inland'),'l');
  assert.equal(ground(1,'salt-harbor'),'p');
  assert.equal(ground(2,'inland'),'b');
  assert.equal(ground(2,'reed-cove'),'i');
  assert.equal(ground(3,'coast'),null);
  assert.equal(ground(4,'inland'),'f');
  assert.equal(ground(5,'coast'),null);
  assert.equal(ground(5,'black-sand-islet','boat'),'r');
  assert.equal(ground(6,'inland'),'q');
  assert.equal(ground(7,'coast','boat'),null);
  assert.equal(ground(7,'highwatch-outer-shelf'),null);
  assert.equal(ground(7,'highwatch-outer-shelf','boat'),'d');
  assert.equal(Ecology.catchForGrade(5,null,0,0,0,0).name,'Ash Loach');
  assert.equal(Ecology.catchForGrade(5,'k',0,0,0,0).name,'Ash Loach');
});

test('only a named Cinderwick marker at the canonical tile sets regional catch and quota',()=>{
  const sites=[{id:'f5-8',kind:'fish',r:5,x:151,y:425}];
  const raw={region:8,habitat:'coast',waterTile:[151,425],access:'shore'};
  const context=Ecology.regionalWater(raw,{fid:'f5-8'},sites);
  assert.equal(context.region,5);
  assert.equal(Ecology.quota(context,{fid:'f5-8'},sites),'f5-8');
  const elsewhere=Ecology.regionalWater({...raw,waterTile:[152,425]},{fid:'f5-8'},sites);
  assert.equal(elsewhere.region,8);
  assert.equal(Ecology.quota(elsewhere,{fid:'f5-8'},sites),undefined);
});

test('named and discovery casts consume only canonical legacy allowances',()=>{
  const sites=Array.from({length:9},(_,i)=>({id:'f1-'+i,kind:'fish',r:1,x:i,y:1}));
  const cast={region:1,habitat:'pier-skerry',waterTile:[3,5],access:'shore'};
  assert.equal(Ecology.quota(cast,{fid:'fake'},sites),'f1-2');
  assert.equal(Ecology.quota({...cast,waterTile:[4,5],access:'boat'}, {},sites),'f1-2');
  assert.equal(Ecology.quota({...cast,waterTile:[8,1]},{fid:'f1-8'},sites),'f1-8');
  assert.equal(Ecology.quota({...cast,waterTile:[8,1]},{fid:'f1-7'},sites),'f1-2');
});

test('every new field specimen has a cached silhouette and starter families have distinct geometry',()=>{
  const source=fs.readFileSync(require.resolve('../src/farm_art'),'utf8');
  const document={createElement(){
    const strokes=[];
    const graphics=new Proxy({}, {get:(_target,key)=>(...args)=>strokes.push([key,...args])});
    return {strokes,getContext:()=>graphics};
  }};
  const art=vm.runInNewContext(source+'\nFarmArt',{document,Farm,OutdoorEcology:Ecology});
  for(const row of Ecology.land){
    const image=art.render(row.id);
    assert.ok(image?.strokes.length>10,row.id);
    assert.equal(image,art.render(row.id));
  }
  const visible=['fungus-oyster','fungus-shaggy-inkcap','plant-blackberry','plant-sea-lettuce'];
  assert.equal(new Set(visible.map(id=>JSON.stringify(art.render(id).strokes))).size,visible.length);
});

test('untouched legacy farm data does not acquire ecology ledgers',()=>{
  const farm=Farm.create();
  Farm.advance(farm,8*Farm.minute);
  assert.equal(Object.hasOwn(farm,'ecologySales'),false);
  assert.equal(Object.hasOwn(farm,'ecologyFieldAwards'),false);
  const empty=Farm.normalize({...farm,ecologySales:{day:0,sold:{}},ecologyFieldAwards:{}});
  assert.deepEqual(empty,farm);
});

test('new field settlements share a region award window and keep novice stock on return',()=>{
  const f=Farm.create();
  assert.equal(Ecology.claimFieldXP(f,1),true);
  const saved=Farm.normalize(JSON.parse(JSON.stringify(f)));
  assert.equal(Ecology.claimFieldXP(saved,1),false);
  assert.equal(Ecology.claimFieldXP(saved,2),true);
  saved.time=6*Farm.minute;
  assert.equal(Ecology.claimFieldXP(saved,1),true);
  for(const route of ['h','c'])for(const category of ['plant','fungus']){
    assert.equal(Ecology.patchSpecies(route,category,0,false,.999,.999).gate,0);
  }
});

test('new fish cannot increase food, cash or treasure per successful outcome grade',()=>{
  const health={Fish:12,'Fine fish':26,'Marsh pike':26,Cook:6};
  for(const [ground,{region}] of Object.entries(Ecology.routes))for(let index=0;index<4;index++){
    const band=index===3?2:index===2?1:0;
    const old=Ecology.catchForGrade(region,ground,band,index,.9,0);
    const cash=row=>row.use==='Collector'?34*region:row.use==='Trade'?4:0;
    for(let i=0;i<48;i++){
      const row=Ecology.catchForGrade(region,ground,band,index,0,(i+.5)/48);
      assert.ok((health[row.use]||0)<=(health[old.use]||0),row.id);
      assert.ok(cash(row)<=cash(old),row.id);
    }
  }
  assert.equal(Ecology.fishingIndex(0,120,.1,FISHNEED),0);
  assert.equal(Ecology.fishingIndex(1,19,.3,FISHNEED),0);
  assert.equal(Ecology.fishingIndex(1,20,.3,FISHNEED),2);
  assert.equal(Ecology.fishingIndex(1,44,.1,FISHNEED),2);
  assert.equal(Ecology.fishingIndex(1,45,.1,FISHNEED),3);
  assert.equal(Ecology.fishingIndex(1,120,.1,FISHNEED),3);
  assert.equal(Ecology.fishingIndex(2,70,.1,FISHNEED),-1);
});
