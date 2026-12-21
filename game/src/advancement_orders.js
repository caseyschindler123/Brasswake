/* Finite advancement contracts and qualified reward receipts. */
const AdvancementOrders = (() => {
  const rewards = typeof AdvancementRewards === 'undefined' ? require('./advancement_rewards') : AdvancementRewards;
  const minute = 60000;
  const catalog = [
    {id:'granary', name:'Household granary lot', profession:'farming', skill:'farming', needs:{crop:2}, goods:{'crop:oats':6}, allowance:24, outputMinutes:4},
    {id:'wetland', name:'Wetland sample survey', profession:'harvesting', skill:'harvesting', needs:{field:3}, goods:{'crop:oats':3}, distinctSites:3, allowance:12, outputMinutes:2},
    {id:'companion', name:'Companion placement', profession:'taming', skill:'taming', needs:{tame:1}, allowance:4},
    {id:'fittings', name:'Matched equipment issue', profession:'smith', skill:'smith', needs:{uncommon:2}, allowance:576},
    {id:'medical', name:'Field medical issue', profession:'alchemy', skill:'alchemy', needs:{tonic:1,scroll:1}, allowance:384},
    {id:'shelving', name:'Archive shelving issue', profession:'carpentry', skill:'carpentry', needs:{shelf:1,chest:1}, allowance:672},
    {id:'wards', name:'Sealed ward pair', profession:'inscription', skill:'inscription', needs:{spellscroll:2}, allowance:288},
    {id:'watershed', name:'Watershed catch return', profession:'fishing', skill:'fishing', needs:{fish:3}, distinctSites:2, allowance:6},
    {id:'watershed-inspection', name:'Net and habitat inspection', profession:'fishing', skill:'fishing', needs:{'water-inspection':3}, distinctSites:3, allowance:0},
    {id:'companion-survey', name:'Companion welfare survey', profession:'taming', skill:'taming', needs:{'animal-observation':3}, distinctSites:3, allowance:0},
    {id:'recovery', name:'Bonded recovery', profession:'rogue', skill:'stealing', needs:{theft:2}, distinctSites:2, allowance:0},
    {id:'locks', name:'Two-lock inspection', profession:'rogue', skill:'lockpicking', needs:{recovery:2}, distinctSites:2, allowance:0},
  ].map(row => Object.freeze(row));
  const byId = new Map(catalog.map(row=>[row.id,row]));
  const sponsorCosts = {uncommon:6,tonic:5,scroll:3,shelf:8,chest:6,spellscroll:3};
  const fresh = () => ({ active:{}, ready:{}, nextReceipt: {combat:0,profession:0}, work: {combat:0,profession:0}, serial:0 });
  const ranks = (source, tier) => source === 'profession' ? (tier >= 8 ? 95 : 85) : 0;

  function accept(state, id, actor, target, time, tier=8, draw, sponsor=false, produce) {
    const order=byId.get(id);
    if (!order || !actor?.uid || !Number.isFinite(time) || state.active[actor.uid] ||
        (actor.sk?.[order.skill]||0)<ranks('profession',tier)) return null;
    const result={id:'order-'+(++state.serial),order:id,actor:actor.uid,target,tier,accepted:time,
      work:0,last:time,evidence:[],review:false,draw};
    if(order.goods && produce?.length) result.produce={species:[...new Set(produce)],count:Object.values(order.goods)[0]};
    if(sponsor&&Object.keys(order.needs).every(kind=>Object.hasOwn(sponsorCosts,kind))){
      result.sponsor=Object.fromEntries(Object.entries(order.needs).map(([kind,count])=>[kind,sponsorCosts[kind]*count*2]));
      result.escrow=[];
      result.sponsorAttempts=[];
    }
    state.active[actor.uid]=result;
    return result;
  }

  function serviceOrder(state, actor, recipe, id, success, time) {
    const active=state.active[actor], required=byId.get(active?.order)?.needs?.[recipe], cost=sponsorCosts[recipe];
    if(!active?.sponsor || !required || !cost || active.sponsor[recipe]<cost ||
      active.escrow.filter(item=>item.recipe===recipe).length>=required || active.sponsorAttempts.includes(id)) return false;
    if(success&&!recognize(state,actor,{id,kind:recipe},time))return false;
    active.sponsorAttempts.push(id);
    active.sponsor[recipe]-=success?cost:Math.ceil(cost/2);
    if(success)active.escrow.push({id,recipe});
    return true;
  }

  function recognize(state, actor, event, time) {
    const active=state.active[actor];
    if (!active) return false;
    const order=byId.get(active.order);
    if (!Object.hasOwn(order.needs,event.kind) || !event.id || active.evidence.some(row=>row.id===event.id) ||
      time<active.last || active.evidence.length>=12) return false;
    if(active.produce && (!active.produce.species.includes(event.species)||!Number.isSafeInteger(event.quantity)||event.quantity<1))return false;
    active.evidence.push({id:event.id,kind:event.kind,site:event.site||null,payload:event.payload||null,
      ...(active.produce ? {species:event.species,quantity:event.quantity} : {})});
    active.last=time;
    if(order.outputMinutes)credit(state,actor,'profession',order.outputMinutes*minute);
    return true;
  }

  function linkWatershed(state, actor, event, time) {
    const active = state.active[actor];
    if (active?.order !== 'watershed' || event?.kind !== 'fish' || !event.id || !event.payload ||
        active.evidence.some(row => row.id === event.id || row.payload === event.payload) || time < active.last) return false;
    if (active.evidence.length >= 12) {
      let old = active.evidence.findIndex(row => row.kind === 'fish' && !row.payload);
      if (old < 0 && !active.evidence.some(row => row.site === event.site)) {
        const sites = active.evidence.map(row => row.site);
        old = active.evidence.findIndex(row => row.kind === 'fish' &&
          sites.some((site,index) => site === row.site && active.evidence[index] !== row));
      }
      if (old < 0) return false;
      active.evidence.splice(old,1);
    }
    return recognize(state,actor,event,time);
  }

  function forgetWatershedCatch(state, actor, catchId) {
    const active = state.active[actor];
    if (active?.order !== 'watershed') return;
    active.evidence = active.evidence.filter(row => row.kind !== 'fish' || row.payload !== catchId);
  }

  function watershedShipment(active, holdsCatch, genericCount) {
    if (active?.order !== 'watershed') return null;
    const evidence = active.evidence.filter(row => row.kind === 'fish');
    const linked = evidence.flatMap(row => {
      const held = row.payload && holdsCatch(row);
      return held ? [{row,packed:held.packedFor === active.id}] : [];
    }).sort((a,b) => Number(b.packed) - Number(a.packed)).map(item=>item.row);
    const legacy = evidence.filter(row => !row.payload);
    const options = [...linked,...legacy];
    // The order retains at most twelve observations. Prefer using its held catches first.
    for (const [i, first] of options.entries()) {
      for (const [j, second] of options.slice(i+1).entries()) {
        for (const third of options.slice(i+j+2)) {
          const rows = [first,second,third];
          if (new Set(rows.map(row=>row.site).filter(Boolean)).size < 2) continue;
          const catches = rows.flatMap(row=>row.payload ? [row.payload] : []);
          const legacyCount = rows.length - catches.length;
          if (legacyCount <= genericCount && new Set(catches).size === catches.length)
            return {catches,legacyCount};
        }
      }
    }
    return null;
  }

  function substitute(active, species) {
    if(!active?.produce || !species?.length) return false;
    active.produce.species=[...new Set([...active.produce.species,...species])];
    return true;
  }
  function goodsFor(active, held) {
    const order=byId.get(active?.order);
    if(!order)return null;
    if(!active.produce){
      const goods=order.goods||{};
      return Object.entries(goods).every(([key,n])=>held(key)>=n)?goods:null;
    }
    const goods={};
    let left=active.produce.count;
    for(const species of active.produce.species){
      const key='crop:'+species, take=Math.min(left,held(key)||0);
      if(take>0)goods[key]=take;
      left-=take;
      if(!left)return goods;
    }
    return null;
  }
  function progress(active, time) {
    const order=byId.get(active?.order);
    if(!order)return {ready:false};
    const tasks=Object.entries(order.needs).map(([kind,count])=>({
      kind,count,done:active.evidence.filter(event=>event.kind===kind).length
    }));
    const sites=new Set(active.evidence.map(event=>event.site).filter(Boolean)).size;
    const remaining=Math.max(0,24*minute-active.work);
    return {tasks,sites,remaining,ready:remaining===0&&tasks.every(t=>t.done>=t.count)&&sites>=(order.distinctSites||0)};
  }

  function credit(state, actor, source, elapsed) {
    if(!['combat','profession'].includes(source)||!Number.isFinite(elapsed)||elapsed<=0)return false;
    const active=state.active[actor];
    if(source==='profession'&&!active)return false;
    const clocks=state.work ||= {combat:0,profession:0};
    clocks[source]=(clocks[source]||0)+elapsed;
    if(source==='profession')active.work=Math.min(24*minute,active.work+elapsed);
    return true;
  }

  function settle(state, actor, time, draw) {
    const active=state.active[actor];
    const credited=state.work?.profession||0;
    if(!active || !active.review || !progress(active,time).ready || (state.nextReceipt.profession||0)>credited) return null;
    const order=byId.get(active.order);
    const receipt={id:active.id,rank:active.tier,reward:rewards.roll('profession',active.tier,draw),target:active.target,payout:375+(active.sponsor?0:order.allowance)};
    state.nextReceipt.profession=credited+24*minute;
    delete state.active[actor];
    state.ready[actor]=receipt;
    return receipt;
  }

  return Object.freeze({catalog,sponsorCosts,fresh,accept,recognize,progress,credit,serviceOrder,settle,goodsFor,substitute,linkWatershed,forgetWatershedCatch,watershedShipment});
})();

if(typeof module!=='undefined')module.exports=AdvancementOrders;
