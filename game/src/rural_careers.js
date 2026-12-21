/* Employer work issues a wage and returns all supplies to the venue. */
const RuralCareers = (() => {
  const stages={
    farming:['Prepare the employer’s bed','Care for the supplied crop','Return the harvest'],
    taming:['Prepare a foster stall','Settle the animal with supplied feed','Finish the animal’s training'],
  };
  const gates=[0,25,45,70,90,105,110,115,120];
  const wages=[25,70,155,300,510,780,890,1010,1160];
  const intervals=[5,10,15,20,25,30,34,38,42];
  const seasonalWork={
    spring:['Prepare a farm stall','Settle a farm animal with supplied feed','Check the animal for placement'],
    summer:['Prepare a transport stall','Settle the pack animal with supplied feed','Finish pack training'],
    autumn:['Prepare a kennel','Settle the animal with supplied feed','Finish field training'],
    winter:['Prepare a recovery stall','Feed an animal recovering from the cold','Finish its winter care'],
  };
  function activeWork(farm,owner) {
    if(!validOwner(owner))return null;
    const jobs=farm.rural?.work?.[owner];
    if(!jobs)return null;
    let active=null;
    for(const skill of Object.keys(stages)){
      const record=jobs[skill];
      if(record?.stage>0&&record.stage<3&&gates[record.tier]!=null&&(!active||record.id<active.record.id))
        active={skill,record};
    }
    return active;
  }
  const requiredWalk=record=>intervals[record.tier]*24000;
  function workReason(farm,actor,region,skill,careerActive=false) {
    const active=activeWork(farm,actor.uid);
    if(careerActive)return 'Finish or cancel your paid order first.';
    if(active&&active.skill!==skill)return 'Finish or cancel your other nursery job first.';
    if(active&&active.record.region!==region)return 'Return to the nursery where you started.';
    if(active){
      const {record}=active, required=requiredWalk(record);
      const missing=required-(record.walked||0);
      if(missing>0)return 'Walk locally for '+Math.ceil(missing/1000)+' more seconds.';
      if(record.stage===2&&remaining(farm)<Math.min(wages[record.tier],purchaseBudget))
        return 'The local buyer has already paid out for this work interval.';
    }else{
      const jobs=farm.rural?.work?.[actor.uid];
      if(Object.keys(stages).some(id=>jobs?.[id]?.stage===3&&jobs[id].next>farm.time))
        return 'The nursery has no additional paid work this interval.';
    }
    return '';
  }
  function creditWalk(farm,owner,region,elapsed,careerActive=false) {
    if(careerActive||!Number.isSafeInteger(elapsed)||elapsed<=0)return 0;
    const active=activeWork(farm,owner);
    if(!active||active.record.region!==region)return 0;
    const {record}=active, prior=record.walked||0;
    const credited=Math.max(0,Math.min(elapsed,requiredWalk(record)-prior));
    record.walked=prior+credited;
    return credited;
  }
  function cancel(farm,owner,skill,id) {
    const active=activeWork(farm,owner);
    if(active?.skill!==skill||active.record.id!==id)return false;
    delete farm.rural.work[owner][skill];
    return true;
  }
  function work(farm,actor,region,skill,calendar,careerActive=false) {
    if(typeof actor.uid!=='string'||!actor.uid||Object.hasOwn(Object.prototype,actor.uid)||!Object.hasOwn(stages,skill)||!Number.isInteger(region)||region<1||region>8)return null;
    const saved=farm.rural?.work?.[actor.uid]?.[skill];
    if(workReason(farm,actor,region,skill,careerActive))return null;
    const active=activeWork(farm,actor.uid)?.record;
    const stage=active?.stage||0;
    // The nursery offers introductory work. Existing accepted shifts retain
    // their original tier. Experienced workers can use the town order desk.
    const tier=active?.tier??0;
    const season=active?active.season:calendar?.season;
    const labels=skill==='taming'&&seasonalWork[season]||stages[skill];
    const label=skill==='farming'&&season==='winter'&&stage===0?'Prepare the employer’s covered bed':labels[stage];
    return {skill,stage,tier,region,gate:gates[tier],wage:wages[tier],circle:[1,2,4,6,8,8,8,8,8][tier],
      variant:saved?.id??0,season,label};
  }
  function complete(farm,actor,request,quality,careerActive=false) {
    const current=work(farm,actor,request.region,request.skill,{season:request.season},careerActive);
    if(!current||current.stage!==request.stage||current.variant!==request.variant||
      current.tier!==request.tier||quality<.7)return null;
    const rural=farm.rural ||= {work:{},buyers:{}};
    const byActor=rural.work[actor.uid] ||= {};
    const id=current.stage===0?++farm.serial:current.variant;
    const stage=current.stage+1;
    byActor[current.skill]={id,region:current.region,tier:current.tier,stage,...(current.season?{season:current.season}:{}),
      walked:0,next:stage===3?farm.time+intervals[current.tier]*12000:0};
    const paid=stage===3?current.wage:0;
    if(paid)charge(farm,Math.min(paid,purchaseBudget));
    actor.gold+=paid;
    return {paid,stage};
  }
  // Nursery wages, crop deliveries and trained placements draw on one purse. A new
  // calendar phase, town or character never opens another purse for this period.
  const purchaseInterval=12*60000;
  const purchaseBudget=260;
  const freshness=40*60000;
  const validRegion=region=>Number.isInteger(region)&&region>=1&&region<=8;
  const validOwner=id=>typeof id==='string'&&id.length>0&&!Object.hasOwn(Object.prototype,id);
  const period=farm=>Math.floor(farm.time/purchaseInterval);
  const remaining=farm=>{
    const previous=farm.rural?.trade;
    return purchaseBudget-(previous?.period===period(farm)?Math.min(purchaseBudget,Math.max(0,previous.spent||0)):0);
  };
  function charge(farm,amount) {
    const rural=farm.rural ||= {work:{},buyers:{}};
    rural.trade={period:period(farm),spent:purchaseBudget-remaining(farm)+amount};
  }
  function cropLots(farm,owner) {
    if(!validOwner(owner))return [];
    const lots=farm.rural?.cropLots?.[owner];
    return Array.isArray(lots)?lots.filter(lot=>lot&&Number.isSafeInteger(lot.at)&&lot.at<=farm.time&&
      farm.time-lot.at<freshness&&Number.isSafeInteger(lot.life)&&lot.life>0&&
      Number.isFinite(lot.quality)&&lot.quality>=.7&&lot.quality<=1&&Number.isInteger(lot.rank)&&lot.rank>=0&&lot.rank<=120):[];
  }
  function recordCrop(farm,actor,{plant,quantity,region,quality}) {
    const owner=actor.uid;
    if(!validOwner(owner)||!validRegion(region)||!Number.isSafeInteger(plant.life)||plant.life<1||
      !Number.isSafeInteger(quantity)||quantity<1||quantity>100||!Number.isFinite(quality)||quality<.7||quality>1)return false;
    const care=plant.staffed?(plant.irrigated?'irrigated':'staffed'):
      plant.carer===owner&&(plant.careWait||0)<=3*60000?'hand':'';
    if(!care)return false;
    const lots=cropLots(farm,owner);
    if(lots.some(lot=>lot.life===plant.life))return false;
    const rural=farm.rural ||= {work:{},buyers:{}};
    if(!rural.cropLots||typeof rural.cropLots!=='object'||Array.isArray(rural.cropLots))rural.cropLots={};
    const ledgers=rural.cropLots;
    for(const id of Object.keys(ledgers))if(id!==owner&&!cropLots(farm,id).length)delete ledgers[id];
    ledgers[owner]=[...lots,{life:plant.life,crop:plant.id,quantity,region,care,quality,at:farm.time,
      rank:Math.max(0,Math.min(120,Math.floor(actor.sk.farming||0)))}].slice(-24);
    return true;
  }
  function reserveCrop(farm,actor,life,career,order) {
    const held=row=>row?.kind==='crop'&&row.id===String(life);
    if(!held(career?.evidence)&&!order?.evidence?.some(held))return false;
    const lots=cropLots(farm,actor.uid);
    if(!lots.some(lot=>lot.life===life))return false;
    farm.rural.cropLots[actor.uid]=lots.filter(lot=>lot.life!==life);
    return true;
  }
  function cropOffer(farm,actor,region,life,calendar,cropCatalog,reference) {
    const lot=cropLots(farm,actor.uid).find(record=>record.life===life&&record.region===region);
    const crop=lot&&Object.hasOwn(cropCatalog,lot.crop)&&cropCatalog[lot.crop];
    if(!crop||!Number.isSafeInteger(lot.quantity)||lot.quantity<1||lot.quantity>100||
      !['hand','staffed','irrigated'].includes(lot.care))return null;
    const product='crop:'+lot.crop;
    const unit=reference(region,product,calendar)*.8;
    // Scheduled bulk buyers pay for a standard lot. Hand deliveries can
    // still realize a local premium when the same crop is scarce.
    const commodity=Math.round(lot.quantity*(lot.care==='hand'?unit:Math.min(8,unit)));
    const pay=lot.care==='hand'?20+Math.min(lot.rank,crop.gate+55)*1.45:lot.care==='irrigated'?15:12;
    const price=Math.min(commodity+Math.round(pay*lot.quality),remaining(farm));
    return {lot,product,price,period:period(farm),
      available:price>0&&price>=commodity&&(actor.farmGoods?.[product]||0)>=lot.quantity};
  }
  function deliverCrop(farm,actor,region,review,calendar,catalog,reference,changeGoods) {
    const quote=cropOffer(farm,actor,region,review.life,calendar,catalog,reference);
    if(!quote?.available||quote.period!==review.period||quote.price!==review.price||
      !Number.isSafeInteger(farm.gold+quote.price))return false;
    if(!changeGoods(actor.farmGoods,quote.product,-quote.lot.quantity))return false;
    charge(farm,quote.price);
    farm.rural.cropLots[actor.uid]=cropLots(farm,actor.uid).filter(row=>row.life!==review.life);
    farm.gold+=quote.price;
    return true;
  }
  const trainingInterval=90000;
  function canTrain(farm,actor,animal) {
    return animal&&!animal.rider&&(!animal.earned||animal.earned.owner===actor.uid)&&
      (animal.training||0)<3&&(!animal.earned||farm.time>=animal.earned.nextTraining);
  }
  function train(farm,actor,animal,spendFood) {
    if(!canTrain(farm,actor,animal)||!spendFood())return false;
    animal.training=(animal.training||0)+1;
    if(animal.earned)animal.earned.nextTraining=farm.time+trainingInterval;
    return true;
  }
  function quote(farm,region,animal,calendar,species) {
    if(!Number.isInteger(region)||region<1||region>8||!species||animal.rider||Object.values(animal.cargo||{}).some(n=>n>0))return 0;
    const buyer=farm.rural?.buyers?.[region];
    if(buyer?.at>farm.time)return 0;
    const season=calendar?.season;
    const premium=season==='spring'&&region===4||season==='summer'&&species.cargo||
      season==='autumn'&&species.rarity>0||season==='winter'&&region===7;
    const spot=35+species.gate*2+(animal.training||0)*12+(premium?20:0);
    if(!animal.earned||(animal.training||0)<2||animal.earned.region!==region)return spot;
    const expertise=Math.min(animal.earned.rank,species.gate+55);
    const commission=Math.round(25+expertise*2.24+species.rarity*20+(animal.training-2)*14);
    return spot+Math.max(0,Math.min(commission,remaining(farm)));
  }
  function place(farm,region,id,expected,calendar,species,interval,reviewedPeriod=period(farm)) {
    const animal=farm.stable.animals[id];
    if(!animal||reviewedPeriod!==period(farm)||quote(farm,region,animal,calendar,species)!==expected||
      expected<=0||!Number.isSafeInteger(farm.gold+expected))return false;
    const spot=quote(farm,region,{...animal,earned:undefined},calendar,species);
    if(expected>spot)charge(farm,expected-spot);
    const rural=farm.rural ||= {work:{},buyers:{}};
    rural.buyers[region]={at:farm.time+interval};
    farm.gold+=expected;
    delete farm.stable.animals[id];
    return true;
  }
  function fosterFree(farm,actor,region) {
    const lease=farm.rural?.foster?.[actor.uid];
    if(!lease||lease.region!==region||lease.until<=farm.time)return false;
    return !Object.values(farm.stable.animals).some(animal=>animal.foster===actor.uid)&&
      !Object.values(farm.sightings).some(sight=>sight.attempt?.foster===actor.uid);
  }
  function rentFoster(farm,actor,region,interval) {
    if(!Number.isInteger(region)||region<1||region>8||actor.gold<12||
      typeof actor.uid!=='string'||!actor.uid||Object.hasOwn(Object.prototype,actor.uid))return false;
    const rural=farm.rural ||= {work:{},buyers:{}};
    const foster=rural.foster ||= {};
    if(foster[actor.uid]?.until>farm.time||
      Object.values(farm.stable.animals).some(animal=>animal.foster===actor.uid)||
      Object.values(farm.sightings).some(sight=>sight.attempt?.foster===actor.uid))return false;
    foster[actor.uid]={region,until:farm.time+interval};
    actor.gold-=12;
    return true;
  }
  const feedPrice=Object.freeze({'food:fish':8,'food:meat':8,'food:marshpike':16});
  function feedOffer(key,crops){
    if(typeof key!=='string')return 0;
    if(Object.hasOwn(feedPrice,key))return feedPrice[key];
    const id=key.startsWith('crop:')?key.slice(5):'';
    if(Object.hasOwn(crops,id))return Math.max(8,Math.ceil(crops[id].price*1.5));
    return 0;
  }
  function buyFeed(actor,key,countFood,changeGoods,crops) {
    const price=feedOffer(key,crops);
    if(!price||!Number.isSafeInteger(actor.gold)||actor.gold<price||countFood(actor,key)>=12)return false;
    if(key.startsWith('crop:')){
      if(!changeGoods(actor.farmGoods||={},key,1))return false;
    }else if(key==='food:meat')actor.meat=(actor.meat||0)+1;
    else{
      const food=actor.food ||= {}, species=key.slice(5);
      food[species]=(food[species]||0)+1;
    }
    actor.gold-=price;
    return true;
  }
  return {work,workReason,activeWork,creditWalk,cancel,complete,quote,place,fosterFree,rentFoster,period,remaining,cropLots,recordCrop,reserveCrop,cropOffer,deliverCrop,canTrain,train,feedOffer,buyFeed};
})();
if(typeof module!=='undefined')module.exports=RuralCareers;
