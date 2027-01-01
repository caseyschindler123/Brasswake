/* Boat custody. Call mutating functions inside the game's save transaction. */
const BoatCargo = (() => {
  const boats=typeof PersonalBoats==='undefined'?require('./personal_boats'):PersonalBoats;
  const mass=()=>typeof ItemMass==='undefined'?require('./item_mass'):ItemMass;
  const casts=()=>typeof FishingCast==='undefined'?require('./fishing_cast'):FishingCast;
  const charters=()=>typeof BoatCharters==='undefined'?require('./boat_charters'):BoatCharters;
  const originKinds=Object.freeze({
    pack:'pack', timedFish:'timed-fish', timedRig:'timed-rig',
    timedFind:'timed-find', namedSalvage:'named-salvage',
  });
  const token=value=>typeof value==='string'&&/^[a-z0-9][a-z0-9:_.-]{0,119}$/i.test(value)&&
    !Object.hasOwn(Object.prototype,value);
  const whole=value=>Number.isSafeInteger(value)&&value>=0;
  const quantity=value=>whole(value)&&value>0;
  const atRevision=boat=>whole(boat.cargo?.revision)?boat.cargo.revision:0;
  const getHold=(actor,world,id)=>boats.owned(actor,world,id);
  const localRecords=(actor,world)=>actor.fishingRecords?.v===1&&
    actor.fishingRecords.owner===actor.uid&&Object.hasOwn(actor.fishingRecords.worlds||{},world)
      ?actor.fishingRecords.worlds[world]:null;
  const stock=(actor,world)=>localRecords(actor,world)?.stock||{};
  const catchItem=(actor,world,id)=>token(id)&&Object.hasOwn(stock(actor,world),id)?stock(actor,world)[id]:null;
  const copy=entry=>structuredClone(entry);

  function lookup(actor,world,boatId) {
    const boat=getHold(actor,world,boatId);
    return boat?Object.freeze({owner:boat.owner,world,boatId,hull:boat.hull,revision:atRevision(boat)}):null;
  }
  function pending(actor,world,boatId) {
    if(!getHold(actor,world,boatId))return null;
    const result=casts().pendingLanding?.(actor,world);
    return result?.destination?.boatId===boatId?result:null;
  }
  function entries(actor,world,boat) {
    const held=Array.isArray(boat.cargo?.entries)?boat.cargo.entries:[];
    const caught=Object.values(stock(actor,world))
      .filter(item=>item.boatId===boat.id)
      .map(item=>({id:item.catchId,ref:{kind:'catch',item},count:1}));
    return [...held,...caught];
  }
  function view(actor,world,boatId) {
    const boat=getHold(actor,world,boatId);
    if(!boat)return null;
    const {capacityGrams}=boats.classOf(boat.hull);
    const measured=entries(actor,world,boat).map(entry=>{
      const weight=mass().measure(entry.ref,entry.count);
      return {...copy(entry),weightMg:weight?.mg??null,estimated:weight?.estimated??false};
    });
    const usedMg=mass().sumMg(measured.map(entry=>entry.weightMg));
    return {...lookup(actor,world,boatId),capacityGrams,usedMg,
      freeMg:usedMg===null?null:Math.max(0,capacityGrams*1000-usedMg),
      entries:measured,pending:pending(actor,world,boatId)};
  }

  function quoteLoad(actor,world,boatId,ref,count=1) {
    const hold=view(actor,world,boatId);
    if(!hold)return {ok:false,reason:'boat'};
    const {revision,usedMg,freeMg,capacityGrams}=hold;
    const addedMg=mass().measureMg(ref,count);
    const reason=usedMg===null||addedMg===null?'weight':
      !mass().fitsMg(0,addedMg,capacityGrams)?'oversized':
      !mass().fitsMg(usedMg,addedMg,capacityGrams)?'full':null;
    return {ok:reason===null,reason,revision,usedMg,freeMg,capacityGrams,addedMg};
  }

  function fromPack(actor,world,ref,cargoId,count) {
    if(ref?.kind==='catch'){
      const item=catchItem(actor,world,cargoId);
      return item&&!item.boatId&&!item.pending&&!item.packedFor&&count===1?{ref:{kind:'catch',item},item}:null;
    }
    if(ref?.store==='inv'){
      const item=actor.inv?.find(item=>item.id===cargoId);
      return item&&!item.starterOwner&&count===1&&!Object.values(actor.eq||{}).includes(cargoId)
        ?{ref:{store:'inv',value:item},take:()=>actor.inv.splice(actor.inv.indexOf(item),1)}:null;
    }
    if(ref?.store==='rigs'){
      const local=localRecords(actor,world), owned=local?.gear?.[ref.key];
      const uses=(local?.equipped??'plain')===ref.key?1:0;
      return token(ref.key)&&whole(owned)&&count<=owned-uses
        ?{ref:{store:'rigs',key:ref.key},take:()=>{local.gear[ref.key]-=count;}}:null;
    }
    if(ref?.store==='bandages'){
      return whole(actor.bandages)&&count<=actor.bandages?
        {ref:{store:'bandages'},take:()=>{actor.bandages-=count;}}:null;
    }
    if(ref?.store==='coinage'){
      return ref.key==='gold'&&whole(actor.gold)&&count<=actor.gold
        ?{ref:{store:'coinage',key:'gold'},take:()=>{actor.gold-=count;}}:null;
    }
    if(!['farmGoods','food','mats','scr'].includes(ref?.store))return null;
    const owner=actor[ref.store];
    if(ref.store==='scr'&&ref.scrollId){
      const lot=charters().scrollLots(actor,world,ref.key).find(lot=>lot.id===ref.scrollId);
      return count===1&&lot&&owner?.[ref.key]>0?{ref:{store:'scr',key:ref.key},charter:lot.source,scrollId:lot.id,
        take:()=>charters().moveScroll(actor,world,ref.key,lot.id)}:null;
    }
    const reserved=ref.store==='scr'?charters().scrollLots(actor,world,ref.key).length:0;
    return token(ref.key)&&owner&&Object.hasOwn(owner,ref.key)&&whole(owner[ref.key])&&count<=owner[ref.key]-reserved
      ?{ref:{store:ref.store,key:ref.key},take:()=>{owner[ref.key]-=count;}}:null;
  }

  function rewardSource(actor,world,boatId,ref,cargoId,count,origin) {
    const {kind,castId,receiptId,sourceId}=origin;
    const named=kind===originKinds.namedSalvage;
    const timed=[originKinds.timedFish,originKinds.timedRig,originKinds.timedFind].includes(kind);
    if(!named&&!timed)return null;
    if(named&&(!token(receiptId)||!token(sourceId)||origin.boatId!==boatId))return null;
    if(timed){
      const dest=casts().landedReceipt?.(actor,world,castId)?.destination;
      if(dest?.access!=='boat'||dest.owner!==actor.uid||dest.world!==world||dest.boatId!==boatId)return null;
    }
    if(kind===originKinds.timedFish){
      const item=catchItem(actor,world,cargoId);
      return ref?.kind==='catch'&&item?.timed?.castId===castId&&!item.boatId&&!item.packedFor&&count===1
        ?{ref:{kind:'catch',item},item}:null;
    }
    if(ref?.kind==='catch'||kind===originKinds.timedRig&&(ref?.store!=='rigs'||count!==1||!token(sourceId)))return null;
    const identity=kind===originKinds.timedRig?[sourceId]:kind===originKinds.timedFind?[castId]
      :[receiptId,sourceId,cargoId];
    const claim=JSON.stringify([world,kind,...identity]);
    if(actor.boats?.cargoClaims?.includes(claim))return null;
    return {ref,claim};
  }

  function write(boat) {
    if(!boat.cargo)boat.cargo={revision:0,serial:0,entries:[]};
    boat.cargo.revision=atRevision(boat)+1;
    if(boat.trip)boat.trip.revision=boat.cargo.revision;
    return boat.cargo;
  }

  // Retain physical lots and claims. Only the destination hold's local row
  // keys change. Fish stay in their one stock record, keyed by catch ID.
  function switchProblem(actor,world,from,to){
    if(!from||!to||from===to||from.charterId||to.charterId||from!==boats.active(actor,world)||
      to!==getHold(actor,world,to.id)||!boats.validTrip(from))return 'Finish this voyage before switching.';
    if(casts().get?.(actor,world)||casts().pendingLanding?.(actor,world))return 'Finish fishing before switching.';
    const source=view(actor,world,from.id), target=view(actor,world,to.id);
    if(source.usedMg==null||target.freeMg==null||source.usedMg>target.freeMg)return 'The combined cargo is too heavy.';
    if(source.entries.some(entry=>entry.ref.item?.packedFor||entry.ref.item?.pending))return 'Collect the waiting catch first.';
    if([from,to].some(b=>b.cargo&&(!whole(b.cargo.serial)||!whole(b.cargo.revision)||
      !Array.isArray(b.cargo.entries)||!whole(b.cargo.serial+source.entries.length)||!whole(b.cargo.revision+1))))return 'Check the holds first.';
  }
  // Combine only ordinary interchangeable supplies. Catches, individual
  // equipment, settlement claims and charter lots retain separate identities.
  function putEntry(hold,entry){
    const plain=e=>!e.claim&&!e.charter&&!e.scrollId&&!e.ref?.scrollId&&
      ['bandages','coinage','mats','food','farmGoods','rigs','scr'].includes(e.ref?.store);
    const stack=plain(entry)&&hold.entries.find(e=>plain(e)&&e.ref.store===entry.ref.store&&
      e.ref.key===entry.ref.key&&quantity(e.count)&&quantity(e.count+entry.count));
    if(stack){stack.count+=entry.count;return stack.id;}
    const id='cargo-'+(++hold.serial);
    hold.entries.push({...entry,id});
    return id;
  }
  function switchCargo(actor,world,from,to,revision,targetRevision){
    if(switchProblem(actor,world,from,to)||atRevision(from)!==revision||atRevision(to)!==targetRevision)return false;
    const source=write(from),target=write(to);
    for(const entry of source.entries)putEntry(target,entry);
    source.entries=[];
    for(const item of Object.values(stock(actor,world)))if(item.boatId===from.id)item.boatId=to.id;
    return true;
  }

  // Origin is a trusted descriptor supplied by the settlement or dock
  // transaction. It is never decoded from a button or a network payload.
  function admitExact(actor,world,boatId,{ref,count=1,cargoId,origin,revision}={}) {
    const boat=getHold(actor,world,boatId);
    if(!boat)return {ok:false,reason:'boat'};
    if(!origin||!token(cargoId)||!quantity(count))return {ok:false,reason:'source'};
    if(revision!==atRevision(boat))return {ok:false,reason:'stale'};
    const source=origin.kind===originKinds.pack?fromPack(actor,world,ref,cargoId,count)
      :rewardSource(actor,world,boatId,ref,cargoId,count,origin);
    if(!source||boat.charterId&&origin.kind===originKinds.pack)return {ok:false,reason:'source'};
    const operation=origin.castId||origin.receiptId;
    const charter=source.charter||charters().origin(actor,world,boatId,operation);
    if(boat.charterId&&!charter&&!charters().reserved(actor,world,boatId,operation))return {ok:false,reason:'source'};
    if(source.ref?.store==='inv'){
      const itemId=source.ref.value?.id;
      if(!token(itemId)||itemId!==cargoId||boats.boats(actor,world).some(b=>
        entries(actor,world,b).some(e=>e.ref?.store==='inv'&&e.ref.value?.id===itemId))||
        source.claim&&actor.inv?.some(item=>item.id===itemId))return {ok:false,reason:'source'};
    }
    const quote=quoteLoad(actor,world,boatId,source.ref,count);
    if(!quote.ok)return quote;
    const payload=source.item?null:copy(source.ref);
    if(charter && payload?.store==='inv')payload.value.charter=charter;
    const hold=write(boat);
    let entryId=source.item?.catchId;
    if(source.item)source.item.boatId=boatId;
    else{
      entryId=putEntry(hold,{ref:payload,count,...(source.claim?{claim:source.claim}:{}),...(charter?{charter}:{}),
        ...(source.scrollId?{scrollId:source.scrollId}:{})});
    }
    source.take?.();
    if(source.claim)(actor.boats.cargoClaims||=[]).push(source.claim);
    return {ok:true,entryId,usedMg:quote.usedMg+quote.addedMg,freeMg:quote.freeMg-quote.addedMg,
      revision:hold.revision};
  }

  const isHeldCatch=(actor,world,id)=>quantity(catchItem(actor,world,id)?.boatId);

  function packSources(actor,world) {
    const result=[];
    for(const item of actor.inv||[])result.push({id:item.id,ref:{store:'inv',value:item},count:1});
    for(const item of Object.values(stock(actor,world)))
      if(!item.boatId&&!item.pending&&!item.packedFor)result.push({id:item.catchId,ref:{kind:'catch',item},count:1});
    for(const store of ['farmGoods','food','mats','rigs','scr']){
      const source=store==='rigs'?localRecords(actor,world)?.gear:actor[store];
      for(const [key,count] of Object.entries(source||{})){
        result.push({id:store+':'+key,ref:{store,key},count});
        if(store==='scr')for(const lot of charters().scrollLots(actor,world,key))
          result.push({id:'charter-scroll:'+lot.id,ref:{store,key,scrollId:lot.id},count:1});
      }
    }
    if(quantity(actor.bandages))result.push({id:'bandages',ref:{store:'bandages'},count:actor.bandages});
    if(quantity(actor.gold))result.push({id:'carried-gold',ref:{store:'coinage',key:'gold'},count:actor.gold});
    return result.flatMap(({id,ref,count})=>{
      const max=ref.store==='scr'&&!ref.scrollId?count-charters().scrollLots(actor,world,ref.key).length:
        ref.store==='rigs'&&(localRecords(actor,world)?.equipped??'plain')===ref.key?count-1:count;
      const eligible=quantity(max)&&fromPack(actor,world,ref,id,max);
      const weight=eligible&&mass().measure(ref,1);
      return weight?[{id,ref:copy(ref),count:max,weightMg:weight.mg,estimated:weight.estimated}]:[];
    });
  }

  function findRoom(actor,world,entry,count) {
    const {ref}=entry;
    if(ref.kind==='catch'){
      const item=catchItem(actor,world,entry.id);
      if(!item||item.packedFor||count!==1)return null;
      const kit=typeof ProfessionInventory!=='undefined'&&ProfessionInventory.view(actor,world,'fishing');
      if(kit?.tier){
        const count=Object.values(stock(actor,world)).filter(other=>!other.boatId&&!other.pending).length;
        if(count>=kit.limits.catches)return null;
      }
      const used=Object.values(stock(actor,world)).filter(other=>!other.boatId&&!other.pending&&
        other.consignment===item.consignment).length;
      return used<(item.consignment?24:100)?()=>{delete item.boatId;}:null;
    }
    if(ref.store==='inv'){
      const pack=actor.inv||[];
      return count===1&&pack.length<60&&!pack.some(item=>item.id===ref.value.id)
        ?()=>{(actor.inv||=[]).push(ref.value);}:null;
    }
    if(ref.store==='coinage'&&ref.key==='gold'){
      return whole(actor.gold)&&count<=Number.MAX_SAFE_INTEGER-actor.gold?()=>{actor.gold+=count;}:null;
    }
    if(ref.store==='rigs'){
      const local=localRecords(actor,world);
      const existing=local?.gear?.[ref.key]??0;
      return local&&whole(existing)&&count<=30-existing?()=>{(local.gear||={})[ref.key]=existing+count;}:null;
    }
    if(ref.store==='bandages'){
      const before=actor.bandages??0;
      return whole(before)&&count<=Number.MAX_SAFE_INTEGER-before?()=>{actor.bandages=before+count;}:null;
    }
    if(!['farmGoods','food','mats','scr'].includes(ref.store)||!token(ref.key))return null;
    const previous=actor[ref.store]?.[ref.key]??0;
    if(ref.store==='farmGoods'&&Object.values(actor.farmGoods||{}).reduce((n,value)=>n+value,0)+count>100)return null;
    return whole(previous)&&count<=Number.MAX_SAFE_INTEGER-previous
      ?()=>{
        if(ref.store==='scr'&&entry.charter)charters().receiveScroll(actor,world,ref.key,entry.charter,entry.scrollId||entry.id);
        (actor[ref.store]||={})[ref.key]=previous+count;
      }:null;
  }

  // Only the market sees these catches. Keep recipes, meals, orders and
  // the Bag limited to carried stock. Revalidate custody inside farmCommit.
  function marketCatches(actor,world){
    const held=new Map(boats.boats(actor,world).filter(b=>b.stowed&&!b.charterId).map(b=>[b.id,b]));
    if(!held.size)return [];
    const result=[];
    for(const item of Object.values(stock(actor,world))){
      const boat=held.get(item.boatId);
      if(!boat||item.pending||item.charter||item.packedFor||!token(item.catchId))continue;
      result.push({...item,sourceHold:boats.label(boat),holdRevision:atRevision(boat)});
    }
    return result;
  }
  function sellCatch(actor,world,selection,revision,marketGross){
    const {boatId,catchId,holdRevision}=selection;
    const boat=getHold(actor,world,boatId),item=catchItem(actor,world,catchId);
    if(!boat?.stowed||boat.charterId||!item||item.boatId!==boatId||item.catchId!==catchId||
      item.pending||item.charter||item.packedFor||holdRevision!==atRevision(boat)||!whole(holdRevision+1))return null;
    const records=typeof FishingRecords==='undefined'?require('./fishing_records'):FishingRecords;
    delete item.boatId;
    try{
      const result=records.sell(actor,world,catchId,revision,marketGross);
      if(result)write(boat);
      return result;
    }finally{
      if(catchItem(actor,world,catchId)===item)item.boatId=boatId;
    }
  }
  function salvagePrice(entry) {
    if(entry?.ref?.store!=='fishingFinds' || !['pearl-oyster','old-coin'].includes(entry.ref.key) ||
        !quantity(entry.ref.quote) || entry.count!==1 || !entry.claim)return null;
    try{
      return JSON.parse(entry.claim)[1]===originKinds.namedSalvage?entry.ref.quote:null;
    }catch{return null;}
  }

  // The caller must confirm current dock access and run applyTransfer inside
  // the same transaction as all other boat and fishing operations.
  function planTransfer(actor,world,{boatId,revision,from,to,selection,saleRevision}={}) {
    const boat=getHold(actor,world,boatId);
    if(!boat)return {ok:false,reason:'boat'};
    if(atRevision(boat)!==revision)return {ok:false,reason:'stale'};
    if(!selection||!token(selection.id)||!quantity(selection.count))return {ok:false,reason:'selection'};
    const loading=from==='pack'&&to==='hold';
    const selling=from==='hold'&&to==='market';
    if(!loading&&!selling&&!(from==='hold'&&to==='pack'))return {ok:false,reason:'destination'};
    const {id,count}=selection;
    const entry=(loading?packSources(actor,world):entries(actor,world,boat)).find(value=>value.id===id);
    if(!entry||count>entry.count)return {ok:false,reason:'selection'};
    if(loading){
      if(boat.charterId)return {ok:false,reason:'destination'};
      const quote=quoteLoad(actor,world,boatId,entry.ref,count);
      if(!quote.ok)return quote;
    }else if(selling){
      const price=salvagePrice(entry);
      const split=price===null?null:charters().quoteSale(actor,world,entry.charter,price);
      if(!split||count!==1||!whole(actor.gold)||split.net>Number.MAX_SAFE_INTEGER-actor.gold||
          entry.charter&&saleRevision!==split.revision)
        return {ok:false,reason:'market'};
      return {ok:true,boatId,revision,from,to,selection:{id,count},ref:copy(entry.ref),price,split};
    }else if(!findRoom(actor,world,entry,count))return {ok:false,reason:'pack'};
    return {ok:true,boatId,revision,from,to,selection:{id,count},ref:copy(entry.ref)};
  }

  function applyTransfer(actor,world,plan) {
    const checked=planTransfer(actor,world,plan);
    if(!checked.ok)return checked;
    const {boatId,revision,from,selection,ref}=checked,{id,count}=selection;
    if(from==='pack')return admitExact(actor,world,boatId,{ref,count,cargoId:id,origin:{kind:'pack'},revision});
    const boat=getHold(actor,world,boatId);
    const entry=entries(actor,world,boat).find(value=>value.id===id);
    if(checked.to==='market'){
      const sale=charters().settleSale(actor,world,entry.charter,'salvage:'+boatId+':'+id,checked.price,checked.split.revision);
      if(!sale)return {ok:false,reason:'market'};
      actor.gold+=sale.net;
    }
    else findRoom(actor,world,entry,count)();
    const hold=write(boat);
    if(entry.ref.kind!=='catch'){
      if(count===entry.count)hold.entries.splice(hold.entries.indexOf(entry),1);
      else entry.count-=count;
    }
    return {ok:true,revision:hold.revision,...(checked.to==='market'?{gold:checked.split.net}:{})};
  }

  // Return a guarded plan only. The settlement owner applies releases and
  // its own keep/release decision inside the one existing transaction.
  function resolvePending(actor,world,{boatId,castId,revision,decision,releaseIds=[],stage='catch'}={}) {
    if(!['keep','release','leave'].includes(decision)||!Array.isArray(releaseIds)||
      new Set(releaseIds).size!==releaseIds.length||decision!=='keep'&&releaseIds.length)
      return {ok:false,reason:'selection'};
    const hold=view(actor,world,boatId);
    if(!hold||hold.pending?.castId!==castId||(hold.pending.stage??'catch')!==stage)return {ok:false,reason:'cast'};
    if(hold.revision!==revision)return {ok:false,reason:'stale'};
    const selected=releaseIds.map(id=>hold.entries.find(entry=>entry.id===id));
    if(selected.some(entry=>entry?.ref?.kind!=='catch'||entry.ref.item.packedFor||entry.weightMg===null))
      return {ok:false,reason:'selection'};
    return {ok:true,boatId,castId,revision,decision,stage,releaseIds:[...releaseIds],
      releasedMg:mass().sumMg(selected.map(entry=>entry.weightMg))};
  }
  function applyReleasePlan(actor,world,plan) {
    const checked=resolvePending(actor,world,plan);
    if(!checked.ok)return checked;
    if(checked.releaseIds.length){
      for(const id of checked.releaseIds)delete stock(actor,world)[id];
      write(getHold(actor,world,checked.boatId));
    }
    return {...checked,revision:atRevision(getHold(actor,world,checked.boatId))};
  }

  return Object.freeze({originKinds,lookup,view,pending,quoteLoad,admitExact,isHeldCatch,packSources,switchProblem,switchCargo,
    marketCatches,sellCatch,planTransfer,applyTransfer,resolvePending,applyReleasePlan,salvagePrice});
})();
if(typeof module!=='undefined')module.exports=BoatCargo;
