/* Finite fishing-market replay, adapted from the approved December 8, 2026 study.
 * Route and phase inputs are fixed observations. Sale quotes come from the checkout. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {parseArgs} = require('node:util');
const Catalog = require('../../src/fishing_catalog');
const Cast = require('../../src/fishing_cast');
const Records = require('../../src/fishing_records');
const XP = require('../../src/advancement_rewards');
const {gradedOdds} = require('../../src/battle_rules');
const fixture = require('./fishing-market-fixture.json');

const selection = new Map();
function fishTable(context){
  const hour=context.time*24;
  const timeClass=(hour>=4&&hour<7?1:0)+(hour>=17&&hour<20?2:0)+(hour>=6&&hour<18?4:0);
  const key=[context.profile,context.depth,context.access,context.skill,context.tackle,context.layer,timeClass].join('/');
  if(selection.has(key))return selection.get(key);
  const pool=Catalog.eligible(context), rig=Catalog.tackle(context.tackle);
  const legend=pool.find(row=>row.denominator);
  let sum=0;
  const table=pool.filter(row=>!row.denominator).map(row=>{
    const weight=(row.band===2?1:row.band===1?3:7)*(row.families.includes(rig.family)?{basic:2,standard:3,advanced:4}[rig.grade]:1);
    return {row,upper:sum+=weight};
  });
  if(pool.length)for(const species of [.002,.08,.11,.25,.4,.55,.75,.95,.997]){
    const native=Catalog.candidate(context,{species,legendary:.99999});
    if(native!==(table.find(slot=>species*sum<slot.upper)?.row??null))throw Error('Candidate adapter '+key);
  }
  const output={pool,legend,weighted:species=>table.find(slot=>species*sum<slot.upper)?.row??null};
  selection.set(key,output);return output;
}
const seedBase=0x7dc4a5b1, seedStride=8471;
const daily=292, realDay='2026-12-8';
const UI={start:1.5,settle:1.5,saleOpen:15,salePer:4,retie:4,onePurchase:5};
const quotas=Object.fromEntries([...Array(8)].flatMap((_,i)=>[...Array(9)].map((_,j)=>['f'+(i+1)+'-'+j,4])).concat([['f1-pier',4]]));
function rnd(seed) {
  seed=(seed+0x9e3779b9)|0;
  seed=Math.imul(seed^(seed>>>16),0x21f0aaad);
  seed=Math.imul(seed^(seed>>>15),0x735a2d97);
  seed=(seed^(seed>>>15))||1;
  return ()=>{
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    return (seed>>>0)/4294967296;
  };
}
const contextQuotas=site=>site.quota.startsWith('offshore')?
  Object.keys(quotas).filter(id=>id.startsWith('f'+site.region+'-')&&id!=='f1-pier'):[site.quota];
function slate(route,actor,window,sessionStart,rank,query,seed) {
  const before=actor.gold, alreadyUsed=Object.values(actor.buckets).reduce((a,b)=>a+b,0);
  const landedWater = new Map();
  const receipts={newSkiff:0,paidTackle:0,attempts:0,landed:0,sold:0,gross:0,xp:0,keptHP:0,keptMeals:0,
    unsoldQuoted:0,collectorGold:0,collectorTickets:0,rare:0,legendary:0,bites:0,brokenRigs:0,
    hooks:0,wrong:0,hookTimeout:0,patchWait:0,travel:0,settleSeconds:0,sqlSeconds:0,marketSeconds:0,assetsTime:0,unusable:0};
  const species={};
  const segments=[];
  const gear=route.rig, gearRow=Catalog.tackle(gear);
  const world=0;
  let spent=alreadyUsed;
  let now=sessionStart, deadline=sessionStart+window, frozenSeconds=0, stockCount=0;
  const trialFirst=Records.nextSequence(actor,world);
  const trialStock=()=>Records.stock(actor,world).filter(item=>Number(item.catchId.slice(6))>=trialFirst);
  if(route.capital&&!actor.ownBoat){
    if(actor.gold<route.capital)return {...receipts,net:0,netIncludingBoat:0,globalRemaining:daily-spent,elapsed:0,unusable:1};
    actor.gold-=route.capital;actor.ownBoat=true;now+=25;frozenSeconds+=25;receipts.assetsTime+=25;receipts.newSkiff=route.capital;
  }
  if(gearRow.specialist&&!Records.rigCount(actor,world,gear)){
    Records.loan(actor,world,gear);now+=UI.onePurchase;frozenSeconds+=UI.onePurchase;receipts.assetsTime+=UI.onePurchase;
  }
  if(gearRow.price){
    const desired=rank>=70?2:1;
    while(Records.rigCount(actor,world,gear)<desired&&Records.buy(actor,world,gear,route.sites[0].region)){
      receipts.paidTackle+=gearRow.price;now+=UI.onePurchase;frozenSeconds+=UI.onePurchase;receipts.assetsTime+=UI.onePurchase;
    }
  }
  if(Records.rigCount(actor,world,gear))Records.equip(actor,world,gear);
  if(route.layer&&Records.setLayer(actor,world,route.layer)){now+=UI.retie;frozenSeconds+=UI.retie;}
  else if(!Records.equipped(actor,world))Records.retie(actor,world);
  const seeded=rnd(seed);
  const clockStart=Math.floor(seeded()*360);
  for(let location=0;location<route.sites.length;location++){
    const site=route.sites[location], beforeSite={at:now,casts:receipts.attempts,catches:receipts.landed,gold:receipts.gross,site:site.name};
    const bucketSet=contextQuotas(site);
    if(!bucketSet.some(id=>(actor.buckets[id]??0)<quotas[id]))continue;
    const movements=site.outbound+(location&&route.links?.[location-1]||0);
    if(now+movements+site.return>=deadline)break;
    receipts.travel+=movements;now+=movements;
    const active=site.open?432:54, cycle=site.open?504:72;
    const phase=Math.floor(rnd(seed^Math.imul(location+1,58238239))()*cycle);
    let generation=-1, portions=0;
    const reserveSale=()=>site.return+UI.saleOpen+UI.salePer*(stockCount+1);
    while(spent<daily && now+reserveSale()+Cast.WAIT/1000<deadline){
      const bucket=bucketSet.find(id=>(actor.buckets[id]??0)<quotas[id]);
      if(!bucket)break;
      const tick=now+phase, visit=Math.floor(tick/cycle), step=tick%cycle;
      if(visit!==generation){
        generation=visit;
        const patch=rnd(seed^Math.imul(location+103,32061839)^Math.imul(visit+3001,910702339));
        portions=site.exactMarker?1:site.open?route.capacity30?30:site.patchSizes?.[Math.floor(patch()*site.patchSizes.length)]??12+Math.floor(patch()*19):site.patchSizes?.[Math.floor(patch()*site.patchSizes.length)]??(/pond|spring|riffle/.test(site.profile)?2+Math.floor(patch()*2):3);
        if(site.exactMarker&&patch()>=site.availableFraction)portions=0;
      }
      if(step>=active||!portions){
        const seconds=cycle-step+.25;
        if(now+seconds+reserveSale()+Cast.WAIT/1000>=deadline)break;
        if(now+seconds+site.return+UI.saleOpen+UI.salePer*(stockCount+1)+8>deadline)break;now+=seconds;receipts.patchWait+=seconds;continue;
      }
      const gearNow=Records.equipped(actor,world);
      const time=((clockStart+now-frozenSeconds)%360)/360;
      const context={profile:site.profile,region:site.region,skill:rank,tackle:gearNow,time,access:site.access,depth:site.depth,layer:Records.layer(actor,world)};
      const table=fishTable(context);
      if(!table.pool.length){
        if(gearNow!=='plain'||context.layer!=='auto'){Records.retie(actor,world);Records.setLayer(actor,world,'auto');now+=UI.retie;frozenSeconds+=UI.retie;continue;}
        break;
      }
      const draw=rnd(seed^Math.imul(1+location*701+receipts.attempts,0x6d2b79f5));
      const speciesRoll=draw(), legendRoll=draw();
      const row=table.legend&&legendRoll<1/table.legend.denominator?table.legend:table.weighted(speciesRoll);
      const breaks=draw()<Catalog.lossChance(gearNow,rank), bite=draw()<Catalog.biteChance(context);
      const landing=draw(),collector=draw(),mass=[draw(),draw(),draw()],hook=draw(), timing=draw();
      portions--; actor.buckets[bucket]=(actor.buckets[bucket]||0)+1;spent++;receipts.attempts++;
      now+=UI.start+Cast.WAIT/1000;
      if(breaks){
        Records.lose(actor,world,gearNow);receipts.brokenRigs++;
        if(Records.rigCount(actor,world,gearNow))Records.equip(actor,world,gearNow);else Records.retie(actor,world);
        if(route.layer)Records.setLayer(actor,world,route.layer);
        now+=UI.retie;frozenSeconds+=UI.retie;continue;
      }
      if(!row||!bite){now+=UI.settle;continue;}
      receipts.bites++;
      const hooks=actor.weak?{reaction:.15,low:4/15,high:11/15}:{reaction:.04,low:1/3,high:2/3};
      const hookAt=timing<hooks.reaction?Cast.SWEEP:
        Cast.SWEEP*(hooks.low+(hooks.high-hooks.low)*((timing-hooks.reaction)/(1-hooks.reaction)));
      now+=hookAt/1000;
      if(hookAt===Cast.SWEEP)receipts.hookTimeout++;
      if(hook>=Cast.hookChance(rank,row.difficulty,hookAt)){now+=UI.settle;continue;}
      receipts.hooks++;
      const solve=query==='circle'?9+3*row.sqlCircle+8*draw():query;
      if(now+solve+UI.settle+reserveSale()>deadline){now+=UI.settle;break;}
      now+=solve;frozenSeconds+=solve;receipts.sqlSeconds+=solve;
      const wrong=draw()<(actor.weak?.4:.10);receipts.wrong+=Number(wrong);
      const p=gradedOdds(rank,Math.min(100,(Math.max(1,row.sqlCircle)-1)*12+8),wrong?'wrong':'correct',wrong?0:1).p/100;
      if(now>deadline)break;
      now+=UI.settle;receipts.settleSeconds+=UI.settle;
      if(landing>=p)continue;
      const result=Records.record(actor,world,{sequence:Records.nextSequence(actor,world),id:row.id,
        massMg:Catalog.massMg(row.id,gearNow,mass),tackle:gearNow,bodyId:site.profile,region:site.region,day:realDay,
        collectorOffer:!route.collectorExhausted&&Records.collectorOffer(actor,world,row.id,site.region,realDay,collector)});
      if(!result)throw Error('Failed to settle '+row.id+' season='+realDay);
      if(result.catchId){
        stockCount++;
        // An abundant school remains pooled after some of its allowance buckets run out.
        landedWater.set(result.catchId,bucketSet.length>1?'pooled':'site');
      }
      receipts.landed++;receipts.xp+=XP.professionXP('fish',Catalog.rewardTier(site.region,rank));
      receipts.rare+=Number(row.band===2);receipts.legendary+=Number(Boolean(row.denominator));
      species[row.id]=(species[row.id]||0)+1;
    }
    if(now+site.return<=deadline){receipts.travel+=site.return;now+=site.return;}else break;
    const held=trialStock();
    if(held.length&&now+UI.saleOpen<=deadline){
      now+=UI.saleOpen;frozenSeconds+=UI.saleOpen;receipts.marketSeconds+=UI.saleOpen;
      for(const item of held){
        const food=Records.contents(item.id);
        if(route.keepFood&&food&&(!item.consignment||food.effect)){
          const ate=Records.eat(actor,world,item.catchId,1_000_000+Math.round(now*1000),true);
          if(ate){stockCount--;receipts.keptHP+=ate.heal;receipts.keptMeals+=Number(Boolean(ate.meal));}
          continue;
        }
        if(now+UI.salePer>deadline)break;
        const sold=Records.sell(actor,world,item.catchId);
        if(sold){
          const water = landedWater.get(item.catchId);
          assert(water,'Every sold catch must have entered the hold in this session.');
          actor.audit.push({...sold,water});
          stockCount--;now+=UI.salePer;frozenSeconds+=UI.salePer;receipts.marketSeconds+=UI.salePer;receipts.sold++;receipts.gross+=sold.gold;
          if(item.collector){receipts.collectorTickets++;receipts.collectorGold+=sold.gold;}
        }
      }
    }
    segments.push({...beforeSite,end:now,casts:receipts.attempts-beforeSite.casts,catches:receipts.landed-beforeSite.catches,soldGold:receipts.gross-beforeSite.gold});
  }
  receipts.unsoldQuoted=trialStock().reduce((sum,r)=>sum+r.quote,0);
  return {...receipts,xpAcceptedAtBaselineCap:rank===100?0:receipts.xp,xpAcceptedWithTome:rank===100?Math.min(25000,receipts.xp):receipts.xp,netWithoutCollector:actor.gold-before+receipts.newSkiff-receipts.collectorGold,net:actor.gold-before+receipts.newSkiff,netIncludingBoat:actor.gold-before,
    globalRemaining:daily-spent,elapsed:Math.min(window,now-sessionStart),species,segments};
}
function actor(route,owned=false){return {uid:'fish-trial',gold:route.gold,buckets:{},ownBoat:owned,audit:[]};}


const policies = {
  northern: ['highwatch','aldermoot','region-6'],
  southern: ['starter','lake','region-3'],
  reverse: ['region-6','aldermoot','highwatch'],
};
const distances = new Map(fixture.links.map(([a,b,tiles])=>[[a,b].sort().join('/'),tiles]));
function walk(a,b) {
  if(a===b)return 0;
  const tiles=distances.get([a,b].sort().join('/'));
  assert(Number.isFinite(tiles),'Missing legal road distance from '+a+' to '+b);
  return Math.ceil(tiles/3.119)+12;
}
const ordinaryRig = {gold:30,rig:'plain',capital:0};
function marketSession(policy,rank,minutes,seed,user,at=0) {
  const origin=policy[0], deadline=at+minutes*60;
  const openingGold=user.gold, saleStart=user.audit.length;
  let now=at,last=origin,attempts=0;
  for(const [i,here] of policy.entries()){
    const inbound=walk(last,here), budget=deadline-now-inbound-walk(here,origin);
    if(budget<120)continue;
    // Reserve an onward leg on two-hour circuits.
    const target=minutes>=90&&i===1&&policy.length>=3 ? Math.min(budget,40*60) : budget;
    const result=slate({...ordinaryRig,sites:fixture.ports[here]},user,target,now+inbound,
      rank,user.sql??20,seed+Math.imul(i,82763177));
    attempts+=result.attempts;
    now+=inbound+result.elapsed;
    last=here;
  }
  const sold=user.audit.slice(saleStart);
  const oldSales=sold.reduce((sum,row)=>sum+row.gold,0);
  return {attempts,sold,net:user.gold-openingGold,oldSales,
    ordinary:sold.reduce((sum,row)=>sum+Catalog.saleQuote(row.item.id),0)};
}
function withFirstSale(result,rank) {
  // Preserve actual modeled old settlement and expenses. Substitute only the
  // higher of the new native quote or the applicable original Collector sale.
  const withQuotes=result.sold.reduce((total,{item,gold,water})=>
    total+Math.max(gold,Catalog.firstSaleQuote(item.id,item.massMg,rank,water)),0);
  return result.net-result.oldSales+withQuotes;
}
function quantile(values,at) {
  const ordered=[...values].sort((a,b)=>a-b);
  return ordered[Math.floor((ordered.length-1)*at)];
}
function distribution(values) {
  return {p10:quantile(values,.1),median:quantile(values,.5),p90:quantile(values,.9)};
}
function run(samples) {
  const routes=[], limits=[], focused=[];
  for(const [name,rank,sql,weak,smallSeeds] of [
    ['northern',100,20,false],['reverse',100,20,false],['southern',45,20,false],['southern',0,20,false],
    ['northern',100,20,true],['southern',45,20,true],['southern',0,20,true],
    ['northern',100,10,false],['northern',100,30,false],['northern',100,20,false,true],
  ]){
    for(const minutes of [10,30,120]){
      const trials=Array.from({length:smallSeeds?Math.min(64,samples):samples},(_,i)=>{
        const user=actor(ordinaryRig,true);
        user.weak=weak;
        user.sql=sql;
        return marketSession(policies[name],rank,minutes,smallSeeds?1729+i:seedBase+i*seedStride,user);
      });
      routes.push({route:name,rank,minutes,sql,weak,seedSet:smallSeeds?'warrior':'main',
        ordinary:quantile(trials.map(r=>r.ordinary),.5),baseline:quantile(trials.map(r=>r.net),.5),
        sold:quantile(trials.map(r=>r.sold.length),.5),attempts:quantile(trials.map(r=>r.attempts),.5),
        quote:distribution(trials.map(r=>withFirstSale(r,rank)))});
    }
  }
  const windows=Array.from({length:5},()=>[]);
  for(let i=0;i<samples;i++){
    const user=actor(ordinaryRig,true);
    for(let j=0;j<windows.length;j++){
      if(j===3)user.buckets={...quotas};
      if(j===4){
        user.buckets={};
        if(user.fishingRecords?.worlds?.[0])delete user.fishingRecords.worlds[0].collector;
      }
      const policy=j===2?policies.southern:policies.northern;
      const reposition=j===2?walk(policies.northern[0],policy[0])*2:0;
      const trial=marketSession(policy,100,120-reposition/60,seedBase+i*seedStride+j*281923,user,j*7200+reposition/2);
      if(j===3)assert.equal(trial.attempts,0);
      windows[j].push(withFirstSale(trial,100));
    }
  }
  const names=['First northern circuit','Repeat same day','Fresh southern waters','All quotas spent','Next calendar date'];
  for(const [index,values] of windows.entries())limits.push({route:names[index],minutes:120,quote:distribution(values)});
  assert.equal(limits[3].quote.p90,0);

  for(const route of fixture.focused){
    for(const minutes of [30,120]){
      const quotes=[],baseline=[];
      for(let i=0;i<samples;i++){
        const user=actor(route,true);
        const trial=slate(route,user,minutes*60,0,100,20,seedBase+i*seedStride);
        quotes.push(withFirstSale({...trial,sold:user.audit,oldSales:trial.gross},100));
        baseline.push(trial.net);
      }
      focused.push({route:route.name,minutes,baseline:quantile(baseline,.5),quote:distribution(quotes)});
    }
  }
  return {routes,limits,focused};
}

const {values} = parseArgs({options:{samples:{type:'string',default:'512'},out:{type:'string'}}});
const samples = Number(values.samples);
assert(Number.isSafeInteger(samples)&&samples>0,'--samples must be a positive integer');
const sourceFiles = ['fishing_cast','fishing_catalog','fishing_records','outdoor_ecology','battle_rules'];
const source = Object.fromEntries(sourceFiles.map(name=>[name,createHash('sha256')
  .update(fs.readFileSync(path.join(__dirname,'../../src',name+'.js'))).digest('hex')]));
const result = {layoutSource:fixture.layoutSource,offshoreWindowSource:fixture.offshoreWindowSource,
  source,samples,seedBase,seedStride,...run(samples)};
if(values.out){
  const output=path.resolve(values.out);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
}
console.table(result.routes.filter(row=>row.seedSet==='main'&&row.sql===20&&!row.weak).map(row=>({
  route:row.route,rank:row.rank,minutes:row.minutes,baseline:row.ordinary,...row.quote,
})));
console.table([...result.limits,...result.focused].map(row=>({route:row.route,minutes:row.minutes,...row.quote})));
