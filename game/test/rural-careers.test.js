const assert = require('node:assert/strict');
const {test}=require('node:test');
const Farm=require('../src/farm');
const Field=require('../src/farm_field');
const Wildlife=require('../src/wildlife_seasons');
const Careers=require('../src/rural_careers');

const climate=(season,region=4,weather)=>({calendar:{season,day:5,phase:'day'},region,weather});

test('rain waters oats, winter pauses growth and a greenhouse can grow the same crop',()=>{
  const farm=Farm.create(), tile={soil:'tilled'};
  const bag={'seed:oats':1};
  farm.gold=3;
  assert.equal(Farm.sow(farm,tile,bag,'oats',0,climate('winter')),false);
  assert.equal(bag['seed:oats'],1);
  assert.equal(Farm.sow(farm,tile,bag,'oats',0,climate('spring')),true);
  farm.parcels.farm={tiles:{'0,0':tile},furrows:[]};
  Farm.advance(farm,Farm.minute,()=>{}, {atPlot:()=>climate('spring',4,{kind:'rain',intensity:.6})});
  assert.equal(tile.crop.wateredBy,'rain');
  assert.equal(tile.crop.elapsed,Farm.minute);
  Farm.advance(farm,Farm.minute,()=>{}, {atPlot:()=>climate('winter')});
  assert.equal(tile.crop.elapsed,Farm.minute);
  tile.greenhouse=true;
  Farm.advance(farm,Farm.minute,()=>{}, {atPlot:()=>climate('winter')});
  assert.equal(tile.crop.elapsed,2*Farm.minute);
});

test('cultivated harvest uses Farming and retains the bonus from the committed season',()=>{
  const farm=Farm.create(), actor={uid:'farmer',sk:{farming:30,harvesting:0},farmGoods:{}};
  const crop={id:'carrot',life:41,elapsed:18*Farm.minute,care:2};
  farm.parcels.plot={tiles:{'0,0':{crop}},furrows:[]};
  const page={view:'plot',key:'0,0',entity:{hid:'plot',r:3}};
  const request=Field.taskRequest(farm,actor,'harvest',page,undefined,{environment:()=>climate('spring',3)});
  assert.equal(request.seasonBonus,1);
  const result=Field.resolve(farm,actor,request,1,.8,(_a,skill)=>assert.equal(skill,'farming'),undefined,
    {environment:()=>climate('autumn',3)});
  assert.equal(result.progress.samples,3);
  assert.equal(result.progress.lot,41);
});

test('expired nursery lease saves the crop and pauses its growth',()=>{
  const farm=Farm.create(), home='lease:1:farmer';
  const tile={id:Farm.tileId(home,'0,0'),soil:'tilled'};
  const bag={'seed:oats':1};
  assert.equal(Farm.sow(farm,tile,bag,'oats',0),true);
  Farm.tend(tile.crop,'farmer');
  farm.parcels[home]={tiles:{'0,0':tile},furrows:[],leaseUntil:Farm.minute};
  Farm.advance(farm,2*Farm.minute,()=>{});
  assert.equal(tile.crop.elapsed,Farm.minute);
  const reloaded=Farm.normalize(farm);
  assert.deepEqual(reloaded.parcels[home],farm.parcels[home]);
  assert.equal(reloaded.gold,0);
});

for(const skill of ['farming','taming'])test('employer '+skill+' resumes without property and pays once',()=>{
  let farm=Farm.create();
  const actor={uid:'novice',gold:0,sk:{[skill]:0}};
  const nursery={kind:'farmnursery',r:1};
  const get=()=>Field.taskRequest(farm,actor,'rural-work',{entity:nursery},skill);
  const resolve=(req,quality=1)=>Field.resolve(farm,actor,req,quality,0,()=>{});
  const first=get();
  assert.ok(first);
  assert.match(resolve(first,0).message,/another attempt/);
  assert.ok(resolve(first).progress);
  assert.equal(get(),null);
  assert.equal(actor.gold,0);
  farm=Farm.normalize(farm);
  Farm.advance(farm,2*Farm.minute,()=>{});
  assert.equal(get(),null);
  assert.equal(Careers.work(farm,actor,2,skill),null);
  assert.equal(Careers.creditWalk(farm,actor.uid,2,2*Farm.minute),0);
  assert.equal(Careers.creditWalk(farm,actor.uid,1,2*Farm.minute),2*Farm.minute);
  const second=get();
  assert.ok(resolve(second).progress);
  Farm.advance(farm,2*Farm.minute,()=>{});
  assert.equal(resolve(second),null);
  assert.equal(get(),null);
  assert.equal(Careers.creditWalk(farm,actor.uid,1,2*Farm.minute),2*Farm.minute);
  const final=get();
  assert.match(resolve(final).message,/25 gold/);
  assert.equal(resolve(final),null);
  assert.equal(actor.gold,25);
  assert.equal(Farm.tileCount(farm),0);
  assert.equal(farm.stable.capacity,0);
  assert.equal(actor.farmGoods,undefined);
});

