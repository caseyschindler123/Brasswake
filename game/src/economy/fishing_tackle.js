/* Pole ratings and player-facing comparisons. Physical custody belongs to ProfessionInventory. */
const FishingTackle = (() => {
  const poundMg = 453592.37;
  const poles = Object.freeze([
    {id:'starter-pole',name:'Split-cane Pole',material:'Split cane',pounds:5,price:0},
    {id:'ash-pole',name:'Ash Pole',material:'Ash',pounds:15,price:45},
    {id:'hickory-pole',name:'Hickory Pole',material:'Hickory',pounds:40,price:140},
    {id:'ironwood-pole',name:'Ironwood Pole',material:'Ironwood',pounds:100,price:440},
    {id:'shelf-pole',name:'Shelf Pole',material:'Bronze-bound ironwood',pounds:300,price:1200},
    {id:'storm-pole',name:'Storm Pole',material:'Spring steel',pounds:600,price:2800,effect:'Stormglass',hookMs:120},
    {id:'bluewater-pole',name:'Bluewater Pole',material:'Tempered steel',pounds:1200,price:6800,effect:'Tidebound',lossFactor:0.8},
  ].map(row=>Object.freeze({...row,maxMg:Math.floor(row.pounds*poundMg)})));
  const get = id => poles.find(row=>row.id===id) || null;
  const lureEffects = Object.freeze({
    'flooded-jerkbait':Object.freeze({name:'Floodmark',lossFactor:0.85,detail:'15% lower lure loss chance'}),
    'island-jig':Object.freeze({name:'Lanternflash',biteBonus:0.04,detail:'+4 percentage points to bite chance'}),
  });
  function castEffects(poleId,lureId) {
    const pole=get(poleId);
    const lure=Object.hasOwn(lureEffects,lureId)?lureEffects[lureId]:null;
    return {
      hookMs:pole?.hookMs ?? 0,
      lossFactor:(pole?.lossFactor ?? 1)*(lure?.lossFactor ?? 1),
      biteBonus:lure?.biteBonus ?? 0,
    };
  }
  function describeLure(lure) {
    if(!lure || !Object.hasOwn(lureEffects,lure.id))return lure;
    const effect=lureEffects[lure.id];
    return {...lure,details:[effect.name+' · '+effect.detail]};
  }
  const withinLimit = (limitMg,massMg) =>
    Number.isSafeInteger(limitMg) && limitMg>0 && Number.isSafeInteger(massMg) && massMg>0 && massMg<=limitMg;
  const describe = id => {
    const pole=get(id);
    if(!pole)return null;
    const details=[pole.material,'Up to '+pole.pounds.toLocaleString('en-US')+' lb'];
    if(pole.hookMs)details.push(pole.effect+' · +'+pole.hookMs+' ms to set the hook');
    if(pole.lossFactor)details.push(pole.effect+' · 20% lower lure loss chance');
    return {...pole,details};
  };
  function icon(slot,id) {
    if(slot==='pole')return get(id)?'art/fishing/gear/'+id+'.png':null;
    if(slot!=='lure')return null;
    const special={'heavy-basic':'heavy','survey':'survey','heavy-advanced':'heavy-advanced'};
    return 'art/fishing/gear/'+(special[id] || id.replace(/-basic$/,''))+'.png';
  }
  return Object.freeze({poles,get,withinLimit,describe,describeLure,castEffects,icon});
})();
if(typeof module!=='undefined')module.exports=FishingTackle;
