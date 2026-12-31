/* Local fishing signs and one bounded pursuit record per character.
   Terrain owns the site tag. A matching habitat alone never unlocks a discovery. */
const LivingFisheries = (() => {
  const table = [
    // Key, name, terrain, profile, depth, region, layer, rig, skill, difficulty,
    // odds, phase, favored season, existing illustration, mass percentiles (kg), sign.
    ['rillglass-dace','Rillglass Dace','stream-18','gravel-inflow','shallow',3,'m','FL',20,6,
      12,null,'spring','stream-dace',[.02,.05,.12,.28,.39,.45],'Two wakes meet under the grass lip.'],
    ['rootscribe','Rootscribe','stream-26','river-pool','shallow',3,'b','WB',35,7,
      18,'twilight',null,'pale-loach',[.04,.09,.18,.35,.51,.6],'A leaf stops at the forked root and turns upstream.'],
    ['twin-echo-char','Twin Echo Char','highwatch-east-tarn','north-lake','middle',7,'m','SP',45,9,
      30,null,'spring','snow-char',[.35,.7,1.4,3,4.5,6],'A second ring appears above the steps before the first fades.'],
    ['kilnfin','Kilnfin','O5','salt-reef','middle',5,'m','SP',35,8,
      12,'dusk','autumn','brass-scaled-wrasse',[.3,.6,1.3,2.6,3.5,4],'Amber lights gather beneath the basalt arch.'],
    ['sunspindle','Sunspindle','R1','warm-current','deep',1,'s','SW',70,11,
      30,'day','summer','atlantic-sailfish',[8,13,25,49,68,84],'A golden thread crosses the split shadow beyond the reef.'],
    ['ring-lantern','Ring Lantern','R2','salt-cove','middle',2,'m','MI',45,8,
      18,'night',null,'glimmerfin',[.1,.25,.55,1,1.4,1.6],'A green loop closes against the current in the cut.'],
    ['the-soundless-oar','The Soundless Oar','R3','canyon','deep',6,'md','DJ',70,11,
      30,'oar','autumn','black-scabbardfish',[2,4,9,17,23,28],'A pale streak crosses the ripples beyond the east wall.'],
    ['cairn-mirror','Cairn Mirror','R4','north-lake','deep',8,'m','SP',55,9,
      18,'dawn',null,'glacier-ghostfish',[.3,.55,1.15,2.6,3.9,4.5],'The peaks meet in the reflection above the seep.'],
    ['ashen-comet','Ashen Comet','western-canyon','canyon','deep',1,'d','DJ',70,11,
      30,'day','winter','black-scabbardfish',[1,2,4,7,11,14],'A dark patch travels through the glints over the canyon.'],
    ['floodcall','Floodcall','four-fords','river-pool','middle',4,'b','WB',30,7,
      12,null,'spring','barbel',[.3,.6,1.2,2.5,3.6,4.2],'Pebbles flash under the eddy at the tail of the pool.'],
  ];
  const discoveries = Object.freeze(table.map(([key,name,site,habitat,depth,region,layer,family,gate,difficulty,
    denominator,phase,season,art,kg,sign]) => Object.freeze({
      id:'fish-'+key,key,name,site,habitat,depth,region,layer,family,gate,difficulty,denominator,
      phase,season,art,kg:Object.freeze(kg),sign,
      access:['R1','R3','western-canyon'].includes(site)?'boat':'shore',
      salinity:['O5','R1','R2','R3','western-canyon'].includes(site)?'salt':'fresh',
    })));
  const byId = new Map(discoveries.map(d=>[d.id,d]));
  const when = {dawn:'Dawn',dusk:'Dusk',twilight:'Dawn or dusk',day:'Daylight',night:'Night',
    oar:'Deep by day or midwater at night'};
  function timeHint(d) {
    return (when[d.phase] || 'Any time') + (d.season?' · best in '+d.season:'');
  }
  function inWindow(d,calendar,layer) {
    if(!['dawn','day','dusk','night'].includes(calendar?.phase))return false;
    if(d.phase==='oar')return calendar.phase==='day'&&layer==='deep' ||
      calendar.phase==='night'&&layer==='middle';
    return !d.phase || (d.phase==='twilight'?['dawn','dusk'].includes(calendar.phase):d.phase===calendar.phase);
  }
  function at(site) {
    if(site?.livingWaters!==true || site.patchReachable===false || site.iceHole!==undefined)return null;
    const d=byId.get(site.groundId==='western-canyon'?'fish-ashen-comet':site.discoveryId);
    if(!d || site.region!==d.region || site.salinity!==d.salinity ||
       (site.waterHabitat??site.habitat)!==d.habitat ||
       (site.depth==='mid'?'middle':site.depth)!==d.depth)return null;
    if(d.access==='boat' && site.openWater!==true)return null;
    if(d.site==='western-canyon')return site.groundId===d.site&&!site.islandId?d:null;
    if(d.site==='highwatch-east-tarn')return site.bodyId===d.site?d:null;
    if(d.site.startsWith('stream-') || d.site==='four-fords')return site.reachId===d.site?d:null;
    return site.islandId===d.site?d:null;
  }

  // Four casts per full ground. Focus follows three fruitless outings.
  const stronger=6, focus=12;
  const validCount = n=>Number.isInteger(n)&&n>=0&&n<=focus;
  function progress(actor,world) {
    const state=actor?.fishingPursuits;
    return state?.v===1&&actor.uid&&state.actor===actor.uid&&state.world===world&&
      Number.isSafeInteger(state.sequence)&&state.sequence>0?state:null;
  }
  function misses(actor,world,id) {
    const count=progress(actor,world)?.misses?.[id];
    return validCount(count)?count:0;
  }
  function odds(d,context) {
    const n=misses(context.angler,context.world,d.id);
    if(n===focus)return 1;
    return (n>=stronger?2:1)*(d.season && d.season===context.calendar?.season?1.5:1)/d.denominator;
  }
  // No rolls here. Only the just-settled cast can advance a pursuit, exactly once.
  function settle(actor,world,ended) {
    const book=actor?.fishingCast, candidate=ended?.candidate;
    const d=byId.get(candidate?.pursuit);
    if(!d || !actor.uid || book?.actor!==actor.uid || book.world!==world || book.active ||
       !Number.isSafeInteger(book.sequence) || book.sequence<=0 ||
       ended.id!==world+':'+actor.uid+':cast:'+book.sequence ||
       book.last?.id!==ended.id || book.last.status!==ended.status ||
       !['landed','escaped','quiet','break'].includes(ended.status))return false;
    const old=progress(actor,world);
    if(old && old.sequence>=book.sequence)return false;
    const selected=candidate.id===d.id;
    // A dead line cannot spend a focused encounter. A missed playable hook can.
    if(selected && (candidate.kind!=='bite'||!['landed','escaped'].includes(ended.status)))return false;
    const next={};
    for(const entry of discoveries) {
      const count=old?.misses?.[entry.id];
      if(validCount(count)&&count)next[entry.id]=count;
    }
    if(selected)delete next[d.id];
    else next[d.id]=Math.min(focus,(next[d.id]||0)+1);
    actor.fishingPursuits={v:1,actor:actor.uid,world,sequence:book.sequence,misses:next};
    return true;
  }
  function clue(d,context,rigName) {
    const n=misses(context.angler,context.world,d.id);
    const effort=n===focus?'A focused encounter awaits the next bite.':n>=stronger?'The trail is stronger.':'';
    return [d.sign,timeHint(d)+'.',d.access==='boat'?'Use an offshore boat.':'Cast from the bank.',
      rigName+' · Fishing '+d.gate+'.',effort].filter(Boolean).join(' ');
  }
  return Object.freeze({discoveries,at,odds,timeHint,inWindow,settle,clue});
})();
if(typeof module!=='undefined')module.exports=LivingFisheries;
