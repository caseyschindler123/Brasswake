const Catalog = require('../../src/fishing_catalog');
const Records = require('../../src/fishing_records');
const Cast = require('../../src/fishing_cast');
const Rewards = require('../../src/advancement_rewards');
const {gradedOdds} = require('../../src/battle_rules');

const seedBase = 0xae71493d, seedStride = 8471, day = '2026-12-8';
const routes = [
  {name:'Tallyport shelf, free rig',profile:'shelf-break',region:1,rig:'plain',gold:0,hours:12,tripSeconds:100},
  {name:'Tallyport warm current, advanced rig',profile:'warm-current',region:1,rig:'baitfish-advanced',gold:300,hours:18,tripSeconds:150},
  {name:'Highwatch shelf, free rig',profile:'cold-shelf',region:7,rig:'plain',gold:0,hours:12,tripSeconds:150},
  {name:'Highwatch shelf, borrowed heavy rig',profile:'cold-shelf',region:7,rig:'heavy-basic',gold:0,hours:12,tripSeconds:150},
];
function rng(seed) {
  return () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}
const stocked = {uid:'c-offshore',gold:0,fishlog:{}};
function provisionFill(actor) {
  for (let n=0;n<122;n++) {
    const id=n<98?'fish-harbor-sprat':'fish-atlantic-blue-marlin';
    const size=Catalog.massMg(id,'plain',[.6,.5,.5]);
    Records.record(actor,0,{id,massMg:size,sequence:Records.nextSequence(actor,0),region:1});
  }
}
provisionFill(stocked);
const round = number => Math.round(number * 1000) / 1000;
function play(route,rank,minutes,capacity,carry,seed) {
  const result = {attempts:0,landed:0,released:0,kept:0,alongside:0,sold:0,gross:0,net:0,cost:0,lureLost:0,
    xp:0,foodHP:0,collector:0,legacyRemaining:36,elapsed:0};
  const actor = carry==='nearly full hold' ? structuredClone(stocked) : {uid:'c-offshore',gold:0,fishlog:{}};
  actor.gold=route.gold;
  const preceding = Records.nextSequence(actor,0), caught = [];
  let now=route.tripSeconds;
  let side=route.rig;
  const info = {profile:route.profile,region:route.region,depth:'deep',salinity:'salt',access:'boat',skill:rank,time:route.hours/24};
  if(!Catalog.eligible({...info,tackle:side}).length)return result;
  if(Catalog.tackle(side).price)Records.buy(actor,0,side,route.region);
  else if(Catalog.tackle(side).specialist)Records.loan(actor,0,side);
  Records.equip(actor,0,side);
  result.cost = route.gold - actor.gold;
  for(let i=0;i<capacity&&now<minutes*60;i++){
    const draw = rng(seed ^ Math.imul(1+i,0x6d2b79f5));
    const castTime=5+draw()*3;
    const seedRolls={species:draw(),legendary:draw()}, lose=draw(), bite=draw(), set=draw(), land=draw(), collector=draw();
    if(i===30)now+=12; // The remaining six regional opportunities are in a second nearby patch.
    now+=castTime;
    if(now>=minutes*60)break;
    const context={...info,tackle:side};
    if(!Catalog.eligible(context).length)continue;
    result.attempts++;
    if(lose<Catalog.lossChance(side,rank)){
      result.lureLost++;
      Records.lose(actor,0,side);
      const rig=Catalog.tackle(side);
      if(rig.price&&Records.buy(actor,0,side,route.region)){
        Records.equip(actor,0,side);
        result.cost+=rig.price;
        now+=5;
      }else if(rig.specialist&&Records.loan(actor,0,side)){
        Records.equip(actor,0,side);
        now+=8;
      }else{
        Records.retie(actor,0);
        side='plain';
        now+=2;
      }
      continue;
    }
    const row=Catalog.candidate(context,seedRolls);
    if(!row||bite>=Catalog.biteChance(context))continue;
    now+=1.5; // Perfect visible timing is an upper envelope.
    if(set>=Cast.hookChance(rank,row.difficulty,Cast.SWEEP / 2))continue;
    now+=9+3*row.sqlCircle+draw()*8;
    const difficulty=(Math.max(1,row.sqlCircle)-1)*12+8;
    if(land>=gradedOdds(rank,difficulty,'correct',1).p/100 || now>=minutes*60)continue;
    const size=Catalog.massMg(row.id,side,[draw(),draw(),draw()]);
    const landing=Records.record(actor,0,{id:row.id,massMg:size,sequence:Records.nextSequence(actor,0),
      region:route.region,bodyId:route.profile,day,collectorOffer:Records.collectorOffer(actor,0,row.id,route.region,day,collector),
      disposition:carry==='release'?'release':'keep'});
    if(!landing)throw Error('Invalid modeled fishing settlement');
    result.landed++;
    result.xp+=Rewards.professionXP('fish',Catalog.rewardTier(route.region,rank));
    if(landing.catchId) {
      result.kept++;
      caught.push(landing.catchId);
    } else result.released++;
  }
  for(const item of Records.stock(actor,0)) {
    if(Number(item.catchId.slice(6))<preceding||!caught.includes(item.catchId))continue;
    result.alongside+=Number(item.consignment);
    result.collector+=Number(item.collector);
    if(!item.consignment)result.foodHP+=Records.contents(item.id)?.heal||0;
    const receipt=Records.sell(actor,0,item.catchId);
    if(receipt){result.sold++;result.gross+=receipt.gold;}
  }
  result.net = result.gross-result.cost;
  result.legacyRemaining = 36-result.attempts;
  result.elapsed = Math.min(minutes*60,now);
  return result;
}
const mean = xs => xs.reduce((a,b)=>a+b,0)/xs.length;
function measure(samples) {
  const rows=[];
  for(const route of routes)for(const rank of [0,45,100])for(const minutes of [30,120]) {
    for(const carry of ['carry and sell','release','nearly full hold']){
      const pairs=Array.from({length:samples},(_,i)=>[4,30,36].map(capacity=>
        play(route,rank,minutes,capacity,carry,seedBase + seedStride*i)));
      const fields=Object.keys(pairs[0][0]);
      const results=Object.fromEntries(fields.map(key=>{
        const base=pairs.map(pair=>pair[0][key]);
        const pooled=pairs.map(pair=>pair[1][key]);
        const envelope=pairs.map(pair=>pair[2][key]);
        const delta=mean(base.map((value,i)=>pooled[i]-value));
        const se=Math.sqrt(mean(base.map((value,i)=>(pooled[i]-value-delta)**2))/Math.max(1,samples-1));
        return [key,{base:round(mean(base)),pooled:round(mean(pooled)),adjacent:round(mean(envelope)),
          delta:round(delta),paired95:[round(delta-1.96*se),round(delta+1.96*se)]}];
      }));
      rows.push({route,rank,minutes,carry,results});
    }
  }
  return rows;
}

if(require.main===module) {
  const samples=Number(process.argv[2])||500;
  console.log(JSON.stringify({assumptions:{samples,seedBase,seedStride,
    comparison:'Same site, starting gear and per-attempt draws. Four legacy numbered casts available locally vs one 30-portion offshore patch. Adjacent patch envelope uses all 36 shared regional opportunities; 4 per old bucket, dedicated pier excluded.',
    upperBound:'Perfect hook timing and correct SQL; production hook and independent graded outcome odds still apply. No hazards or explicit return-trip auctions. Only trial catches are sold.',
    release:'Production record, collector ticket, hold, consignment, release and sale behavior. Food is alternative to sale. Fishing rank remains fixed.',
    baseline:'Four is a local quota concentration comparison, not the best old traveling SQL profession loop.',rates:'Rates per hour divide by the full matched wall-time interval.'},
    rows:measure(samples)},null,2));
}
module.exports={play,measure};