test('nursery and town wages serialize across roles, travel and legacy saves',()=>{
  const actor={uid:'master',gold:0,sk:{farming:95,taming:95}};
  const farm=Farm.normalize({...Farm.create(),serial:2,rural:{buyers:{},work:{master:{
    farming:{id:1,region:4,tier:4,stage:2,season:'winter',next:1},
    taming:{id:2,region:4,tier:4,stage:1,season:'winter',next:1},
  }}}});
  const work=(skill,order=false)=>Careers.work(farm,actor,4,skill,climate('spring').calendar,order);
  const tick=elapsed=>Farm.advance(farm,elapsed,()=>{});
  tick(60*Farm.minute);
  assert.equal(work('farming'),null);
  assert.equal(work('taming'),null);
  assert.equal(Careers.creditWalk(farm,'other-slot',4,10*Farm.minute),0);
  assert.equal(Careers.creditWalk(farm,actor.uid,5,10*Farm.minute),0);
  assert.equal(Careers.creditWalk(farm,actor.uid,4,10*Farm.minute,true),0);
  assert.equal(work('farming',true),null);
  assert.equal(Careers.activeWork(farm,actor.uid).skill,'farming');
  assert.equal(Careers.creditWalk(farm,actor.uid,4,11*Farm.minute),10*Farm.minute);
  assert.equal(Careers.creditWalk(farm,actor.uid,4,Farm.minute),0);
  assert.equal(Farm.normalize(farm).rural.work.master.farming.walked,10*Farm.minute);
  assert.equal(farm.rural.work.master.taming.walked,undefined);
  const request=work('farming');
  assert.equal(request.wage,510);
  assert.equal(Careers.complete(farm,actor,request,1,true),null);
  farm.rural.trade={period:Careers.period(farm),spent:1};
  assert.equal(Careers.complete(farm,actor,request,1),null);
  tick(12*Farm.minute);
  assert.equal(Careers.complete(farm,actor,request,1).paid,510);
  assert.equal(Careers.remaining(farm),0);
  assert.equal(Careers.complete(farm,actor,request,1),null);
  assert.equal(Careers.activeWork(farm,actor.uid).skill,'taming');
  assert.equal(Careers.cancel(farm,actor.uid,'taming',1),false);
  assert.equal(Careers.cancel(farm,actor.uid,'taming',2),true);
  assert.equal(work('farming'),null);
  tick(5*Farm.minute);
  assert.equal(work('taming',true),null);
  assert.equal(work('taming').wage,25);
  assert.equal(actor.gold,510);
});

test('nursery apprentice wages reduce the crop and placement buyer purse',()=>{
  const farm=Farm.create(), actor={uid:'worker',gold:0,sk:{farming:95,taming:95}};
  const work=skill=>Careers.work(farm,actor,1,skill);
  for(let stage=0;stage<3;stage++){
    const request=work('taming');
    assert.ok(request);
    assert.equal(request.wage,25);
    assert.ok(Careers.complete(farm,actor,request,1));
    if(stage<2){
      assert.equal(work('farming'),null);
      assert.equal(Careers.creditWalk(farm,actor.uid,1,2*Farm.minute),2*Farm.minute);
    }
  }
  assert.equal(work('farming'),null);
  assert.equal(actor.gold,25);
  assert.equal(Careers.remaining(farm),235);
});

test('night and twilight windows preserve paid sightings and avoid out-of-window pity',()=>{
  const farm=Farm.create(), night={season:'spring',phase:'night',day:4};
  const specs=calendar=>Field.populate(farm,4,()=>[50,50],()=>0,()=>{},undefined,{calendar,region:4});
  const owl=specs(night).find(spec=>spec.species==='a22');
  assert.ok(owl);
  assert.equal(specs({...night,phase:'day'}).some(spec=>spec.species==='a22'),false);
  assert.equal(farm.sightings.a22.life,owl.life);
  farm.sightings.a22.attempt={owner:'tamer',step:1};
  assert.equal(specs({...night,phase:'dawn'}).find(spec=>spec.species==='a22').life,owl.life);
  assert.equal(Wildlife.activity('hawk',{calendar:night}).eligible,false);
  assert.equal(Wildlife.activity('a24',{calendar:{...night,phase:'dusk'}}).eligible,true);
});

