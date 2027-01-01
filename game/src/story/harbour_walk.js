/* A character's voluntary walk ashore, independent of the earlier gull hunt. */
const HarbourWalk = (() => {
  const gift=10, price=8;
  const stops=[
    ['fishmonger',16,'I caught my first fish off this pier. The Fishmonger here buys your catch. The Tackle Dealer sells poles and tackle.'],
    ['carpenter',17,'That sign points to the warehouse. The Carpenter sells furniture there, and the Tool Merchant has hammers if you fancy making your own.'],
    ['bookseller',4,'The Bookseller sells tomes and pages for your field guides. I sell my spare things to the stallkeeper under the striped awning at the market.'],
    ['banker',1,'I leave most of my gold here before I sail. If you fall in a fight, the bank keeps it safe. Your first weapon’s blessed, too.'],
    ['armorer',7,'See the anvil? It’s the same one on the Town map. The Weaponsmith’s on the left and the Armorer’s on the right.'],
    ['provisioner',8,'I always stop at the Provisioner’s before we sail. The bread’s lovely with a bit of their cheese.'],
    ['healer',9,'The Healer can patch you up. The Apothecary sells potions you can take with you.'],
    ['stablekeeper',11,'Look for the horseshoe. They raise Brine Coast Cobs here. If there’s a horse in the middle stall, ask what they want for it.'],
    ['jeweler',14,'That diamond means there’s a Jeweler here. Have a look at the rings and amulets next time you’re up this way.'],
    ['monastery',3,'Odalys is in the practice room. I’m glad we got to walk together, [Name]. Come tell me how it went?']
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
  function arrive(actor,role) {
    const s=state(actor);
    if (current(actor)?.role!==role || s.paused) return false;
    if (role==='armorer') {
      if (s.gift || !Number.isSafeInteger(actor.gold) || actor.gold<0 || !Number.isSafeInteger(actor.gold+gift)) return false;
      actor.gold+=gift;
      s.gift={gold:gift,purse:actor.gold};
    } else if (role==='monastery') return handoff(actor);
    else s.stop++;
    return true;
  }
  const counter=(actor,e)=>current(actor)?.role==='armorer' && state(actor).gift?.gold===gift &&
    e?.tradeRole==='armorer' && e.tradeTown===1;
  function purchase(actor,e,item,cost,stockId) {
    const s=state(actor);
    if (!counter(actor,e) || s.purchase || stockId!=='basic-gloves' || cost!==price || !item?.id || item.slot!=='hands' ||
        !actor.inv.some(it=>it.id===item.id)) return false;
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
    if (current(actor)?.role!=='armorer' || !s.gift) return false;
    if (s.equipped) s.acknowledged=true;
    s.stop++;
    s.paused=false;
    return true;
  }
  const replies={
    save:'Of course you can save it. You know what you need better than I do.',
    alone:'Of course. You’ll find Odalys up School Lane. I’ll be down at the pier if you need me.',
    fit:'When you put them on, try making a fist. The leather should bend easily across your knuckles.'
  };
  function advice(actor,pair,wearing) {
    const s=state(actor);
    if (wearing) return 'Those look good on you! I’m glad we stopped here together.'+
      '\n\nDefense   '+s.equipped.before+' → '+s.equipped.after;
    if (pair) return 'You’ve got your gloves. Want to try them on? You can leave them in your bag, too.';
    if (s.purchase) return 'We can look for your gloves later. Would you like to carry on?';
    if (s.visited) return actor.gold<price?'Let’s leave the gloves for another day.':
      'The Armorer’s on the right. I like the leather gloves. They’re eight gold a pair.';
    const rope=actor.pilgrimage?.campaign?.deckPassed?'How are your hands feeling after that rope? ':'';
    return rope+'My aunt Edda gave me ten gold the day I arrived here. I spent eight of it on leather gloves.'+
      '\n\nI remember how good it felt to have someone looking out for me. Here, '+actor.name+'. This is yours.'+
      '\n\n+10 gold   ·   Purse '+s.gift.purse+' gold';
  }
  function action(id) {
    if (id==='close') return null;
    return actor=>{
      const s=state(actor);
      if (!current(actor)) return false;
      if (id==='alone') {s.skipped=true;return true;}
      if (id==='onward' || id==='save') return onward(actor);
      if (id==='pause' || id==='resume') {s.paused=id==='pause';return true;}
      if (!s.gift || !['shop','fit','bag'].includes(id)) return false;
      s.visited=true;
      if (s.purchase) s.prompt=true;
      if (s.equipped) s.acknowledged=true;
      return true;
    };
  }
  return {begin,current,state,arrive,counter,purchase,equip,onward,handoff,stops,replies,advice,action};
})();
if (typeof module !== 'undefined') module.exports = HarbourWalk;
