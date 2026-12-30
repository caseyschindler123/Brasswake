/* Only a grant or a surviving first-day receipt identifies the original.
   The general 'starter' roll is also used for ordinary equipment. */
const StarterWeapon = (() => {
  const skills = ['swords','archery','fencing','magery','axes','maces'];
  const family=item=>(typeof Techniques!=='undefined'?Techniques:require('../techniques')).family(item);
  const starterVariant=skill=>({swords:0,axes:3,maces:5,magery:9,archery:25,fencing:14})[skill];
  // A receipt issued before the split can only be upgraded on the same original item.
  const compatible=(id,item)=>id===family(item) || id==='swords'&&item.w==='swords';
  const fixed = {thief:'fencing',mage:'magery',crafter:'swords'};
  const skill = actor => skills.includes(actor.startingDiscipline) ? actor.startingDiscipline :
    Object.hasOwn(fixed,actor.path) ? fixed[actor.path] : null;
  const weapon = item => !!item?.id && item.slot==='weapon' && skills.includes(item.w) && !item.fishingTool;
  const matches = (actor,item) => !!actor?.uid && weapon(item) && item.starterOwner===actor.uid &&
    actor.starterWeapon?.owner===actor.uid && actor.starterWeapon.id===item.id &&
    compatible(actor.starterWeapon.skill,item);
  function bind(actor,item,source) {
    actor.starterWeapon={owner:actor.uid,id:item.id,skill:family(item),source};
    actor.startingDiscipline=family(item);
    item.starterOwner=actor.uid;
    item.bound=true;
    item.bless=1;
    delete item.ins;
    return item;
  }
  function migrate(actor,worldId) {
    if (!actor?.uid || !actor.path || !Array.isArray(actor.inv)) return;
    const receipt=actor.starterWeapon, day=actor.firstDay;
    // Never infer from a current slot, stats, a generic roll or a guide
    // generated later from the active weapon of an already settled hero.
    const original=actor.prologue?.named && day?.version===1 && !day.lateStart && !day.sold && day.oldWeapon;
    const id=receipt ? receipt.owner===actor.uid && receipt.id : original;
    if (typeof id!=='string' || !id || id===actor.gk) return;
    const body=actor.remains;
    const pack=body?.profession;
    const entries=pack?.owner===actor.uid && pack.worldId===worldId && Array.isArray(pack.entries) ?
      pack.entries.filter(row=>row.ref?.store==='inv' && row.ref.id===id && row.count===1) : [];
    const loot=Array.isArray(body?.loot?.items)?body.loot.items:[];
    const candidates=[...actor.inv,...(actor.bank?.items || []),...loot,...entries.map(row=>row.item)]
      .filter(item=>item?.id===id);
    if (candidates.length!==1) return;
    const item=candidates[0];
    if (!weapon(item) || item.starterOwner && item.starterOwner!==actor.uid ||
        receipt && !compatible(receipt.skill,item) || !receipt && (item.unique || item.charter ||
          item.advancement || skill(actor) && !compatible(skill(actor),item))) return;
    bind(actor,item,receipt?.source || 'legacy');
    const entry=entries.find(row=>row.item===item);
    if (entry || loot.includes(item)) {
      if (entry) pack.entries.splice(pack.entries.indexOf(entry),1);
      else loot.splice(loot.indexOf(item),1);
      delete item.was;
      actor.inv.push(item);
    }
  }
  function choices(actor) {
    if (!actor?.uid || !actor.path || actor.starterWeapon || !Array.isArray(actor.inv) ||
        [...actor.inv,...(actor.bank?.items || [])].some(item=>item?.starterOwner===actor.uid)) return [];
    return skill(actor)?[skill(actor)]:skills.slice();
  }
  function claim(actor,item) {
    if (!weapon(item) || !choices(actor).includes(family(item)) ||
        [...actor.inv,...(actor.bank?.items || [])].some(other=>other.id===item.id)) return false;
    actor.inv.push(bind(actor,item,'reclaim'));
    return true;
  }
  return {bind,migrate,matches,choices,claim,starterVariant};
})();
if (typeof module !== 'undefined') module.exports = StarterWeapon;
