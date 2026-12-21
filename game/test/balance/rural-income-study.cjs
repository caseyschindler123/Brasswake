'use strict';

// Native production and trade rules with a scheduled player policy. No wages,
// imputed goods, shared contracts or forced rare spawns enter the result.
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {writeFileSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const {recorder,farmGross}=require('./seasons-native-ledger.cjs');
const {measure}=require('./seasons-ledger.cjs');

const minute=60000, hour=60*minute;
const routes=[
  {name:'passive garden',plots:2,visit:12,gift:false},
  {name:'staffed farm',plots:4,hands:2,visit:4,gift:true},
  {name:'irrigated estate',plots:8,hands:4,visit:4,irrigated:true,gift:true},
  {name:'active farmer',plots:6,visit:1,gift:true,active:true},
  {name:'active tamer',tame:true},
  {name:'starter coastal tamer',tame:true,starter:true},
  {name:'mixed farm and tame',plots:4,hands:2,visit:4,gift:true,tame:true},
  {name:'active farm and tame',plots:6,visit:1,gift:true,active:true,tame:true},
];
function random(seed) {
  let n=seed>>>0;
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
}
function runtime(root){
  const from=name=>require(resolve(root,'game/src',name));
  return {Farm:from('farm'),Field:from('farm_field'),Careers:from('rural_careers'),
    Clock:from('world_calendar'),Weather:from('world_weather'),Markets:from('regional_markets')};
}
function simulate(config,seed,rt,hours=60){
  const {Farm,Field,Careers,Clock,Weather,Markets}=rt;
  const region=config.starter?1:config.tame&&(config.plots||0)===0?2:4;
  const farm=Farm.create(),actor={uid:'study',sk:{farming:95,taming:config.starter?0:95,harvesting:95},
    gold:config.starter?75:2800,farmGoods:{}};
  farm.gold=config.starter?0:12000;
  const calendar={seed,elapsedMs:0}, stand=Farm.stand(), buyers=Markets.fresh();
  const trace=recorder('native annual rural transactions with scheduled travel, SQL and failures');
  trace.open(actor,farm);
  const end=hours*hour, rng=random(seed), quality=()=>rng()<.1?0:rng()<.15?.75:1;
  let elapsed=0,nextFarm=0,nextTame=0,captures=0,harvests=0,placementGold=0,deliveryGold=0,skipped=0;
  const snap=()=>Clock.snapshot(calendar);
  const env=()=>({calendar:snap(),region,weather:Weather.at(calendar,region)});
  const ledger=(type,account,amount)=>trace.gold(type,account,amount,snap().season);
  const expense=amount=>{farm.gold-=amount;ledger('capital','household',-amount);};
  const householdCost=amount=>ledger('operating-cost','household',-amount);
  const actorCost=amount=>{actor.gold-=amount;ledger('operating-cost','purse',-amount);};
  const sale=amount=>ledger('sale','household',amount);
  if(config.plots){
    expense(4000);
    for(let i=0;i<config.plots;i++){
      assert(Farm.claimTile(farm,'home',i+',0'));
      ledger('capital','household',-Farm.tillPrice);
    }
    const tiles=Farm.tiles(farm);
    for(const tile of tiles)tile.soil='tilled';
    if(config.active){
      for(const tile of tiles.slice(0,2)){expense(160);tile.greenhouse=true;}
    }
    for(let i=0;i<(config.hands||0);i++){
      assert(Farm.hire(farm));householdCost(12);
      const id=Object.keys(farm.workers).at(-1);
      assert(Farm.assign(farm,id,tiles[i*2].id));
      assert(Farm.assign(farm,id,tiles[i*2+1].id));
      if(config.irrigated){
        expense(40);
        farm.parcels.home.furrows.push([tiles[i*2].id,tiles[i*2+1].id]);
      }
    }
    if(config.hands){
      farm.stands[region]=stand;
      assert(Farm.rent(farm,stand));householdCost(8);
    }
  }
  if(config.tame&&!config.starter){
    expense(400);
    Farm.recordStall(farm,'stall-1','home');
  }
  function play(minutes,productive=true){
    let left=Math.min(end-elapsed,Math.round(minutes*minute));
    while(left>0){
      const dt=Math.min(left,minute,Clock.DAY-calendar.elapsedMs%Clock.DAY);
      const before=farm.gold,gross=farmGross(farm),local=env();
      if(productive)Farm.advance(farm,dt,()=>{},{calendar:local.calendar,atPlot:()=>local});
      elapsed+=dt;
      calendar.elapsedMs+=dt;
      trace.clock(elapsed/1000,productive,false,local.calendar.season);
      const earned=farmGross(farm)-gross;
      sale(earned);
      householdCost(before+earned-farm.gold);
      left-=dt;
    }
  }
  function replenishCash(){
    if(actor.gold>=50||farm.gold<1)return;
    const amount=Math.min(farm.gold,250);
    farm.gold-=amount;actor.gold+=amount;
    trace.transfer('household','purse',amount);
  }
  function market(){
    const rows=Object.entries(actor.farmGoods).filter(([key,units])=>key.startsWith('crop:')&&units>0||
      key.startsWith('seed:')&&units>(config.plots||0));
    if(!rows.length&&actor.gold>=50)return;
    play(config.active?2.5:2);
    if(elapsed>=end)return;
    replenishCash();
    if(config.gift&&Careers.cropLots){
      for(const lot of Careers.cropLots(farm,actor.uid)){
        const review=Careers.cropOffer(farm,actor,region,lot.life,snap(),Farm.crops,Farm.reference);
        if(!review?.available)continue;
        if(Careers.deliverCrop(farm,actor,region,{...review,life:lot.life},snap(),Farm.crops,Farm.reference,Farm.change)){
          deliveryGold+=review.price;sale(review.price);
        }
      }
    }
    for(const [key] of rows){
      const held=actor.farmGoods[key]||0;
      if(!held)continue;
      // Keep several servings for future training in the household with both careers.
      const units=key.startsWith('seed:')?Math.max(0,held-config.plots):
        config.tame&&key==='crop:oats'?Math.max(0,held-6):held;
      if(!units)continue;
      if(config.hands&&stand.paid>farm.time){
        const row=stand.listings[key] ||= Farm.shelf();
        row.price=Math.max(1,Math.round(Farm.reference(region,key,snap())));
        const stock=Math.min(units,Math.max(0,30-row.stock));
        row.stock+=stock;
        if(stock)Farm.change(actor.farmGoods,key,-stock);
        continue;
      }
      const base=Math.max(1,Farm.reference(region,key)*.7);
      const purchase={buyer:'produce:'+region,product:key,time:farm.time,budget:80,
        max:key==='crop:oats'?5:Math.max(2,Math.ceil(Farm.demand(region,key,Math.round(base)))),
        base,group:Farm.marketGroup(key),calendar:snap()};
      const quote=Markets.quote(buyers,purchase), amount=Math.min(units,quote.max);
      if(amount&&Markets.charge(buyers,purchase,amount,quote)){
        assert(Farm.change(actor.farmGoods,key,-amount));
        farm.gold+=quote.price*amount;sale(quote.price*amount);
      }
    }
  }
  function farmRoute(){
    nextFarm=elapsed+config.visit*minute;
    const row=farm.parcels.home;
    if(config.active||config.irrigated){
      const context={environment:env};
      const batch=Field.harvestBatch(farm,actor,{view:'home',entity:{hid:'home',r:region}},context);
      for(const group of batch.groups){
        play(1/3,false);
        if(elapsed>=end)break;
        const result=Field.resolveBatch(farm,actor,group,quality(),rng,()=>{},context);
        harvests+=result.results.filter(row=>row.result.progress).length;
      }
    }
    for(const [key,tile] of Object.entries(row.tiles)){
      if(elapsed>=end)break;
      if(!config.active&&!config.irrigated&&tile.crop&&Farm.ripe(tile.crop)){
        const page={view:'plot',key,entity:{hid:'home',r:region}},context={environment:env};
        const req=Field.taskRequest(farm,actor,'harvest',page,undefined,context);
        if(req?.op){
          play(1/3,false);
          if(elapsed<end&&Field.resolve(farm,actor,req,quality(),rng(),()=>{},undefined,context)?.progress)harvests++;
        }
      }
      if(tile.crop&&Farm.liftDormant&&Farm.liftDormant(tile,actor.farmGoods,env(),100))play(.1);
      if(!tile.crop){
        const crop=snap().season==='winter'||snap().season==='autumn'?'barley':
          config.active&&tile.greenhouse?'carrot':'oats';
        if(!Farm.seasons.conditions(crop,tile,env()).canSow||actor.gold<30)continue;
        const seedKey=Farm.seed(crop);
        if(!actor.farmGoods[seedKey]){
          Farm.change(actor.farmGoods,seedKey,1);
          actorCost(Farm.seasons.seedPrice(Farm.crops[crop]));
        }
        if(Farm.sow(farm,tile,actor.farmGoods,crop,95,env()))householdCost(1);
      }
      if(tile.crop&&Farm.tend(tile.crop,actor.uid))play(1/12);
    }
    if(Farm.size(actor.farmGoods)>=(config.active?10:8)||actor.gold<50)market();
  }
  function acquireFood(food){
    if(Farm.foodCount(actor,food))return true;
    const price=Careers.feedOffer?.(food,Farm.crops)||(food.startsWith('crop:')?Math.max(5,Farm.crops[food.slice(5)].price):10);
    if(food==='food:marshpike')return false;
    if(actor.gold<50){play(2);replenishCash();}
    if(actor.gold<price)return false;
    play(1);
    if(elapsed>=end)return false;
    if(Careers.feedOffer&&Careers.feedOffer(food,Farm.crops)){
      assert(Careers.buyFeed(actor,food,Farm.foodCount,Farm.change,Farm.crops));
      ledger('operating-cost','purse',-price);
    }else{
      actorCost(price);
      if(food==='food:fish')(actor.food ||= {}).fish=1;
      else if(food==='food:meat')actor.meat=1;
      else Farm.change(actor.farmGoods,food,1);
    }
    return true;
  }
  function tameRoute(){
    nextTame=elapsed+3*minute;
    let animalId=Object.keys(farm.stable.animals)[0];
    if(!animalId){
      if(config.starter&&!Careers.fosterFree(farm,actor,region)){
        play(2);replenishCash();
        if(!Careers.rentFoster(farm,actor,region,4*Farm.day))return;
        ledger('operating-cost','purse',-12);
      }
      const entities=Field.populate(farm,region,()=>[14,15],rng,()=>{},undefined,{calendar:snap(),region});
      const owned=entities.filter(entity=>entity.kind==='farmwild'&&Farm.animals[entity.species].gate<=actor.sk.taming&&Farm.foodKey(Farm.animals[entity.species])!=='food:marshpike');
      owned.sort((a,b)=>Farm.animals[b.species].gate-Farm.animals[a.species].gate);
      const target=owned[0];
      if(!target){skipped++;return;}
      const species=Farm.animals[target.species],food=Farm.foodKey(species);
      play(2.75+species.rarity*.65);
      if(!acquireFood(food))return;
      const page={view:'tame',entity:{...target,r:region}};
      let req=Field.taskRequest(farm,actor,'offer',page,food);
      for(let i=0;req?.op&&elapsed<end&&i<10;i++){
        play(1/3,false);
        if(elapsed>=end)break;
        const result=Field.resolve(farm,actor,req,quality(),rng(),()=>{});
        if(result?.tamed){animalId=target.life;captures++;break;}
        req=result?.next;
      }
    }
    if(!animalId)return;
    const animal=farm.stable.animals[animalId],species=Farm.animals[animal.species],food=Farm.foodKey(species);
    play(2);
    for(let i=animal.training||0;i<2&&elapsed<end;i++){
      if(animal.earned?.nextTraining>farm.time)play((animal.earned.nextTraining-farm.time)/minute);
      if(!acquireFood(food))break;
      if(Careers.train){
        if(!Careers.train(farm,actor,animal,()=>Farm.spendFood(actor,food)))break;
      }else if(Farm.spendFood(actor,food))animal.training=(animal.training||0)+1;
      play(.25,false);
    }
    if(elapsed>=end)return;
    const price=Careers.quote(farm,region,animal,snap(),species);
    if(price&&Careers.place(farm,region,animalId,price,snap(),species,Farm.day)){placementGold+=price;sale(price);}
  }
  while(elapsed<end){
    if(config.plots&&elapsed>=nextFarm)farmRoute();
    if(config.tame&&elapsed>=nextTame)tameRoute();
    play(1);
  }
  trace.close(actor,farm);
  const measured=measure(trace.result('completed'));
  return {route:config.name,seed,region,hours,operatingNet:measured.operatingNet,
    netPerHour:measured.netPerHour,cashChange:measured.cashChange,sales:measured.totals.sale,
    operatingCosts:-measured.totals['operating-cost'],capital:-measured.totals.capital,
    deliveryGold,placementGold,captures,harvests,skipped,seasonal:measured.seasonal,
    unsold:Farm.size(actor.farmGoods)+Object.values(stand.listings).reduce((n,row)=>n+row.stock,0)};
}
if(require.main===module){
  const [output,root=resolve(__dirname,'../../..'),revision,hours='60']=process.argv.slice(2);
  const rt=runtime(root);
  const rows=routes.flatMap(route=>[73129,90191,30299].map(seed=>simulate(route,seed,rt,+hours)));
  const round=number=>+number.toFixed(1);
  const summary=routes.map(({name})=>{
    const runs=rows.filter(row=>row.route===name);
    const season=key=>round(runs.reduce((total,row)=>total+(row.seasonal[key]?.netPerHour||0),0)/runs.length);
    return {route:name,netPerHour:round(runs.reduce((n,row)=>n+row.netPerHour,0)/runs.length),
      afterCapitalPerHour:round(runs.reduce((n,row)=>n+row.cashChange/row.hours,0)/runs.length),
      spring:season('spring'),summer:season('summer'),autumn:season('autumn'),winter:season('winter')};
  });
  const proof={revision:revision||execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
    assumptions:'Three matched seeds, earned-skill rank 95 except rank-zero coastal taming, 60 modeled foreground hours per route. Native household, field, weather, seasonal quote and cash transitions. Scripted local travel, artificial legal site positions, 20-second SQL with failures, unchanged worker and rent costs, paid feed, prepared funds and capital fully expensed. Household-to-purse transfers reconcile once. No employer wages, quest rewards, idle background time, sleep jumps, unpaid stock or retained animal valuations. No combat comparison or measured human travel.',
    summary,rows};
  writeFileSync(output,JSON.stringify(proof,null,2)+'\n');
  console.table(summary);
}
module.exports={simulate,runtime,routes};
