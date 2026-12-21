/* Cultivation rules use local conditions and never advance the labor clock. */
const FarmSeasons = (() => {
  const policies = {
    oats:{seasons:['spring','summer'], indoor:true, category:'grain'},
    clover:{seasons:['spring','summer','autumn'], regions:[2,4], indoor:true},
    carrot:{seasons:['spring','autumn'], indoor:true},
    pear:{seasons:['spring','summer','autumn'], regions:[3,5], indoor:true},
    barley:{seasons:['autumn','winter','spring'], regions:[4,7,8], indoor:true, category:'grain'},
    silverthorn:{seasons:['summer','autumn'], regions:[3,5,6], indoor:true, category:'medicine'},
    duskflower:{seasons:['spring','summer','autumn'], regions:[2,6,8], indoor:true, category:'medicine'},
    glassbell:{seasons:['autumn','winter','spring'], regions:[6,7], indoor:true, category:'medicine'},
  };
  const seasons=['spring','summer','autumn','winter'];
  const priceBands={
    grain:[110,100,80,135], vegetables:[115,85,85,145],
    medicine:[90,95,110,140], seed:[130,105,85,95],
  };
  function conditions(id, tile, environment) {
    const policy=policies[id];
    const calendar=environment?.calendar;
    if(!policy||!calendar||tile?.greenhouse&&policy.indoor)
      return {canSow:true,dormant:false,rain:false,bonus:0};
    const warm=environment.region===5;
    const season=calendar.season;
    const suitable=!policy.regions||!environment.region||policy.regions.includes(environment.region);
    const cold=(season==='winter'&&!warm)||environment.weather?.kind==='snow';
    const inSeason=policy.seasons.includes(season)||(id==='pear'&&warm&&season==='winter');
    const frost=cold&&!['barley','glassbell','carrot'].includes(id);
    const canSow=suitable&&inSeason&&!frost;
    const rain=environment.weather?.kind==='rain'&&environment.weather.intensity>=.25;
    const bonus=canSow&&policy.seasons[0]===season?1:0;
    return {canSow,dormant:!canSow,rain,bonus,frost,suitable};
  }
  function priceScale(key,calendar) {
    const [kind,id]=key.split(':');
    if(!calendar||!policies[id])return 1;
    const index=seasons.indexOf(calendar.season);
    if(index<0)return 1;
    const band=priceBands[kind==='seed'?'seed':policies[id].category||'vegetables'];
    const next=(index+1)%seasons.length;
    const day=Math.max(1,Math.min(10,calendar.day||1));
    const blend=Math.max(0,day-7)/4;
    return (band[index]*(1-blend)+band[next]*blend)/100;
  }
  function preview(id,tile,environment,crop) {
    const local=conditions(id,tile,environment);
    const base=id==='oats'?3:crop.band<2?2:1;
    return {...local,minutes:crop.time,samples:base+local.bonus,
      seedRecovery:[25,25,10,5][crop.band],
      blossom:id==='pear'&&tile?.crop&&!local.dormant&&tile.crop.elapsed>=crop.time*30000&&tile.crop.elapsed<crop.time*60000};
  }
  function orderCrops(crops,skill,environment,{wild=false,covered=false}={}) {
    return Object.entries(crops).filter(([id,crop])=>{
      if(crop.gate>skill)return false;
      if(wild)return crop.regions.includes(environment.region);
      return conditions(id,covered?{greenhouse:true}:null,environment).canSow;
    }).map(([id])=>id);
  }
  const seedPrice=crop=>Math.max(3,Math.ceil(3*crop.price/4));
  return {conditions,priceScale,preview,orderCrops,seedPrice};
})();
if(typeof module!=='undefined')module.exports=FarmSeasons;
