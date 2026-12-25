/* Ordinary creature attacks. Coordinates remain on the physical world grid. */
const CreatureAttacks = (() => {
  const shot = (style, range=7, windup=.75, speed=10, extra={}) =>
    ({type:'shot',style,range,windup,speed,radius:.32,magic:style!==null,...extra});
  const spell = shot('spark');
  const arrow = shot(null,7,.65,13);
  const fireball = shot('fire',8,1.2,6,{radius:.5,burst:1.1,stagger:true,power:2.05,notice:.65});
  const measureBolt = shot('crystal',8,1.3,6.5,{power:1.08});
  const measureSweep = {type:'line',style:'storm',range:8,windup:1.48,delay:.12,radius:.45,magic:false,power:1.12,measure:true};
  const measureOverlap = {...measureSweep,windup:1.65,followup:measureBolt};
  const named = {
    b104:shot('spark',5,.7,10,{notice:1}),
    d22:shot('marsh',7,.9,8,{notice:.85}), l08:shot('marsh',7,.9,8),
    l15:shot('grave',7,1.05,7), d32:shot('grave',6), b404:shot('sun',6),
    b304:shot('grave',6),
    'bell-wraith':shot('grave'), 'wreck-siren':shot('frost'),
    'funeral-bellringer':shot('grave'), 'spore-shepherd':shot('marsh'),
    'silk-weaver':{type:'mark',style:'web',range:6,windup:1.15,delay:.22,radius:1.35,magic:true},
    'ashwing-dragon':fireball,
    'cinder-drake':{type:'cone',style:'fire',pattern:'breath',range:2.8,windup:1.5,magic:true},
    l14:fireball,
    'bellows-drake':shot('fire',6,.85,9,{notice:.85,stagger:true}),
    d52:shot('fire',4,1,8),
    'rivet-thrower':shot(null,7,.78,14,{notice:.65}),
    d62:{type:'line',style:'storm',range:7,windup:1.05,delay:.15,radius:.42,magic:true,stagger:true,notice:.9},
    b602:shot('crystal'), b603:{type:'contact',range:1.35,windup:.65,magic:false}, 'prism-weaver':shot('crystal'),
    b702:shot('frost',5,.85,10), b704:shot('blizzard'),
    'glacier-seer':shot('frost',8,1.05,7,{radius:.48,stagger:true,power:1.45,notice:.8}),
    l30:{type:'mark',style:'rewrite',range:6,windup:.85,delay:.45,radius:1.1,magic:true,stagger:true},
    d82:shot('rewrite'), b802:shot('rewrite'), redactor:shot('rewrite'), 'charter-wraith':shot('rewrite'),
    'paper-moth':{type:'contact',range:1.35,windup:.65,magic:false},
    l12:{type:'contact',range:1.35,windup:.85,magic:false,notice:.65},
  };
  const fireCone={type:'cone',style:'fire',pattern:'sweep',range:4.6,windup:1.25,magic:true};
  const identity=e=>e.species || e.inst?.lk || e.inst?.art || e.inst?.tpl || e.tpl;
  function select(e, opponent, profile) {
    if(e.challengeBoss)return measureSweep;
    if(!['mon','dmon','guard'].includes(e.kind)||e.rankedOpponent||e.mastery||e.deepBoss||e.lieutenant||e.tutorial||opponent?.trial||opponent?.animal)return null;
    // A free-roaming variant never inherits a scripted dungeon attack.
    if(opponent?.wildlife)return null;
    const id=identity(e), attack=named[id];
    if(attack)return attack;
    if(opponent?.pattern)return null;
    return profile.magic?spell:profile.ranged?arrow:null;
  }
  function choose(attack, distance, state) {
    if(attack===measureSweep && state){
      if(state.hp<=state.max*.4 && state.round%3===2)return measureOverlap;
      if(state.round%2===1)return measureBolt;
    }
    return attack===fireball&&distance<=2.4?fireCone:attack;
  }
  function point(origin, aim, reach) {
    const x=aim[0]-origin[0],y=aim[1]-origin[1],d=Math.hypot(x,y)||1;
    return [origin[0]+x/d*reach,origin[1]+y/d*reach];
  }
  function aim(attack,origin,target,velocity) {
    if(attack?.type!=='shot'||!velocity)return target;
    let time=attack.windup;
    for(let i=0;i<3;i++){
      const x=target[0]+velocity[0]*time,y=target[1]+velocity[1]*time;
      time=attack.windup+Math.min(attack.range,Math.hypot(x-origin[0],y-origin[1]))/attack.speed;
    }
    return [target[0]+velocity[0]*time,target[1]+velocity[1]*time];
  }
  function release(attack, origin, aim, source, state) {
    const end=attack.type==='mark'?aim:point(origin,aim,attack.range);
    return {attack,origin,end,at:attack.type==='mark'?end:origin,age:0,source,state,round:state.round-1};
  }
  function distanceToSegment(a,b,p) {
    const x=b[0]-a[0],y=b[1]-a[1],sq=x*x+y*y;
    const u=sq?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/sq)):0;
    return Math.hypot(a[0]+x*u-p[0],a[1]+y*u-p[1]);
  }
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function visible(sight,a,b){return sight(...a,...b);}
  function advance(flight,dt,player,sight) {
    const {attack,origin,end,at}=flight;
    flight.age+=dt;
    if(attack.type==='mark'){
      if(flight.age<attack.delay)return '';
      return length(end,player)<=attack.radius&&visible(sight,end,player)?'hit':'end';
    }
    if(attack.type==='line'){
      if(flight.age<attack.delay)return '';
      flight.at=origin;
      const distance=length(origin,end);
      for(let d=.16;d<=distance;d+=.16){
        const next=point(origin,end,d);
        if(!visible(sight,flight.at,next))break;
        flight.at=next;
      }
      return distanceToSegment(origin,flight.at,player)<=attack.radius&&visible(sight,origin,player)?'hit':'end';
    }
    const step=Math.min(attack.speed*dt,length(at,end));
    const next=step===0?end:point(at,end,step);
    // Small substeps let a wall stop the projectile before testing contact beyond it.
    const parts=Math.max(1,Math.ceil(step/.16));
    for(let i=1;i<=parts;i++){
      const p=[at[0]+(next[0]-at[0])*i/parts,at[1]+(next[1]-at[1])*i/parts];
      if(!visible(sight,flight.at,p))return burst(flight,player,sight);
      if(distanceToSegment(flight.at,p,player)<=attack.radius&&visible(sight,p,player)){
        flight.at=p;
        return 'hit';
      }
      flight.at=p;
    }
    return length(flight.at,end)<1e-6?burst(flight,player,sight):'';
  }
  function burst(flight,player,sight){
    return flight.attack.burst&&length(flight.at,player)<=flight.attack.burst&&visible(sight,flight.at,player)?'hit':'end';
  }
  return {identity, select, choose, point, aim, release, advance};
})();
if(typeof module!=='undefined')module.exports=CreatureAttacks;
