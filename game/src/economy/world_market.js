/* One ledger per existing world. A quote is a pure description, never a
   reservation. Stock, custody and payment change together on acceptance. */
const WorldMarket = (() => {
  const traders = typeof module==='undefined'?Adventurers:require('../adventurers');
  const windows=[[10,30],[30,90],[90,180],[180,480]];
  const reserve=4000, channels=['weapon','armor','scroll','collectible'];
  const townOK = n => Number.isInteger(n)&&n>=1&&n<=8;
  const whole = n => Number.isSafeInteger(n)&&n>=0;
  const record = o => !!o&&typeof o==='object'&&!Array.isArray(o);
  const fresh = () => ({v:1,revision:0,serial:0,time:0,next:null,funds:{},stock:{},claims:{},history:[],
    totals:{advances:0,merchantReceipts:0,patronSpend:0,unrecovered:0,paid:0}});
  const key = (town,channel)=>town+':'+channel;
  const funds = (state,town)=>state.funds[town]??reserve;
  const npc = a=>({type:'npc',id:a.id,seed:a.seed,life:a.life,name:traders.describe(a).name});
  const hero = s=>({type:'hero',id:s.uid,name:s.name});
  const owns = (row,uid)=>row.seller.type==='hero'&&row.seller.id===uid;
  const receivable = (row,uid)=>row.mode==='consign'&&owns(row,uid);
  const sellerCount = (state,uid)=>Object.values(state.stock).filter(row=>receivable(row,uid)).length+
    Object.values(state.claims).filter(row=>owns(row,uid)).length;
  const validSeller = s=>s && (s.type==='hero'?typeof s.id==='string'&&!!s.id:
    s.type==='npc'&&whole(s.id)&&whole(s.seed));
  function valid(state){
    if(!record(state)||state.v!==1||!whole(state.time)||!whole(state.serial)||!whole(state.revision)||
      !record(state.funds)||!record(state.stock)||!record(state.claims)||!record(state.totals)||
      !Array.isArray(state.history)||state.history.length>64||Object.keys(state.claims).length>40||
      !['advances','merchantReceipts','patronSpend','unrecovered','paid'].every(k=>whole(state.totals[k]))||
      Object.entries(state.funds).some(([k,v])=>!(/^[1-8]$/).test(k)||!whole(v)))return false;
    const seen=new Set(),items=new Set();
    let next=null;
    for(const [id,row] of [...Object.entries(state.stock),...Object.entries(state.claims)]){
      if(!row || !townOK(row.town)||!channels.includes(row.channel)||!validSeller(row.seller)||
        !whole(row.serial)||!row.serial||row.serial>state.serial||seen.has(row.serial)||
        !whole(row.bid)||!row.bid||!whole(row.ask)||row.ask<row.bid)return false;
      seen.add(row.serial);
      if(state.stock[id]===row){
        if(id!==key(row.town,row.channel)||!['dealer','consign'].includes(row.mode)||
          !whole(row.due)||row.due<=state.time||!whole(row.start)||row.start>state.time||!row.lot||
          (row.order&&!row.buyer)||row.buyer?.id===row.seller.id||
          row.buyer&&(!validSeller(row.buyer)||row.buyer.type!=='npc'||row.buyer.held!==row.ask))return false;
        next=next===null?row.due:Math.min(next,row.due);
      }else if(String(row.serial)!==id||row.seller.type!=='hero'||row.mode!=='consign'||
        (row.status==='paid'?row.lot!==undefined:row.status!=='return'||!row.lot))return false;
      if(row.lot){
        const lot=row.lot;
        if(lot.channel!==row.channel||!['inv','scr','gscr','prepared'].includes(lot.store)||
          typeof lot.key!=='string'||!lot.key||typeof lot.name!=='string')return false;
        if(lot.store==='inv'){
          if(!lot.item||lot.item.id!==lot.key||items.has(lot.key))return false;
          items.add(lot.key);
        }else if(lot.item||lot.channel!=='scroll'||Object.hasOwn(Object.prototype,lot.key)||
          lot.store!=='scr'&&lot.store!==lot.key||lot.basis!==undefined&&(!whole(lot.basis)||!lot.basis))return false;
      }
    }
    return next===state.next;
  }
  function read(world){
    if(!world)return null;
    if(world.worldMarket===undefined)return fresh();
    return valid(world.worldMarket)?world.worldMarket:null;
  }
  function pending(world,uid){
    const state=read(world);
    return !state||sellerCount(state,uid)>0;
  }
  function receipt(state,row,event,by){
    state.revision++;
    state.history.push({revision:state.revision,time:state.time,serial:row.serial,town:row.town,
      channel:row.channel,item:row.item,seller:row.seller,event,bid:row.bid,ask:row.ask,by});
    if(state.history.length>64)state.history.shift();
  }
  function schedule(state){
    const rows=Object.values(state.stock);
    state.next=rows.length?Math.min(...rows.map(row=>row.due)):null;
  }
  // A deterministic interval removes reload and inspection rerolls. The
  // identity used for payment survives travel and resurrection.
  function sample(n) {
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function match(world,state,row) {
    const {seller,town,ask,serial,lot}=row;
    const reserved=new Map();
    for(const pending of Object.values(state.stock)){
      if(pending.buyer)reserved.set(pending.buyer.id,(reserved.get(pending.buyer.id)||0)+pending.buyer.held);
    }
    let patron,best=0;
    for(const a of world.adventurers?.people||[]){
      if(!a||a.hp<=0||a.id===seller.id||!whole(a.bank)||a.bank-(reserved.get(a.id)||0)<ask)continue;
      const look=traders.describe(a);
      if(look.region!==town||!['adventurer','hunter'].includes(look.role)||look.level<(lot.level||0))continue;
      const staff=lot.item?.w==='magery';
      if(lot.channel==='weapon'&&look.mage!==staff)continue;
      const interest=sample(serial*6791+town*821+a.id*37+a.seed);
      if(interest>best){patron=a;best=interest;}
    }
    return patron?{...npc(patron),held:ask}:null;
  }
  const block=reason=>({reason});
  function quote(world,state,town,seller,lot,valuation,mode) {
    if(!state||!townOK(town)||!validSeller(seller)||!channels.includes(lot?.channel)||
      !valuation||!['dealer','consign'].includes(mode))return block('No specialist offer for this item.');
    const {bid,ask,order,demand,magic,comparison}=valuation, serial=state.serial+1;
    if(!whole(bid)||!bid||!whole(ask)||ask<bid||!windows[demand]||!whole(serial))
      return block('This quote is unavailable.');
    if(state.stock[key(town,lot.channel)])return block('This counter already has a listing.');
    if(lot.item&&[...Object.values(state.stock),...Object.values(state.claims)].some(x=>x.lot?.item?.id===lot.item.id))
      return block('This item is already at a counter.');
    if(mode==='dealer'&&(order||funds(state,town)<bid))
      return block('This offer needs a funded order.');
    if(mode==='consign'&&seller.type==='hero'&&sellerCount(state,seller.id)>=8)
      return block('Collect a payment or reclaim an item first.');
    const [min,max]=windows[demand];
    const minutes=min+Math.floor(sample(serial*6971+town*31+channels.indexOf(lot.channel))*(max-min+1));
    const row={serial,town,channel:lot.channel,lot:structuredClone(lot),item:lot.key,seller,mode,order,
      bid,ask,magic,comparison,start:state.time,due:state.time+minutes*60000};
    row.buyer=match(world,state,row);
    if(order&&!row.buyer)return block('No local buyer can fund this order yet.');
    return row;
  }
  function post(state,row) {
    state.serial=row.serial;
    if(row.mode==='dealer'){
      state.funds[row.town]=funds(state,row.town)-row.bid;
      state.totals.advances+=row.bid;
    }
    state.stock[key(row.town,row.channel)]=row;
    schedule(state);
    receipt(state,row,row.mode==='dealer'?'purchased':'consigned',row.buyer);
  }
  function remove(state,row){
    delete state.stock[key(row.town,row.channel)];
    schedule(state);
  }
  const person=(world,owner)=>{
    const a=world.adventurers?.people?.[owner.id];
    return a?.id===owner.id && a.seed===owner.seed?a:null;
  };
  function finish(world,state,row,by){
    remove(state,row);
    const credit=row.mode==='consign'?row.ask-row.bid:row.ask;
    state.funds[row.town]=funds(state,row.town)+credit;
    state.totals.merchantReceipts+=credit;
    if(row.mode==='consign'){
      if(row.seller.type==='hero'){
        const {lot,...claim}=row;
        state.claims[row.serial]={...claim,name:lot.name,status:'paid'};
      }else{
        person(world,row.seller).bank+=row.bid;
        state.totals.paid+=row.bid;
      }
    }
    receipt(state,row,'sold',by);
  }
  // Escrow is an earmark against a named patron's deposits, never credit.
  // Maturity rechecks the account, debits once and retires the item to that
  // patron's private use. No purchased item cycles back into the hunting bag.
  function advance(world,ms){
    const state=world?.worldMarket;
    if(!state||state.v!==1||!whole(ms)||!ms||!whole(state.time+ms))return;
    const end=state.time+ms;
    if(state.next===null||state.next>end){state.time=end;return;}
    if(!valid(state))return;
    const due=Object.values(state.stock).filter(row=>row.due<=end)
      .sort((a,b)=>a.due-b.due||a.serial-b.serial);
    for(const row of due){
      state.time=row.due;
      const actor=row.buyer&&person(world,row.buyer);
      const seller=row.seller.type==='npc'&&person(world,row.seller);
      if(actor && actor.hp>0 && whole(actor.bank) && actor.bank>=row.ask &&
        (row.mode!=='consign'||row.seller.type==='hero'||seller&&whole(seller.bank+row.bid)&&seller.bank+row.bid<=1e8)){
        actor.bank-=row.ask;
        state.totals.patronSpend+=row.ask;
        finish(world,state,row,row.buyer);
      }else{
        remove(state,row);
        if(row.mode==='consign'&&row.seller.type==='hero'){
          state.claims[row.serial]={...row,status:'return'};
          receipt(state,row,'returned');
        }else{
          if(row.mode==='dealer')state.totals.unrecovered+=row.bid;
          receipt(state,row,'wholesale');
        }
      }
    }
    state.time=end;
  }
  // Stamp only fresh monster loot. A thief or corpse scavenger cannot issue
  // the original seller's ticket, even when carrying the exact same item.
  const origin=a=>[a.seed,a.id,a.life].join(':');
  function stamp(loot,a){
    if(!a)return loot;
    for(const item of loot.items||[])item.marketOrigin=origin(a);
    if(loot.scrolls?.length)loot.scrollOrigin=origin(a);
    return loot;
  }
  function settle(world,a,town,good,lot,valuation,ordinary){
    if(!townOK(town)||!a||a.hp<=0||world.adventurers?.people[a.id]!==a||
      !a.bag.includes(good)||!lot||!valuation||valuation.bid<ordinary||
      (good.item?good.item!==lot.item||good.item.marketOrigin!==origin(a)||good.item.stolen:
        good.page!==lot.key||good.source!==origin(a)))return null;
    const state=read(world);
    const row=quote(world,state,town,npc(a),lot,valuation,valuation.order?'consign':'dealer');
    if(row.reason)return null;
    if(row.lot.item)delete row.lot.item.marketOrigin;
    post(state,row);
    world.worldMarket=state;
    if(good.item)delete good.item.marketOrigin;
    else delete good.source;
    return row.mode==='dealer'?row.bid:0;
  }
  return {fresh,read,valid,funds,hero,owns,pending,quote,post,remove,finish,receipt,
    advance,stamp,settle,windows,reserve};
})();
if(typeof module!=='undefined')module.exports=WorldMarket;
