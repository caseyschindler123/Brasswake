const test = require('node:test');
const assert = require('node:assert/strict');
const Farm = require('../src/farm');
const Field = require('../src/farm_field');
const Ecology = require('../src/outdoor_ecology');
const Forage = require('../src/wild_forage');
const Vision = require('../src/mushroom_effects');
const View = require('../src/mushroom_view');

test('a wild harvest quotes one stable band and can retry after capacity rejection', () => {
  const farm=Farm.create();
  const actor={sk:{harvesting:90},farmGoods:{'crop:oats':99}};
  const key='ecology:q:fungus:0';
  const id='fungus-dreamveil';
  farm.patches[key]={id,pos:[9,9],life:31,size:'large'};
  const page={view:'wild',entity:{farmKey:key,life:31}};
  const request=Field.taskRequest(farm,actor,'harvest',page);
  assert.deepEqual(request.range,[5,6]);
  let gains=0;
  const resolve=(f,context)=>Field.resolve(f,actor,request,1,0,()=>gains++,null,context);
  assert.equal(resolve(farm),null);
  assert.equal(gains,0);
  assert.equal(farm.patches[key].life,31);
  assert.equal(Field.taskRequest(farm,actor,'harvest',page,null,{swimming:true}),'Reach dry footing before foraging.');
  actor.farmGoods={};
  const loaded=Farm.normalize(JSON.parse(JSON.stringify(farm)));
  assert.equal(resolve(loaded).progress.samples,6);
  assert.equal(actor.farmGoods[Ecology.specimen(id)],6);
  assert.equal(resolve(loaded),null);
  assert.equal(gains,1);
});

test('winter availability is sparse and deterministic for cold outdoor habitats', () => {
  const keys=Array.from({length:200},(_,i)=>'patch:'+i);
  const winter={year:2,season:'winter'};
  const viable=Forage.winterKeys(keys,7,winter);
  assert.equal(viable.size,50);
  assert.deepEqual(Forage.winterKeys(keys,7,{...winter,day:9}),viable);
  assert.notDeepEqual(Forage.winterKeys(keys,7,{...winter,year:3}),viable);
  assert.equal(Forage.winterKeys(keys,5,winter),null);
  assert.deepEqual(Forage.range('wild',{id:'fungus-wavy-cap',size:'large'},Ecology.species('fungus-wavy-cap')),[1,1]);
});

test('cave patches use distinct local identities and conserve inventory and depletion on reload', () => {
  const farm=Farm.create();
  const cave={id:'bed',caveId:'test-cave-a',region:6,category:'fungus',x:3,y:5};
  const [first,second]=Field.populateCaveForage(farm,[cave,{...cave,caveId:'test-cave-b'}]);
  assert.notEqual(first.farmKey,second.farmKey);
  assert.notEqual(first.life,second.life);
  const actor={sk:{harvesting:100},farmGoods:{}};
  const req=Field.taskRequest(farm,actor,'harvest',{view:'wild',entity:first});
  const outcome=Field.resolve(farm,actor,req,1,0,()=>{});
  assert.ok(outcome.progress.samples>=1);
  const persisted=Farm.normalize(JSON.parse(JSON.stringify(farm)));
  assert.equal(Field.populateCaveForage(persisted,[cave]).length,0);
  persisted.time+=6*Farm.minute;
  const [renewed]=Field.populateCaveForage(persisted,[cave]);
  assert.equal(renewed.farmKey,first.farmKey);
  assert.notEqual(renewed.life,first.life);
});

test('visions are personal, reject stacking, preserve mastery and store exact legacy remainders', () => {
  const actor={ecologyMastery:{actor:'actor'},ecologyStudyUntil:84200};
  assert.equal(Vision.migrate(actor,4200),true);
  assert.equal(Vision.active(actor).remainingMs,80000);
  assert.equal(Vision.active(actor).source,'legacy-study');
  assert.equal(Vision.start(actor,'ghostcap',4200),false);
  assert.equal(Vision.advance(actor,17500),false);
  const loaded=JSON.parse(JSON.stringify(actor));
  assert.equal(Vision.migrate(loaded,99999999),false);
  assert.equal(Vision.active(loaded).remainingMs,62500);
  assert.equal(Vision.active({}),null);
  assert.equal(Vision.advance(loaded,62500),true);
  assert.deepEqual(loaded.ecologyMastery,{actor:'actor'});
  assert.equal(Vision.start(loaded,'dreamveil',99999999),true);
  assert.equal(Vision.active(loaded).remainingMs,1800000);
  assert.equal(Vision.experienced(loaded,'white-stag-bell'),true);
  assert.equal(Vision.identified(loaded,'dreamveil'),false);
});

test('identification needs a carried specimen and leaves it available for use', () => {
  const key='specimen:fungus-dreamveil';
  const actor={farmGoods:{}};
  assert.equal(Vision.identify(actor,key),false);
  actor.farmGoods[key]=1;
  assert.equal(Vision.identify(actor,key),true);
  assert.equal(Vision.identified(actor,'dreamveil'),true);
  assert.equal(actor.farmGoods[key],1);
  assert.equal(Vision.active(actor),null);
  assert.equal(Vision.experienced(actor,'white-stag-bell'),false);
});

test('every new fungus has a distinct cached world silhouette and habitats inside and outside Kell', () => {
  const commands=['beginPath','ellipse','fill','moveTo','quadraticCurveTo','lineTo','fillRect'];
  global.document={createElement:()=>{
    const calls=[];
    return {calls,getContext:()=>Object.fromEntries(commands.map(name=>[name,(...args)=>calls.push([name,args])]))};
  }};
  try {
    const variants=Ecology.land.filter(row=>row.use==='Vision');
    assert.equal(variants.length,4);
    const images=new Set();
    for(const row of variants){
      assert.ok(row.regions.includes(6)&&row.regions.length>1,row.id);
      const image=View.specimen(row.id);
      assert.ok(image?.calls.length>10,row.id);
      assert.equal(View.specimen(row.id),image);
      images.add(JSON.stringify(image.calls));
    }
    assert.equal(images.size,variants.length);
  } finally {delete global.document;}
});

test('Kell doubles the starting outdoor spawn allocation per species without changing dose yields', () => {
  const variants=Ecology.land.filter(row=>row.use==='Vision');
  for(const row of variants){
    const outside=row.grounds.find(ground=>ground!=='q');
    const count=ground=>{
      let found=0;
      for(let i=0;i<1000;i++){
        const roll=.94+(i+.5)/1000*.05;
        for(let j=0;j<100;j++){
          if(Ecology.patchSpecies(ground,'fungus',1,false,roll,(j+.5)/100)?.id===row.id)found++;
        }
      }
      return found;
    };
    const local=count('q'), elsewhere=count(outside);
    assert.ok(local>0&&elsewhere>0,row.id);
    // Aldermoot reserves part of the rare band for existing Wavy Cap rolls.
    assert.ok(Math.abs(local/elsewhere-2)<.2,row.id+': '+local+'/'+elsewhere);
  }
});