test('a full daytime roster frees a night slot without retiring any existing sighting',()=>{
  const farm=Farm.create();
  farm.serial=3;
  for(const [index,species] of ['pony','a21','a23'].entries())
    farm.sightings[species]={life:index+1,pos:[41+index,23],until:Farm.day};
  farm.draws.a22={next:0,misses:0,readyAt:0};
  const visible=phase=>Field.populate(farm,4,(_region,id)=>id==='a22'?[38,26]:null,()=>0,()=>{},undefined,
    {calendar:{season:'spring',day:5,phase},region:4}).filter(item=>item.kind==='farmwild');
  assert.equal(visible('day').length,3);
  const night=visible('night').map(item=>item.species);
  assert.equal(night.length,3);
  assert.ok(night.includes('a22'));
  assert.equal(farm.sightings.a23.life,3);
});

test('legal cave sighting is not duplicated across caves or moved from a paid attempt',()=>{
  const farm=Farm.create();
  const site=id=>({id,resolve:(_region,species)=>species==='a29'?[18,22]:null});
  const first=Field.populateCave(farm,6,site('cave-one'),()=>0,()=>{},climate('spring').calendar);
  const bat=first.find(spec=>spec.species==='a29');
  assert.ok(bat);
  farm.sightings.a29.attempt={owner:'tamer',step:1};
  assert.equal(Field.populateCave(farm,6,site('cave-two'),()=>0,()=>{},null).length,0);
  assert.equal(farm.sightings.a29.life,bat.life);
});

test('a regional foster reservation survives expiry and does not occupy a paid stall',()=>{
  const farm=Farm.create(), actor={uid:'novice',gold:12,sk:{taming:0},farmGoods:{'crop:oats':1}};
  assert.equal(Careers.rentFoster(farm,actor,4,Farm.day),true);
  assert.equal(Careers.fosterFree(farm,actor,2),false);
  farm.sightings.pony={life:5,pos:[80,55]};
  const page={view:'tame',entity:{r:4,species:'pony',life:5}};
  const req=Field.taskRequest(farm,actor,'offer',page,'crop:oats');
  let result=Field.resolve(farm,actor,req,1,0,()=>{});
  assert.equal(farm.sightings.pony.attempt.foster,actor.uid);
  farm.time=Farm.day;
  const loaded=Farm.normalize(farm);
  assert.equal(loaded.sightings.pony.attempt.foster,actor.uid);
  while(!result.tamed)result=Field.resolve(loaded,actor,result.next,1,0,()=>{});
  assert.equal(loaded.stable.animals[5].foster,actor.uid);
  assert.equal(Careers.fosterFree(loaded,actor,4),false);
  loaded.stable.capacity=1;
  assert.equal(Farm.stallFree(loaded),true);
});

test('a winter goose relocates with the same life and a paid attempt stays in place',()=>{
  const farm=Farm.create(), world={calendar:{season:'winter',phase:'day',day:2},region:2};
  farm.sightings.a23={life:49,pos:[12,18],until:Farm.day};
  farm.serial=49;
  const specs=Field.populate(farm,2,(_r,id)=>id==='a23'?[30,21]:null,()=>0,()=>{},undefined,world);
  assert.deepEqual(specs.find(row=>row.species==='a23').pos,[30,21]);
  assert.equal(farm.sightings.a23.life,49);
  farm.sightings.a23.attempt={owner:'keeper',step:1};
  const kept=Field.populate(farm,2,()=>null,()=>0,()=>{},undefined,{...world,calendar:{season:'spring',phase:'day'}});
  assert.ok(kept.some(row=>row.species==='a23'&&row.life===49));
});

test('winter job terms stay locked when a saved foster job crosses into spring',()=>{
  const farm=Farm.create(), actor={uid:'novice',gold:0,sk:{taming:0}};
  const winter=Careers.work(farm,actor,1,'taming',climate('winter').calendar);
  assert.equal(winter.label,'Prepare a recovery stall');
  assert.equal(Careers.complete(farm,actor,winter,1).stage,1);
  const loaded=Farm.normalize(farm);
  Farm.advance(loaded,2*Farm.minute,()=>{});
  assert.equal(Careers.work(loaded,actor,1,'taming',climate('spring').calendar),null);
  Careers.creditWalk(loaded,actor.uid,1,2*Farm.minute);
  const resumed=Careers.work(loaded,actor,1,'taming',climate('spring').calendar);
  assert.equal(resumed.label,'Feed an animal recovering from the cold');
  assert.equal(resumed.wage,winter.wage);
  assert.equal(resumed.season,'winter');
});

