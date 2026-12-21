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
  for(const {region} of Object.values(Ecology.routes)){
    for(const entry of Field.populate(Farm.create(),region,()=>null,()=>0,()=>{},()=>[5,5]))
      if(Ecology.species(entry.crop)?.legend?.art)found.add(entry.crop);
  }
  assert.equal(new Set(Ecology.entries.map(row=>row.id)).size,Ecology.entries.length);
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
  assert.equal(req.label,'Forage Oyster');
  assert.deepEqual(req.range,[9,14]);
  assert.equal(Field.resolve(f,actor,req,1,0,()=>{}).progress.samples,14);
  const loaded=Farm.normalize(JSON.parse(JSON.stringify(f)));
  assert.equal(Field.resolve(loaded,actor,req,1,0,()=>{}),null);
  assert.equal(actor.farmGoods['specimen:fungus-oyster'],14);
});

test('relocation preserves a live patch and an empty patch deadline across serialization',()=>{
  const f=Farm.create();
  f.time=Farm.day-5;
  const liveKey='ecology:h:fungus:0', emptyKey='ecology:h:fungus:1';
  const old={kind:'farmplant',farmKey:liveKey,life:Farm.nextId(f),pos:[316,929]};
  f.patches[liveKey]={id:'fungus-oyster',pos:old.pos,life:old.life};
  f.patches[emptyKey]={pos:[318,930],at:Farm.day+5};
  const next={[liveKey]:[349,900],[emptyKey]:[350,900]};
  const place=(region,key,previous)=>next[key]||previous||null;
  const visible=farm=>Field.populate(farm,1,()=>null,()=>0,()=>{},place);
  const [moved]=visible(f);
  assert.deepEqual(moved.pos,next[liveKey]);
  assert.equal(moved.life,old.life);
  assert.deepEqual(f.patches[emptyKey],{pos:next[emptyKey],at:Farm.day+5});
  const actor={uid:'founder',sk:{harvesting:100},farmGoods:{}};
  const request=entity=>Field.taskRequest(f,actor,'harvest',{view:'wild',entity});
  assert.equal(request(old),'This plant is no longer ready.');
  const req=request(moved);
  assert.ok(Field.resolve(f,actor,req,1,.5,()=>{}));
  assert.equal(Field.resolve(f,actor,req,1,.5,()=>{}),null);
  const loaded=Farm.normalize(JSON.parse(JSON.stringify(f)));
  Farm.advance(loaded,7);
  assert.equal(visible(loaded).some(e=>e.farmKey===emptyKey),false);
  Farm.advance(loaded,3);
  assert.ok(visible(loaded).some(e=>e.farmKey===emptyKey&&e.life>old.life));
  assert.equal(loaded.patches[liveKey].at,Farm.day-5+6*Farm.minute);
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

test('every world specimen and crop stage has its own painted atlas cell',async()=>{
  const atlas=fs.readFileSync(require.resolve('../src/artfarmplants'),'utf8');
  const source=fs.readFileSync(require.resolve('../src/farm_art'),'utf8');
  const document={createElement(){
    const draws=[];
    return {draws,getContext:()=>({drawImage:(...args)=>draws.push(args)})};
  }};
  const art=vm.runInNewContext(atlas+'\n'+source+'\nFarmArt',{document,Farm});
  const sheet={};
  assert.equal(await art.preload(()=>({p:Promise.resolve(true),im:sheet})),true);
  const unique=new Set();
  const check=(id,stage)=>{
    const image=art.render(id,stage);
    assert.ok(image,id);
    assert.equal(image,art.render(id,stage));
    assert.equal(image.draws.length,1);
    const [source,x,y,width,height]=image.draws[0];
    assert.equal(source,sheet);
    assert.equal(width,96);
    assert.equal(height,96);
    unique.add(x+','+y);
  };
  for(const row of Ecology.land.filter(row=>!row.legend?.art&&row.use!=='Vision'))check(row.id);
  for(const id of Object.keys(Farm.crops)){
    for(const [expected,progress] of [0,.34,.67,1].entries()){
      const stage=art.stage({id,elapsed:Farm.crops[id].time*Farm.minute*progress});
      assert.equal(stage,expected,id);
      check(id,stage);
    }
    assert.equal(art.render(id),art.render(id,3));
  }
  assert.equal(unique.size,80);
  assert.equal(art.render('missing-plant'),null);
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
