/* Matched native-rule specialist controls. Walking and SQL timing are modeled. */
const Farm = require('../../src/farm');
const Field = require('../../src/farm_field');
const Buyers = require('../../src/forage_buyers');
const Markets = require('../../src/regional_markets');
const Clock = require('../../src/world_calendar');
const {random} = require('./progression-release-support.cjs');

const periods=['spring','summer','autumn','winter'];
function run({seed,rank,minutes=60,season='spring',buyerRoute=true,region=6}) {
  const roll=random(seed), correctness=random(seed^2187);
  const farm=Farm.create(), state=Markets.fresh();
  const actor={uid:'study',gold:0,sk:{harvesting:rank},farmGoods:{}};
  farm.gold=40;
  let elapsed=0;
  const calendar=Clock.fresh(seed);
  calendar.elapsedMs=((periods.indexOf(season)*10)+4)*Clock.DAY;
  const close=minutes*Farm.minute, sales={}, units={}, visits={};
  const stand=!buyerRoute&&(farm.stands[region]=Farm.stand());
  if(stand)Farm.rent(farm,stand);
  function play(ms,sql=false){
    elapsed+=ms;
    Clock.advance(calendar,ms,sql?0:ms);
    if(!sql)Farm.advance(farm,ms,()=>{}, {calendar:Clock.snapshot(calendar)});
  }
  const context=()=>({region,time:farm.time,calendar:Clock.snapshot(calendar)});
  const candidates=()=>['farmmarket','stallkeep'].map(kind=>[
    kind, Buyers.offers(actor,state,kind,context()).filter(offer=>offer.available)
  ]);
  const add=(target,key,n)=>target[key]=(target[key]||0)+n;
  function visit(kind){
    if(elapsed+45000>close)return false;
    play(45000);
    add(visits,kind,1);
    for(const offer of Buyers.offers(actor,state,kind,context()).filter(offer=>offer.available)){
      if(elapsed+8000>close)break;
      play(8000,true);
      const result=Buyers.settle(actor,state,kind,context(),{
        life:offer.lot.life,price:offer.market.price,period:offer.market.period
      },Farm.change);
      if(!result)continue;
      add(sales,Clock.snapshot(calendar).season,result.cash);
    }
    return true;
  }
  let attempts=0,harvests=0,empty=0;
  const place=(_r,_id,previous,_purpose,key)=>previous??[100+farm.serial,100];
  const named=(_r,_key,previous)=>previous??[100+farm.serial,101];
  while(elapsed+40000<=close){
    const available=candidates().sort((a,b)=>b[1].length-a[1].length);
    if(buyerRoute&&available[0][1].length>=3&&visit(available[0][0]))continue;
    if(Farm.size(actor.farmGoods)>78){
      if(buyerRoute&&available[0][1].length&&visit(available[0][0]))continue;
      // Retain keepable inventory as stock and spend time freeing space without
      // monetizing it in the dedicated-buyer comparison.
      if(buyerRoute){
        let discarded=0;
        for(const [key,n] of Object.entries(actor.farmGoods)){
          const reserved=Buyers.lots(actor,farm.time).filter(lot=>Buyers.product(lot.species).key===key).length;
          if(n>reserved){discarded+=n-reserved;Farm.change(actor.farmGoods,key,reserved-n);}
        }
        if(discarded)play(8000);
      }
    }
    const entries=Field.populate(farm,region,place,roll,undefined,named,context());
    const target=entries.filter(row=>row.kind==='farmplant').map(entity=>({
      entity,request:Field.taskRequest(farm,actor,'harvest',{view:'wild',entity})
    })).filter(row=>row.request?.op==='harvest').sort((a,b)=>{
      if(!buyerRoute)return 0;
      const value=row=>{
        const id=row.entity.crop, product=Buyers.product(id);
        if(!product)return 0;
        const kind=product.buyer==='kitchen'?'farmmarket':'stallkeep';
        const held=Buyers.offers(actor,state,kind,context()).length;
        return 20-held+product.band;
      };
      return value(b)-value(a);
    })[0];
    if(!target){
      if(buyerRoute&&available[0][1].length&&visit(available[0][0]))continue;
      empty++;
      play(Math.min(30000,close-elapsed));
      continue;
    }
    play(20000);
    play(20000,true);
    attempts++;
    const quality=correctness()>=.1?1:0;
    const result=Field.resolve(farm,actor,target.request,quality,roll(),()=>{});
    if(!result?.progress)continue;
    harvests++;
    add(units,Clock.snapshot(calendar).season,result.progress.samples);
    if(buyerRoute){
      Buyers.record(actor,result.progress,target.entity.farmKey,{region,time:farm.time,quality,rank});
    }else if(stand&&elapsed+45000<=close){
      play(45000);
      for(const [key,n] of Object.entries(actor.farmGoods)){
        const price=Math.max(1,Math.floor(Farm.reference(region,key,Clock.snapshot(calendar))));
        if(!Farm.demand(region,key,price,Clock.snapshot(calendar)))continue;
        const shelf=stand.listings[key]??=Farm.shelf();
        shelf.price=price;shelf.stock+=n;Farm.change(actor.farmGoods,key,-n);
      }
    }
  }
  if(buyerRoute){
    for(const [kind,rows] of candidates())if(rows.length)visit(kind);
  }
  if(elapsed<close)play(close-elapsed);
  const rate=(actor.gold+farm.gold-40)*60/minutes;
  return {rate,sales,units,visits,attempts,harvests,empty,bag:Farm.size(actor.farmGoods)};
}
module.exports={run};
if(require.main===module){
  const evaluate=(input,seeds=[73129,90191,30299,54319,95233,82817])=>{
    const rows=seeds.map(seed=>run({seed,...input}));
    const mean=key=>Math.round(rows.reduce((sum,row)=>sum+row[key],0)*10/rows.length)/10;
    return {rate:mean('rate'),harvests:mean('harvests'),purse:rows.map(row=>row.rate),
      visits:Object.fromEntries(['farmmarket','stallkeep'].map(key=>[key,
        rows.reduce((sum,row)=>sum+(row.visits[key]||0),0)]))};
  };
  const report={};
  for(const rank of [10,70,95])for(const season of periods)report[rank+'-'+season]=evaluate({rank,season});
  for(const season of ['summer','winter'])report['control-70-'+season]=evaluate({rank:70,season,buyerRoute:false});
  report.annualMaster=evaluate({rank:95,minutes:3600},[73129,90191,30299]);
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
}
