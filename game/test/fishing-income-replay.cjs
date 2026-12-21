'use strict';

// Independent fixed-rank fishing replay. Run with Node 24. The public fixture
// stores generated cast profiles and route lengths without coordinates.
// Cast reservation, settlement, catch stock and buyer charges use game rules.
// Travel, route choices, SQL success and hook timing are modeled inputs.
const assert=require('node:assert/strict');
const C=require('../src/fishing_catalog');
const Cast=require('../src/fishing_cast');
const Records=require('../src/fishing_records');
const Supply=global.FishingSupply=require('../src/fishing_supply');
global.FishingSeasons=require('../src/fishing_seasons');
const Market=require('../src/regional_markets');
const Calendar=require('../src/world_calendar');
const Tackle=require('../src/fishing_tackle');
const Boats=require('../src/personal_boats');
const {gradedOdds}=require('../src/battle_rules');

const rngOf=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const med=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const seeds=process.env.FISH_INCOME_SEEDS?.split(',').map(Number) ?? [73129,90191,30299];
const spec=['spring','summer','autumn','winter'];
const fixture='./fixtures/fishing-income-public.json';
const {shore,offshore,ice,approaches}=require(fixture);
const bank=region=>shore[region].filter(w=>w.id!=='f1-pier').flatMap(w=>{
  const leg=approaches[region]?.find(a=>a.id===w.id);
  return Number.isFinite(leg?.route)?[{...w,approach:leg.route,neighbours:leg.nearby,access:'shore',water:'site',quota:w.quota??w.id}]:[];
});
const frozen=ice.map(id=>({id,quota:'f7-0',region:7,waterHabitat:'north-lake',depth:'deep',bodyId:id,access:'shore',water:'site',ice:true,approach:240}));
const openSea=offshore[1].map(w=>({...w,access:'boat',water:'pooled'}));
const cases=[
  {name:'starter-bank',rank:0,gear:'starter-pole',lure:'plain',region:1,bank:1},
  {name:'developing-bank',rank:35,gear:'ash-pole',lure:'plain',region:1,bank:1,grounds:['f1-0','f1-3','f1-7']},
  {name:'journeyman-bank',rank:55,gear:'hickory-pole',lure:'plain',region:4,bank:4,grounds:['f4-1','f4-4','f4-5','f4-6']},
  {name:'expert-ice-and-bank',rank:80,gear:'ironwood-pole',lure:'plain',region:7,bank:7,ice:true,grounds:['f7-3','f7-5','f7-7','f7-8']},
  {name:'master-offshore',rank:95,gear:'shelf-pole',lure:'plain',region:1,bank:1,boat:true},
  {name:'grandmaster-offshore',rank:110,gear:'storm-pole',lure:'plain',region:1,bank:1,boat:true},
];
const DEFAULTS={year:60, sql:Number(process.env.FISH_INCOME_SQL_SECONDS ?? 20),
  correct:Number(process.env.FISH_INCOME_SQL_ACCURACY ?? .9)};
