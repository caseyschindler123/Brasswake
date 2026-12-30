/* An open bag is a short-lived view. Resolve only the exact purse or stack inspected. */
const Snooping = (() => {
  const mass = typeof ItemMass === 'undefined' ? require('./item_mass') : ItemMass;
  const inventory = typeof Adventurers === 'undefined' ? require('./adventurers') : Adventurers;
  const validCount = n => Number.isSafeInteger(n) && n>0;
  const clamp = n => Math.min(95,Math.max(5,Math.round(n)));
  const loose = new Set(['meat','tonics','bandages']);

  function inspect(actor) {
    const entries=[];
    function add(good,ref,count) {
      if(!validCount(count))return;
      const mg=mass.measureMg(ref);
      if(!mg)return;
      entries.push({good,ref,count,mg,snapshot:JSON.stringify(good)});
    }
    if(!actor || actor.theft || !(actor.hp>0))return entries;
    add(null,{store:'coinage',key:'gold'},actor.purse);
    for(const good of actor.bag){
      const {item,key,n}=good;
      if(item){
        if(!item.id||item.unique||item.ins||item.bless||item.quest||item.bound||item.advancement||
          item.fieldTool||item.fishingTool||item.slot==='relic'||item.starterOwner||item.reserved||
          item.charter||item.consignment||item.trophy||item.story||item.locked||item.huntFind)continue;
        add(good,{store:'inv',value:item},1);
      }else if(loose.has(key))add(good,{store:key},n);
      else if(/^(hide|[1-8])$/.test(key))add(good,{store:'mats',key},n);
    }
    return entries;
  }

  function matches(actor,entry,n) {
    if(!entry||!validCount(n)||n>entry.count||!actor||actor.theft||!(actor.hp>0))return false;
    const {good}=entry;
    return good ? actor.bag.includes(good) && JSON.stringify(good)===entry.snapshot &&
      inspect(actor).some(row=>row.good===good&&row.count>=n) : actor.purse===entry.count;
  }

  function take(actor,entry,n) {
    if(!matches(actor,entry,n))return null;
    const {good}=entry;
    actor.theft=true;
    if(!good){
      actor.purse-=n;
      return {gold:n,raw:true};
    }
    if(n===entry.count)actor.bag.splice(actor.bag.indexOf(good),1);
    else good.n-=n;
    return {...inventory.spoil({...good,n}),raw:true};
  }

  // A guard has the strongest chance to spot a hand. Each extra witness
  // independently reduces the chance that everyone missed it.
  function unnoticed(skill,risk,penalty=0) {
    const personal=clamp(50+.68*skill-.52*risk.level+(risk.behind?9:0)+(risk.hidden?12:0)-penalty);
    return Math.max(1,Math.round(personal*(risk.watch?.26:1)*.84**Math.min(10,risk.witnesses)));
  }
  function difficulty(entry,n) {
    // Physical weight plus the time needed to gather a larger stack.
    return Math.round(Math.min(65,5*Math.sqrt(entry.mg*n/1e6)+2.5*Math.log2(n)));
  }
  return {inspect,matches,take,unnoticed,difficulty};
})();
if(typeof module!=='undefined')module.exports=Snooping;
