/* Character-bound receipts follow the live retail stock and equipment slot. */
const HarbourWalk = (() => {
  const gloves=()=> (typeof TownTrade==='undefined'?require('../economy/town_trade'):TownTrade).starterGloves;
  const stops=[
    ['fishmonger',16,'I caught my first fish here. The Fishmonger buys your catch. The Tackle Dealer sells poles and tackle.'],
    ['carpenter',17,'The Carpenter sells furniture in the warehouse. The Tool Merchant sells hammers.'],
    ['bookseller',4,'The Bookseller sells skill tomes and pages for your field guides. You can sell spare gear at the market stall.'],
    ['banker',1,'If you fall in a fight, you keep your blessed items. Gold and gear in the bank stay safe, too.'],
    ['armorer',7,'See the anvil? The Weaponsmith’s on the left and the Armorer’s on the right.'],
    ['provisioner',8,'The Provisioner sells food and supplies.'],
    ['healer',9,'The Healer can patch you up. The Apothecary sells potions.'],
    ['stablekeeper',11,'They raise Brine Coast Cobs here. Ask the Stablekeeper about buying a horse.'],
    ['jeweler',14,'The Jeweler sells rings and amulets.'],
    ['monastery',3,'Odalys is in the practice room. I’d better get back to the ship.']
  ].map(([role,lot,line])=>({role,lot,line}));
  const state=actor=>actor?.walkAshore?.owner===actor?.uid && actor?.walkAshore?.version===1 ? actor.walkAshore : null;
  function begin(actor,together) {
    if (!actor.uid || actor.walkAshore || actor.seen?.['intro.practice'] || actor.pilgrimage?.campaign?.completed?.['M-05']) return false;
    actor.walkAshore={version:1,owner:actor.uid,stop:0,skipped:!together,handoff:false};
    return true;
  }
  function current(actor) {
    const s=state(actor);
    return s && !actor.pilgrimage?.campaign?.completed?.['M-05'] && !s.skipped && !s.handoff && Number.isInteger(s.stop) && !actor.seen?.['intro.practice'] ?
      stops[s.stop] || null : null;
  }
  function handoff(actor) {
    if (!state(actor)) begin(actor,false);
    const s=state(actor);
    if (!s || s.handoff) return false;
    if (current(actor)?.role!=='monastery') s.skipped=true;
    s.handoff=true;
    return true;
  }
  function arrive(actor,role,canWear=()=>true) {
    const s=state(actor);
    if (current(actor)?.role!==role || s.paused) return false;
    if (role==='armorer') {
      const gift=Math.max(10,gloves().price);
      if (s.gift || !Number.isSafeInteger(actor.gold) || actor.gold<0 || !Number.isSafeInteger(actor.gold+gift)) return false;
      const same=actor.inv?.find(it=>it.slot==='hands' && it.id && it.id===actor.eq?.hands) ||
        actor.inv?.find(it=>it.slot==='hands' && it.id && it.name?.toLowerCase()===gloves().name.toLowerCase() && canWear(it));
      if (same) {
        s.gift={gold:0,purse:actor.gold};
        s.purchase={id:same.id,existing:true};
        if (same.id===actor.eq?.hands) s.equipped={id:same.id,existing:true};
      } else {
        actor.gold+=gift;
        s.gift={gold:gift,purse:actor.gold};
      }
    } else if (role==='monastery') return handoff(actor);
    else s.stop++;
    return true;
  }
  const atCounter=(actor,e)=>current(actor)?.role==='armorer' && !!state(actor).gift &&
    e?.tradeRole==='armorer' && e.tradeTown===1;
  const counter=(actor,e)=>atCounter(actor,e) && !state(actor).paused;
  function purchase(actor,e,item,cost,stockId) {
    const s=state(actor);
    // A normal purchase made while guidance is paused still counts. If the
    // first pair left the Bag, a fresh paid replacement can take its place.
    if (!atCounter(actor,e) || stockId!==gloves().id || cost!==gloves().price || !item?.id || item.slot!=='hands' ||
        !actor.inv.some(it=>it.id===item.id) || s.purchase && actor.inv.some(it=>it.id===s.purchase.id)) return false;
    delete s.equipped;
    s.purchase={id:item.id,price:cost,stockId};
    return true;
  }
  function equip(actor,item,before,after) {
    const s=state(actor);
    if (current(actor)?.role!=='armorer' || !s.purchase || s.purchase.id!==item.id ||
        item.slot!=='hands' || actor.eq.hands!==item.id || s.equipped) return false;
    s.equipped={id:item.id,before,after};
    return true;
  }
  function onward(actor) {
    const s=state(actor);
    if (current(actor)?.role!=='armorer' || !s.gift || !s.equipped ||
        s.equipped.id!==s.purchase?.id || actor.eq?.hands!==s.equipped.id) return false;
    s.acknowledged=true;
    s.stop++;
    s.paused=false;
    return true;
  }
  function advice(actor,pair,wearing) {
    const s=state(actor);
    if (wearing) return 'Those look good on you!'+
      (s.equipped.existing?'':'\n\nDefense   '+s.equipped.before+' → '+s.equipped.after);
    if (pair) return 'Open your Bag and put on your gloves.';
    if (s.purchase) return 'Find your gloves and put them on. I’ll wait here.';
    if (actor.gold<gloves().price) return 'You’ll need '+gloves().price+' gold for gloves. I’ll wait here.';
    const tip='Buy the '+gloves().name.toLowerCase()+' from the Armorer for '+gloves().price+' gold.';
    if (s.visited) return tip;
    return 'My aunt Edda bought me my first sailing boots. Let me get you some gloves. '+tip+
      '\n\n+'+s.gift.gold+' gold   ·   Purse '+s.gift.purse+' gold';
  }
  function action(id) {
    if (id==='close') return null;
    return actor=>{
      const s=state(actor);
      if (!current(actor)) return false;
      if (id==='alone') {s.skipped=true;return true;}
      if (id==='onward') return onward(actor);
      if (id==='pause' || id==='resume') {s.paused=id==='pause';return true;}
      if (!s.gift || id!=='shop' || s.purchase || actor.gold<gloves().price) return false;
      s.visited=true;
      return true;
    };
  }
  return {begin,current,state,arrive,counter,purchase,equip,onward,handoff,stops,advice,action,gloves};
})();
if (typeof module !== 'undefined') module.exports = HarbourWalk;
