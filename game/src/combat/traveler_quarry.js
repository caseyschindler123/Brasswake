/* A distant opponent belongs to a single expedition, never to a map slot.
   A visible slot has its own lifetime. Only the abstract opponent can reload. */
const TravelerQuarry=(()=>{
  const valid=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  const key=(a,start)=>['hunt',a.id,a.life,a.trip,a.scene,a.leg,start].join(':');
  const matches=(a,q)=>q.world===a.seed&&q.id===key(a,q.start)&&a.hp>0&&a.at&&a.hunt>0&&
    !a.returning&&!a.lodged&&!a.voyage&&!a.landing&&!a.pursuit;
  function restore(a,raw,clock){
    const q=raw?.quarry;
    if(!q||q.live||!matches(a,q)||!Number.isInteger(q.site)||!valid(q.site,0,15)||
        !valid(q.start,Math.max(0,clock-3600),clock)||!valid(q.last,q.start,clock)||
        !valid(q.turn,q.last,q.last+30)||!valid(q.counter,q.last,q.last+30)||
        !valid(q.gap,.5,15)||!Number.isInteger(q.rng)||!valid(q.rng,0,4294967295)||
        typeof q.species!=='string'||!/^[\w-]{1,64}$/.test(q.species))return;
    const s=q.foe;
    if(!s||!valid(s.hp,1,s.max)||!valid(s.max,1,100000)||!Number.isInteger(s.round)||
        !valid(s.round,0,5000)||s.mana!==null&&!valid(s.mana,0,10000))return;
    const foe={hp:s.hp,max:s.max,mana:s.mana,round:s.round,windup:0,cooldown:0};
    for(const k of ['slow','slowTime','controlImmune','exposed','manaRecovery']){
      if(s[k]==null)continue;
      if(!valid(s[k],0,k==='slow'?1:30))return;
      foe[k]=s[k];
    }
    // Casts and projectiles are transient on reload. The spent resources,
    // position, recovery and next opportunity are still binding.
    const {world,id,site,species,start,last,turn,counter,gap,rng}=q;
    const danger=valid(q.danger,0,10000)?q.danger:0;
    a.quarry={world,id,site,species,start,last,turn,counter,gap,rng,danger,foe};
  }
  function random(q){
    q.rng=(Math.imul(q.rng,1664525)+1013904223)>>>0;
    return q.rng/4294967296;
  }
  return {key,matches,restore,random};
})();
if(typeof module!=='undefined')module.exports=TravelerQuarry;
