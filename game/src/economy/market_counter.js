/* Transaction adapter for specialist, book and monastery catalogues.
   No offer carries a live reference through a menu transition. */
const MarketCounter = (() => {
  const market=typeof module==='undefined'?WorldMarket:require('./world_market');
  const appraisal=typeof module==='undefined'?MarketAppraisal:require('./market_appraisal');
  const advancement=typeof module==='undefined'?AdvancementRewards:require('../advancement_rewards');
  const levels=typeof module==='undefined'?CharacterLevels:require('../character_levels');
  const transactions=typeof module==='undefined'?WorldTransaction:require('../world_transaction');
  const roles=['weaponsmith','fletcher','armorer','clothier','bookseller','monastery','jeweler'];
  const feeKey=lot=>lot.store+':'+lot.key;
  const count=(actor,lot)=>lot.store==='scr'?actor.scr?.[lot.key]||0:actor[lot.store]||0;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const room=(actor,lot)=>!lot.item || (!actor.inv.some(item=>item.id===lot.key)&&
    !actor.bank?.items?.some(item=>item.id===lot.key));
  // Repeat purchases of a stack use the lowest paid basis first. Moving the
  // stack between personal custody stores does not erase this ceiling.
  function useBasis(actor,store,key) {
    const id=store+':'+key, paid=actor.marketCosts?.[id];
    if(paid && --paid.count<=0)delete actor.marketCosts[id];
  }
  function transfer(actor,row,bought) {
    const {lot}=row;
    if(!bought && lot.legacy){
      (actor.pscr||=[]).push(structuredClone(lot.legacy));
    }else if(lot.item){
      const item=structuredClone(lot.item);
      delete item.marketOrigin;
      if(bought){
        item.shopBasis=Math.min(item.shopBasis??row.ask,row.ask);
        item.shopPrice=row.ask;
        item.secondhand=row.serial;
      }
      actor.inv.push(item);
    }else{
      const target=lot.store==='scr'?(actor.scr||={}):actor;
      target[lot.key]=(target[lot.key]||0)+1;
      if(bought || lot.basis){
        const costs=actor.marketCosts||={}, id=feeKey(lot), paid=costs[id];
        costs[id]={count:(paid?.count||0)+1,basis:Math.min(paid?.basis??Infinity,
          lot.basis??Infinity,bought?row.ask:Infinity)};
      }
    }
  }
  function take(actor,lot){
    if(lot.legacy){
      const i=actor.pscr?.findIndex(item=>same(lot.legacy,item));
      if(!(i>=0))return false;
      actor.pscr.splice(i,1);
    }else if(lot.item){
      const i=actor.inv.findIndex(item=>item.id===lot.key);
      if(i<0||!same(actor.inv[i],lot.item))return false;
      actor.inv.splice(i,1);
    }else{
      if(!Number.isSafeInteger(count(actor,lot))||count(actor,lot)<=0)return false;
      const target=lot.store==='scr'?actor.scr:actor;
      if(!--target[lot.key]&&lot.store==='scr')delete target[lot.key];
      useBasis(actor,lot.store,lot.key);
    }
    return true;
  }
  function *available(c,state){
    const a=c.actor, equipped=new Set(Object.values(a.eq||{}));
    const unique=new Set(), duplicates=new Set();
    for(const item of a.inv){
      if(unique.has(item.id))duplicates.add(item.id);
      unique.add(item.id);
    }
    for(const item of a.inv){
      if(equipped.has(item.id)||c.bound(item)||a.progression?.retraining?.[item.id]||
        duplicates.has(item.id))continue;
      const lot=c.inventory(item);
      if(lot&&appraisal.serves(lot,c.role))yield lot;
    }
    if(!['bookseller','monastery'].includes(c.role))return;
    for(const [key,quantity] of Object.entries(a.scr||{})){
      if(!Number.isSafeInteger(quantity)||quantity<=0||c.chartered(key)>=quantity)continue;
      const lot=appraisal.scroll(c.page(key));
      if(lot&&appraisal.serves(lot,c.role))yield lot;
    }
    if(c.role==='bookseller')for(const store of ['prepared','gscr']){
      if(Number.isSafeInteger(a[store])&&a[store]>0&&!c.stackBound(store))yield appraisal.loose(store);
    }
    // Older power scrolls are {id:skill,cap}. Preserve the exact source
    // until sold. The buyer receives the equivalent sequential native tier.
    const seen=new Set();
    for(const legacy of a.pscr||[]){
      const tier=(legacy.cap-100)/5;
      if(!levels.skillEligible(legacy.id)||![1,2,3,4].includes(tier)||
        Object.keys(legacy).some(k=>!['id','cap'].includes(k)))continue;
      const key=legacy.id+'-'+tier;
      if(seen.has(key))continue;
      seen.add(key);
      const id='exchange-'+(state.serial+1)+'-'+key;
      const item=advancement.item('mastery',{id,tier,skill:legacy.id,skillName:c.skill(legacy.id)});
      yield {...appraisal.inventory(item),legacy};
    }
  }
  function assess(c,lot) {
    const gear=lot.channel==='weapon'||lot.channel==='armor';
    return appraisal.price(lot,gear?c.reference(lot):[],gear?c.worth(lot.item):0);
  }
  const reasonText='The offer changed. Review the counter again.';
  const current=c=>({world:c.world,worldId:c.worldId,actor:c.actor,uid:c.actor.uid,
    town:c.town,role:c.role,revision:c.world.worldMarket?.revision||0});
  const tradesGoods=(role,town)=>roles.includes(role)&&Number.isInteger(town)&&town>=1&&town<=8;
  function choices(c){
    const {world,actor,town,role}=c, state=market.read(world);
    if(!state||!tradesGoods(role,town))return [];
    const offers=[];
    function add(action,row,reason,details) {
      const {lot}=row;
      const id='exchange:'+action+':'+(action==='sell'||action==='consign'?feeKey(lot):row.serial);
      const receives=action==='buy'||action==='withdraw'||action==='return';
      const paid=action==='collect'||action==='sell';
      const amount=action==='buy'?row.ask:paid?row.bid:0;
      const payment=action==='buy'&&amount>=100?c.trade?.payment(actor,amount):null;
      if(receives){
        if(!room(actor,lot))reason='This item is already in your possession.';
        else if(!c.fits(lot,action,amount))reason='Make room in your bag first.';
        else if(!lot.item&&!Number.isSafeInteger(count(actor,lot)+1))reason='That stack is full.';
        else if(action==='buy'&&lot.level>c.level)reason='Requires level '+lot.level+'.';
      }
      if(action==='buy'&&(payment?!payment.affordable:actor.gold<amount))reason='You need more gold.';
      if(!Number.isSafeInteger(actor.gold)||!Number.isSafeInteger(actor.gold+amount))reason='Check your purse.';
      const terms=[c.worldId,actor.uid,town,role,state.revision,action,amount,row,payment,
        lot?.item?actor.eq?.[lot.item.slot]:lot?count(actor,lot):null];
      offers.push({id,action,row,amount,reason,terms,details,receives,paid,payment});
    }
    for(const row of Object.values(state.claims)){
      // Recover at any corresponding specialist, even in another town.
      if(!market.owns(row,actor.uid)||!(row.lot?appraisal.serves(row.lot,role):
        (role==='monastery'||role==='bookseller')&&row.channel==='scroll'||
        role==='jeweler'&&row.channel==='collectible'||
        (role==='weaponsmith'||role==='fletcher')&&row.channel==='weapon'||
        (role==='armorer'||role==='clothier')&&row.channel==='armor'))continue;
      if(row.status==='paid')add('collect',row,null,'Sold · Collect '+row.bid+' gold.');
      else add('return',row,null,'No sale. Reclaim your original item at no cost.');
    }
    for(const row of Object.values(state.stock)){
      if(row.town!==town||!appraisal.serves(row.lot,role))continue;
      const lot=row.lot;
      if(lot.item && c.inventory(lot.item)?.channel!==lot.channel ||
        lot.store==='scr'&&!c.page(lot.key))continue;
      const remaining=Math.ceil((row.due-state.time)/60000)+' active min left';
      if(market.owns(row,actor.uid)){
        if(row.mode==='consign')add('withdraw',row,null,'Collect '+row.bid+' gold if sold · '+remaining+
          '\nWithdraw now to reclaim your item without payment.');
        continue;
      }
      add('buy',row,null,'Traded by '+row.seller.name+' · '+remaining);
    }
    for(const lot of available(c,state)){
      if(!lot.item)lot.basis=actor.marketCosts?.[feeKey(lot)]?.basis;
      const value=assess(c,lot);
      if(!value)continue;
      const seller=market.hero(actor);
      const instant=market.quote(world,state,town,seller,lot,value,'dealer');
      if(!instant.reason){
        add('sell',instant,null,'Paid now · Dealer asks '+instant.ask+' gold.');
        continue;
      }
      const offer=market.quote(world,state,town,seller,lot,value,'consign');
      if(offer.reason){
        if(lot.channel==='scroll'||lot.channel==='collectible'||lot.find)
          add('consign',{lot,town,channel:lot.channel,...value},offer.reason,'No advance · '+value.bid+' gold if sold.');
        continue;
      }
      const minutes=Math.ceil((offer.due-state.time)/60000);
      add('consign',offer,null,'No advance · '+offer.bid+' gold if sold.'+
        '\n'+(offer.buyer?'Reserved by '+offer.buyer.name:'Open to other heroes')+' · '+minutes+' active min.'+
        '\nWithdraw before sale or reclaim an unsold item here.');
    }
    return offers;
  }
  function ticket(c,offer) {
    return transactions.prepare(current(c),offer.terms,offer.id);
  }
  // Invoked only in the existing durable shop commit. The host rolls back
  // the player, ledger and affected bank if that write is interrupted.
  function apply(c,review) {
    if(!transactions.current(review,current(c)))return {reason:reasonText};
    const offer=choices(c).find(o=>o.id===review.outcomeId);
    if(!offer||offer.reason||!same(offer.terms,review.terms))return {reason:offer?.reason||reasonText};
    const {row,action,amount}=offer, {world,actor}=c, state=market.read(world);
    if(action==='sell'||action==='consign'){
      if(!take(actor,row.lot))return {reason:reasonText};
      market.post(state,row);
      actor.gold+=amount;
    }else if(action==='buy'){
      if(market.owns(row,actor.uid))return {reason:reasonText};
      if(row.mode==='consign'&&row.seller.type==='npc'){
        const seller=world.adventurers?.people?.[row.seller.id];
        if(!seller||seller.seed!==row.seller.seed||!Number.isSafeInteger(seller.bank+row.bid)||
          seller.bank+row.bid>1e8)return {reason:'The seller is unavailable.'};
      }
      if(offer.payment){
        if(!c.trade.pay(actor,offer.payment))return {reason:reasonText};
      }else actor.gold-=amount;
      transfer(actor,row,true);
      market.finish(world,state,row,market.hero(actor));
    }else{
      if(action==='withdraw')market.remove(state,row);
      else delete state.claims[row.serial];
      if(action==='collect'){
        actor.gold+=amount;
        state.totals.paid+=amount;
      }else transfer(actor,row,false);
      market.receipt(state,row,action,market.hero(actor));
    }
    world.worldMarket=state;
    const name=row.lot?.name||row.name;
    const message={
      sell:'Sold '+name+' for '+amount+' gold.',buy:'Bought '+name+' for '+amount+' gold.',
      collect:'Collected '+amount+' gold for '+name+'.',
      consign:'Listed '+name+'. Collect '+row.bid+' gold if it sells.',
      withdraw:'Withdrew '+name+'.',return:'Reclaimed '+name+'.'
    }[action];
    return {serial:row.serial,item:row.item,amount,action,message};
  }
  function afterSale(actor,lot) {
    const draft={...actor,inv:actor.inv.slice(),scr:{...actor.scr},pscr:actor.pscr?.slice(),marketCosts:{}};
    if(lot)take(draft,lot);
    return draft;
  }
  return {tradesGoods,choices,ticket,apply,afterSale,assess,useBasis};
})();
if(typeof module!=='undefined')module.exports=MarketCounter;