test('crop order choices follow local wild habitat and allow covered production',()=>{
  assert.deepEqual(Farm.seasons.orderCrops(Farm.crops,95,climate('winter',4),{wild:true}),['oats']);
  assert.ok(Farm.seasons.orderCrops(Farm.crops,95,climate('winter',7),{wild:true}).includes('barley'));
  assert.deepEqual(Farm.seasons.orderCrops(Farm.crops,0,climate('winter',4)),[]);
  assert.deepEqual(Farm.seasons.orderCrops(Farm.crops,0,climate('winter',4),{covered:true}),['oats']);
  const preview=Farm.seasons.preview('pear',{crop:{elapsed:13*Farm.minute}},climate('summer',5),Farm.crops.pear);
  assert.equal(preview.blossom,true);
  assert.equal(preview.seedRecovery,25);
});

test('pausing worker renewal preserves assignments and the already paid shift through reload',()=>{
  const farm=Farm.create();
  farm.gold=60;
  const tile={id:Farm.tileId('home','0,0'),soil:'tilled'};
  farm.parcels.home={tiles:{'0,0':tile},furrows:[]};
  assert(Farm.hire(farm));
  const id=Object.keys(farm.workers)[0];
  assert(Farm.assign(farm,id,tile.id));
  farm.workers[id].renew=false;
  const restored=Farm.normalize(farm);
  assert.equal(Farm.activeWorker(restored,tile.id),true);
  Farm.advance(restored,2*Farm.day,()=>{});
  assert.equal(restored.gold,48);
  assert.deepEqual(restored.workers[id].tiles,[tile.id]);
  assert.equal(Farm.activeWorker(restored,tile.id),false);
});

test('a cultivated lot needs timely care, recent work and the full physical delivery',()=>{
  const farm=Farm.create(), actor={uid:'grower',gold:0,sk:{farming:95},farmGoods:{'crop:oats':8}};
  const spring=climate('spring',4).calendar;
  const offer=(life,region=4)=>Careers.cropOffer(farm,actor,region,life,spring,Farm.crops,Farm.reference);
  const settle=(review,region=4)=>Careers.deliverCrop(farm,actor,region,review,spring,Farm.crops,Farm.reference,Farm.change);
  assert.equal(offer(1),null);
  assert.equal(Careers.recordCrop(farm,actor,{plant:{id:'oats',life:1,carer:actor.uid,careWait:4*Farm.minute},
    quantity:3,region:4,quality:1}),false);
  assert.equal(Careers.recordCrop(farm,actor,{plant:{id:'oats',life:1,carer:actor.uid},
    quantity:3,region:4,quality:1}),true);
  const quote=offer(1);
  assert.equal(offer(1,3),null);
  assert.equal(settle({...quote,life:1,price:quote.price+1}),false);
  assert.equal(settle({...quote,life:1,period:quote.period+1}),false);
  actor.farmGoods['crop:oats']=2;
  assert.equal(settle({...quote,life:1}),false);
  assert.equal(farm.gold,0);
  actor.farmGoods['crop:oats']=8;
  assert.equal(settle({...quote,life:1}),true);
  assert.equal(actor.farmGoods['crop:oats'],5);
  assert.equal(farm.gold,quote.price);
  assert.equal(settle({...quote,life:1}),false);
});

test('a cultivated lot reserved for an order cannot also earn the wholesale payment',()=>{
  const farm=Farm.create(),actor={uid:'grower',sk:{farming:95},farmGoods:{'crop:oats':50}};
  for(const life of [1,2,3])assert.equal(Careers.recordCrop(farm,actor,{
    plant:{id:'oats',life,carer:actor.uid},quantity:3,region:4,quality:1}),true);
  const career={evidence:{kind:'crop',id:'1'}},order={evidence:[{kind:'crop',id:'2'}]};
  for(const life of [1,2,3])assert.equal(Careers.reserveCrop(farm,actor,life,career,order),life!==3);
  const saved=Farm.normalize(structuredClone(farm));
  assert.deepEqual(Careers.cropLots(saved,actor.uid).map(lot=>lot.life),[3]);
  assert.equal(actor.farmGoods['crop:oats'],50);
});