assert(Number.isFinite(DEFAULTS.sql)&&DEFAULTS.sql>0&&DEFAULTS.correct>=0&&DEFAULTS.correct<=1);
function run(policy,seed,variant,play=DEFAULTS){
  const {rank,gear,lure,region}=policy;
  const random=rngOf(seed), actor={uid:'public-income-replay',gold:0,fishd:{}}, world={};
  const market=Market.fresh(), clock=Calendar.fresh(seed), planned=play.year*3600000;
  let age=0, marketMs=0, cursor=0, totalCost=0, shortage=0, previous=null;
  const origins=new Map(), realized={dawn:0,day:0,dusk:0,night:0,run:0};
  const stats=Object.fromEntries(spec.map(season=>[season,{ms:0,gold:0,cost:0,cast:0,bite:0,land:0,sold:0,refusals:0,ice:0,sea:0,dawn:0,night:0,run:0}]));
  const snapshot=()=>({...Calendar.snapshot(clock),seed:clock.seed});
  const current=()=>stats[snapshot().season];
  const now=()=>1_000_000+age;
  const pole=Tackle.get(gear), rig=C.tackle(lure), boat=Boats.classOf('offshore-boat');
  const initial=pole.price+(policy.boat?boat.price:0)+(policy.ice?35:0)+rig.price;
  function elapsed(ms, kind){
    let remaining=Math.min(planned-age,ms);
    while(remaining>0){
      const snap=snapshot(), left=((Math.floor(snap.absoluteDay/10)+1)*10)*Calendar.DAY-snap.elapsedMs;
      const chunk=Math.min(remaining,left);
      current().ms+=chunk;
      age+=chunk;remaining-=chunk;
      Calendar.advance(clock,chunk,kind==='travel'?chunk:0);
      if(kind==='travel')Supply.advance(world,actor,chunk);
      if(kind!=='sql')marketMs+=chunk;
    }
  }
  function fee(amount){totalCost+=amount;current().cost+=amount;}
  function turnover(){
    if(!Records.stock(actor,0).length)return;
    elapsed(policy.boat?95000:Math.ceil((previous?.approach??80)*1000/3.1)+7000,'travel');
    previous=null;
    // A visible alternative merchandise route is counted only if it finds a buyer.
    for(const item of Records.stock(actor,0)){
      const base=Records.saleQuote(actor,0,item);
      const options={buyer:'fish-market:'+region,product:item.id,time:marketMs,
        budget:variant?.specialist ? Records.buyerBudget(region) : 360+30*region,max:12,base:base.gross-base.collectorBonus,group:'fish',calendar:snapshot()};
      const quote=Market.quote(market,options);
      if(!Market.charge(market,options,1,quote)){current().refusals++;continue;}
      const sale=Records.sell(actor,0,item.catchId,base.revision,quote.price);
      assert(sale);
      current().gold+=sale.gold;current().sold++;
      const origin=origins.get(item.catchId);
      if(origin){realized[origin.phase]+=sale.gold;if(origin.inRun)realized.run+=sale.gold;origins.delete(item.catchId);}
      elapsed(2100,'sql');
    }
    if(policy.boat)elapsed(80000,'travel');
  }
  function candidates(){
    const ordinary=bank(policy.bank).filter(entry=>!policy.grounds||policy.grounds.includes(entry.id));
    if(policy.ice&&snapshot().season==='winter') return [frozen[0],...ordinary];
    if(policy.boat&&openSea.length) {
      const keys=shore[1].map(water=>water.id).filter(id=>/^f1-\d+$/.test(id));
      const quota=keys.find(id=>Supply.left(world,actor,id,'fixture')>0) ?? keys[0];
      return openSea.map(w=>({...w,quota}));
    }
    return ordinary;
  }
  function quote(row,mass,water,school){
    return C.firstSaleQuote(row.id,mass,rank,water.water,2,school,!!variant?.specialist);
  }
  Supply.migrateActor(world,actor,'fixture');
  while(age<planned-120000){
    const waters=candidates();
    if(Records.stock(actor,0).length>=5 || (age>planned-300000&&Records.stock(actor,0).length)){
      turnover();continue;
    }
    const entry=waters[cursor++%waters.length];
    const neighbour=previous?.neighbours?.find(point=>point.id===entry.id)?.distance;
    const roadTiles=previous ? Number.isFinite(neighbour)?neighbour*1.45:((previous.approach??100)+(entry.approach??100)) : entry.approach;
    const travel=entry.access==='boat'?36:Math.max(10,Math.ceil(roadTiles/3.1)+4);
    previous=entry;
    elapsed(travel*1000,'travel');
    if(Supply.left(world,actor,entry.quota,'fixture')===0){
      shortage++;
      if(shortage>=waters.length){
        if(Records.stock(actor,0).length)turnover();
        else elapsed(39000,'travel');
        shortage=0;
      }
      continue;
    }
    const snap=snapshot();
    const context={profile:entry.waterHabitat,depth:entry.depth,region:entry.region,access:entry.access,bodyId:entry.bodyId,
      calendar:snap,skill:rank,tackle:lure,productiveSupply:true,fid:entry.quota,saleWater:entry.water};
    const row=C.candidate(context,{species:random(),legendary:random()});
    if(!row)continue;
    shortage=0;
    const n=policy.ice&&entry.ice?18:shore[policy.bank].findIndex(item=>item.id===entry.id);
    const cells=entry.ice?1:2;
    const cell=Array.from({length:cells},(_,i)=>[(Math.max(0,entry.access==='boat'?openSea.findIndex(w=>w.id===entry.id):n)*4+i)*2+20,20]).find(point=>!Supply.cellSpent(world,point.join(',')));
    if(!cell)continue;
    const {lossFactor,biteBonus,hookMs}=Tackle.castEffects(gear,lure);
    const type=random()<C.lossChance(lure,rank)*lossFactor?'break':
      random()<Math.min(.95,C.biteChance(context)+biteBonus)?'bite':'quiet';
    const candidate={kind:type,id:row.id,tackle:lure,day:'fixture',poleLimitMg:pole.maxMg,hookMs};
    if(type==='bite'){
      const mass=C.massMg(row.id,lure,[random(),random(),random()]);
      candidate.massMg=mass;candidate.landingDraw=random();candidate.market={version:2,ordinaryGross:quote(row,mass,entry)};
    }
    const cast=Cast.reserve(actor,0,{target:{x:cell[0],y:cell[1]},patch:{id:'public-opportunity',cell,expires:now()+54000},
      candidate,context:{...context,waterTile:cell,...(entry.access==='boat'?{boatId:1}:{})},
      skill:rank,difficulty:row.difficulty,draw:random()},now(),world);
    assert(cast);
    assert(Supply.spend(world,actor,entry.quota,'fixture'));
    const obs=current();obs.cast++;
    if(entry.ice)obs.ice++;
    if(entry.access==='boat')obs.sea++;
    if(snap.phase==='dawn')obs.dawn++;
    if(snap.phase==='night')obs.night++;
    const inRun=FishingSeasons.abundance(row,context)>1;
    if(inRun)obs.run++;
    elapsed(Cast.WAIT,'hook');
    if(type==='bite'){
      obs.bite++;
      assert(Cast.activate(actor,0,cast.id,now()));
      const wait=Math.floor((Cast.SWEEP+hookMs)*(.35+.30*random()));
      elapsed(wait,'hook');
      const hook=Cast.resolve(actor,0,cast.id,{elapsed:wait,now:now()});
      if(hook?.status==='hooked'){
        const valid=random()<play.correct;
        elapsed(play.sql*1000,'sql');
        const chance=gradedOdds(rank,Math.min(100,(Math.max(1,row.sqlCircle)-1)*12+8),valid?'correct':'wrong',valid?1:0).p;
        const landed=valid&&Tackle.withinLimit(pole.maxMg,candidate.massMg)&&candidate.landingDraw*100<chance;
        assert(Cast.land(actor,0,cast.id,{landed,now:now(),quality:valid?1:0}));
        if(landed){
          const cargoMass=policy.boat ? Records.stock(actor,0).reduce((sum,item)=>sum+item.massMg,0) : 0;
          const overHold=policy.boat && cargoMass+candidate.massMg>boat.capacityGrams*1000;
          const receipt=Records.recordTimed(actor,0,cast.id,overHold?'release':'keep');
          assert(receipt);
          if(!overHold){assert(receipt.catchId);origins.set(receipt.catchId,{phase:snap.phase,inRun});}
          obs.land++;
        }
        elapsed(Cast.REEL,'hook');
      }
    } else {
      assert(Cast.resolve(actor,0,cast.id,{now:now()}));
      if(type==='break')fee(rig.price);
    }
  }
  if(Records.stock(actor,0).length)turnover();
  elapsed(planned-age,'idle');
  return {rate:(actor.gold-totalCost)/(planned/3600000),netAfterCapital:(actor.gold-totalCost-initial)/(planned/3600000),
    startup:initial,retained:Records.stock(actor,0).length,stats,realized};
}
const variants=[null,{specialist:true}];
const outputs=[];
for(const variant of variants){
  const data={variant:variant?.specialist ? 'candidate' : 'legacy-terms', seeds, policy:DEFAULTS, results:[]};
  for(const policy of cases){
    const results=seeds.map(seed=>run(policy,seed,variant));
    const sample=results[0];
    const seasons=Object.fromEntries(spec.map(name=>[name,Math.round(med(results.map(o=>(o.stats[name].gold-o.stats[name].cost)*3600000/o.stats[name].ms)))]));
    data.results.push({name:policy.name,rate:Math.round(med(results.map(x=>x.rate))),
      afterCapital:Math.round(med(results.map(x=>x.netAfterCapital))),range:[Math.min(...results.map(x=>x.rate)),Math.max(...results.map(x=>x.rate))].map(Math.round),
      seasons,counts:sample.stats,startup:sample.startup,retained:sample.retained,
      realizedByPhase:Object.fromEntries(Object.keys(sample.realized).map(key=>[key,Math.round(med(results.map(o=>o.realized[key])))]))});
  }
  outputs.push(data);
}
console.log(JSON.stringify(outputs,null,2));
