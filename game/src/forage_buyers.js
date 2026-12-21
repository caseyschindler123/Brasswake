/* Local purchases of documented wild harvests. Raw stock alone cannot earn a lot payment. */
const ForageBuyers = (() => {
  const ecology = typeof OutdoorEcology==='undefined'?require('./outdoor_ecology'):OutdoorEcology;
  const markets = typeof RegionalMarkets==='undefined'?require('./regional_markets'):RegionalMarkets;
  const customers = Object.freeze({
    farmmarket:Object.freeze({id:'kitchen',name:'Preserver',work:'Clean and preserve',fee:2}),
    stallkeep:Object.freeze({id:'herbalist',name:'Herbal buyer',work:'Identify and label',fee:3}),
  });
  const ceilings=[24,44,69,89,100,120];
  const prices=[17,24,35,50,67,83];
  const shelfLife=24*60000;
  const maximumLots=18;
  const customer=kind=>Object.hasOwn(customers,kind)?customers[kind]:null;
  const validRegion=region=>Number.isInteger(region)&&region>=1&&region<=8;
  function product(species) {
    const row=ecology.species(species)||ecology.species('plant-'+species);
    if(!row||row.category==='fish'||['Study XP','Vision','Mastery'].includes(row.use))return null;
    const key=row.native?'crop:'+row.key:ecology.specimen(row.id);
    const kitchen=row.use==='Cook'||row.native&&['oats','carrot','pear','barley'].includes(row.key);
    return {key,name:row.name,buyer:kitchen?'kitchen':'herbalist',band:row.band};
  }
  function lots(actor,time) {
    if(!Number.isSafeInteger(time)||time<0||!Array.isArray(actor?.forageLots))return [];
    return actor.forageLots.filter(lot=>lot&&Number.isSafeInteger(lot.life)&&lot.life>0&&
      validRegion(lot.region)&&Number.isSafeInteger(lot.at)&&lot.at>=0&&lot.at<=time&&time-lot.at<shelfLife&&
      Number.isInteger(lot.rank)&&lot.rank>=0&&lot.rank<=120&&Number.isFinite(lot.quality)&&
      lot.quality>=.7&&lot.quality<=1&&Number.isSafeInteger(lot.quantity)&&lot.quantity>0&&lot.quantity<=20&&
      product(lot.species)).slice(-maximumLots);
  }
  function record(actor,{lot:life,specimen:species,samples:quantity,activity},source,{region,time,quality,rank,career,order,nursery}) {
    const reserved=row=>row?.kind==='field'&&row.id===String(life);
    if(reserved(career?.evidence)||order?.evidence?.some(reserved))return false;
    if(activity!=='field'||!source||source==='1:reid-oats'||!product(species)||!validRegion(region)||
      !Number.isSafeInteger(life)||life<1||!Number.isSafeInteger(time)||time<0||!Number.isFinite(rank)||
      !Number.isSafeInteger(quantity)||quantity<1||quantity>20||!Number.isFinite(quality)||quality<.7||quality>1)return false;
    if(typeof source!=='string'||!/^[a-z0-9][a-z0-9:_.-]{0,105}$/i.test(source))return false;
    const recent=actor.forageSources;
    if(recent&&Object.hasOwn(recent,source)&&life<=recent[source])return false;
    const existing=lots(actor,time);
    if(existing.some(row=>row.life===life))return false;
    const sources=Object.entries(recent||{}).filter(([key])=>key!==source).slice(-255);
    actor.forageSources=Object.fromEntries([...sources,[source,life]]);
    // Classify the walk at harvest. Settling or cancelling a job later cannot
    // turn its samples into independent survey work, or take away earlier pay.
    const onShift=!!(career?.id||nursery?.record?.id);
    actor.forageLots=[...existing,{life,species,quantity,region,at:time,quality,onShift,rank:Math.max(0,Math.min(120,Math.floor(rank)))}]
      .slice(-maximumLots);
    return true;
  }
  function options(lot,buyer,context) {
    const item=product(lot.species);
    const rank=ceilings.findIndex(limit=>lot.rank<=limit);
    // A quarter covers grading the sample. The rest is for independent fieldwork.
    const earned=prices[rank]*(lot.onShift ? .25 : 1)*(.75+.25*(lot.quality-.7)/.3);
    const sizePremium=Math.min(5,Math.floor((lot.quantity-1)/3));
    // The appraisal pays for field documentation and a sample. Only the
    // sample portion follows the seasonal commodity price.
    const seasonal = 1 + .35*(markets.modifier('plants',context.calendar)-1);
    const base=Math.max(1,Math.round((earned+item.band+sizePremium-buyer.fee)*seasonal));
    return {buyer:'wild:'+lot.region+':'+buyer.id,product:'wild-lot',
      time:context.time,budget:540,max:3,base};
  }
  function quote(actor,state,kind,context,life) {
    const buyer=customer(kind);
    if(!buyer||!validRegion(context.region))return null;
    const lot=lots(actor,context.time).find(row=>row.life===life&&row.region===context.region);
    if(!lot)return null;
    const item=product(lot.species);
    if(item.buyer!==buyer.id)return null;
    const purchase=options(lot,buyer,context);
    const market=markets.quote(state,purchase);
    return {lot,item,buyer,purchase,market,available:actor.farmGoods?.[item.key]>0&&market.max>0};
  }
  function offers(actor,state,kind,context) {
    return lots(actor,context.time).flatMap(lot=>{
      const offer=quote(actor,state,kind,context,lot.life);
      return offer?[offer]:[];
    });
  }
  function settle(actor,state,kind,context,reviewed,changeGoods) {
    const offer=quote(actor,state,kind,context,reviewed?.life);
    const cash=offer?.market.price;
    if(!offer?.available||cash!==reviewed.price||offer.market.period!==reviewed.period||
      !Number.isSafeInteger(actor.gold)||!Number.isSafeInteger(actor.gold+cash))return false;
    // The host runs these mutations in its existing atomic farm save transaction.
    const stock={...actor.farmGoods};
    if(!changeGoods(stock,offer.item.key,-1)||!markets.charge(state,offer.purchase,1,offer.market))return false;
    actor.farmGoods=stock;
    actor.forageLots=lots(actor,context.time).filter(lot=>lot.life!==offer.lot.life);
    actor.gold+=cash;
    return {cash,product:offer.item.key,life:offer.lot.life};
  }
  return {customer,product,lots,record,quote,offers,settle};
})();
if (typeof module !== 'undefined') module.exports = ForageBuyers;