test('trained placements share the crop buyer ceiling across towns, season and reload',()=>{
  const farm=Farm.create(), actor={uid:'keeper',gold:80,sk:{taming:95,farming:95},farmGoods:{'crop:oats':6}};
  const pony=Farm.animals.pony, calendar=climate('spring',4).calendar;
  const animal=farm.stable.animals[1]={species:'pony',rider:null,cargo:{},
    earned:{owner:actor.uid,region:4,rank:95,nextTraining:0}};
  const train=()=>Careers.train(farm,actor,animal,()=>Farm.spendFood(actor,'crop:oats'));
  assert.equal(train(),true);
  assert.equal(train(),false);
  farm.time+=90000;
  assert.equal(train(),true);
  assert.equal(actor.farmGoods['crop:oats'],4);
  const old=Farm.normalize(farm);
  assert.equal(old.stable.animals[1].earned.rank,95);
  const sale=Careers.quote(old,4,old.stable.animals[1],calendar,pony);
  assert.ok(sale>150);
  assert.equal(Careers.place(old,4,1,sale,calendar,pony,Farm.day,Careers.period(old)+1),false);
  assert(Careers.place(old,4,1,sale,calendar,pony,Farm.day));
  assert.equal(old.stable.animals[1],undefined);
  const left=Careers.remaining(old);
  assert.ok(left<260);
  const seeded=Farm.normalize(old);
  assert.equal(Careers.remaining(seeded),left);
  assert.equal(Careers.recordCrop(seeded,actor,{plant:{id:'oats',life:2,carer:actor.uid},region:3,quantity:3,quality:1}),true);
  const lot=Careers.cropOffer(seeded,actor,3,2,climate('winter',3).calendar,Farm.crops,Farm.reference);
  assert(Careers.deliverCrop(seeded,actor,3,{...lot,life:2},climate('winter',3).calendar,Farm.crops,Farm.reference,Farm.change));
  assert.equal(Careers.remaining(seeded),left-lot.price);
  seeded.time=Farm.day;
  assert.equal(Careers.remaining(seeded),260);
});

test('lifting a dormant bed trades one invested planting for one seed only',()=>{
  const farm=Farm.create(),bag={'seed:oats':1},tile={soil:'tilled'};
  farm.gold=1;
  assert(Farm.sow(farm,tile,bag,'oats',0,climate('spring')));
  assert.equal(Farm.liftDormant(tile,bag,climate('spring'),100),false);
  assert.equal(Farm.liftDormant(tile,bag,climate('winter'),0),false);
  assert.equal(Farm.liftDormant(tile,bag,climate('winter'),100),true);
  assert.equal(Farm.liftDormant(tile,bag,climate('winter'),100),false);
  assert.equal(bag['seed:oats'],1);
  assert.equal(farm.gold,0);
});

test('annual rural routes reach their estate bands without a mixed commercial premium',()=>{
  const {runtime,routes,simulate}=require('./balance/rural-income-study.cjs');
  const native=runtime(require('node:path').resolve(__dirname,'../..'));
  const rates=Object.fromEntries(routes.filter(route=>[
    'staffed farm','irrigated estate','active farmer','active tamer','active farm and tame',
  ].includes(route.name)).map(route=>[route.name,[73129,90191,30299]
    .map(seed=>simulate(route,seed,native).netPerHour).reduce((sum,rate)=>sum+rate,0)/3]));
  assert.ok(rates['staffed farm']>=60&&rates['staffed farm']<=130,JSON.stringify(rates));
  assert.ok(rates['irrigated estate']>=130&&rates['irrigated estate']<=250,JSON.stringify(rates));
  assert.ok(rates['active farm and tame']<=1.15*Math.max(rates['active farmer'],rates['active tamer']),JSON.stringify(rates));
});

test('permanent placement checks current cargo, rider, price and buyer interval',()=>{
  const farm=Farm.create(), species=Farm.animals.pony;
  const animal={species:'pony',rider:null,cargo:{},training:1,stall:'stall-1'};
  farm.stable.animals['12']=animal;
  const quote=Careers.quote(farm,4,animal,climate('spring').calendar,species);
  assert.equal(quote,67);
  animal.rider='tamer';
  assert.equal(Careers.place(farm,4,'12',quote,climate('spring').calendar,species,Farm.day),false);
  animal.rider=null;
  animal.cargo={'crop:oats':1};
  assert.equal(Careers.place(farm,4,'12',quote,climate('spring').calendar,species,Farm.day),false);
  animal.cargo={};
  assert.equal(Careers.place(farm,4,'12',quote-1,climate('spring').calendar,species,Farm.day),false);
  assert.equal(Careers.place(farm,4,'12',quote,climate('spring').calendar,species,Farm.day),true);
  assert.equal(Careers.place(farm,4,'12',quote,climate('spring').calendar,species,Farm.day),false);
  assert.equal(Careers.quote(farm,4,animal,climate('winter').calendar,species),0);
  assert.equal(farm.gold,quote);
});
