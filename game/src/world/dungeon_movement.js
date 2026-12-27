/* Dungeon travel and idle choices. Combat keeps its own pursuit and return rules. */
const DungeonMovement = (() => {
  const styles = {
    cautious:    {wall:1, speed:2.60, sites:3, radius:3, pause:.45, scout:2.2},
    methodical:  {wall:1, speed:2.75, sites:5, radius:4, pause:.32, scout:1.8},
    explorer:    {wall:-1,speed:2.95, sites:11,radius:5, pause:.28, scout:1.3},
    hunter:      {wall:-1,speed:3.05, sites:7, radius:5, pause:.14, scout:1.1},
    opportunist: {wall:0, speed:2.90, sites:4, radius:4, pause:.21, scout:1.5},
    bold:        {wall:-1,speed:3.16, sites:9, radius:5, pause:0,   scout:1.0}
  };
  function traveler(a,look) {
    // Disposition and permanent identity survive a new trip and a new life.
    const variant=(a.id+(a.identityLife??a.life))%2;
    switch(look.disposition){
      case 'cowardly': return styles.cautious;
      case 'cautious': return variant?styles.methodical:styles.cautious;
      case 'pragmatic':return variant?styles.opportunist:styles.methodical;
      case 'brave':return variant?styles.explorer:styles.hunter;
      default:return styles.bold;
    }
  }
  function byWall(m,x,y) {
    const i=y*m.w+x;
    return !!(m.solid[i-1]||m.solid[i+1]||m.solid[i-m.w]||m.solid[i+m.w]);
  }
  function preference(m,style,side) {
    // The last tie varies by outing. Favor a lane without charging extra distance.
    return (x,y,nx,ny)=> (byWall(m,nx,ny)?style.wall*4:0)+
      (nx===x ? (side<.5 ? 1 : -1) : 0);
  }
  function scout(m,e,choices,style,random=Math.random) {
    let best=-Infinity,turn;
    for(const [dx,dy] of choices){
      const straight=e.scoutStep && dx===e.scoutStep[0] && dy===e.scoutStep[1];
      const reverse=e.scoutStep && dx===-e.scoutStep[0] && dy===-e.scoutStep[1];
      const score=random()+(byWall(m,e.x+dx,e.y+dy)?style.wall*.5:0)+
        (straight?.24:reverse?-1:0);
      if(score>best){best=score;turn=[dx,dy];}
    }
    return turn;
  }

  const groups={
    scurry:'b101 d11 cinder-mouse snow-rat d41 tomb-beetle b503 quartz-beetle bookworm',
    sidle:'b103 anchor-crab',
    ambush:'d42 l10 l11 silk-hunter silk-weaver b504 prism-weaver b202 l09 reedback-leech mire-crocodile root-strangler sluice-maw',
    patrol:'d12 d31 d72 d81 l31 l16 cove-sentry barnacle-warden drowned-bailiff barrow-champion oathbound-knight vent-custodian registry-automaton brass-bailiff iron-librarian',
    drift:'b304 b404 b602 b603 b702 b704 bell-wraith charter-wraith deep-seam-shade b502 cave-moth paper-moth burrow-bat chime-bat d82',
    prowl:'d21 b403 d51 d71 l21 l29 cairn-hound great-cairn-hound marrow-stalker hedge-stalker shelf-stalker whiteout-stalker echo-hunter',
    lumber:'b302 b604 b804 l23 l12 vault-tome-golem walking-furnace foundry-juggernaut rime-mammoth ossuary-giant drowned-colossus keelbreaker weir-hydra root-dragon geode-wyrm dross-breaker iron-ram',
    roam:'l04 b104 wreck-diver wreck-siren b205 b201 d22 l08 flood-eel d32 l15 funeral-bellringer blind-burrower hollowback spore-shepherd rivet-thrower d52 bellows-drake iron-mantis crucible-tender d61 b601 d62 glacier-seer redactor l30'
  };
  const behavior=new Map();
  for(const [name,ids] of Object.entries(groups))for(const id of ids.split(' '))behavior.set(id,name);
  const habits={
    scurry:{radius:2,rest:.25,burst:3}, sidle:{radius:1,rest:1.6,burst:1},
    ambush:{radius:1,rest:4,burst:1}, patrol:{radius:2,rest:1,burst:4},
    drift:{radius:2,rest:.45,burst:3}, prowl:{radius:2,rest:.7,burst:3},
    lumber:{radius:1,rest:2.3,burst:1}, roam:{radius:1,rest:1,burst:2}
  };
  function reserve(layout) {
    const blocked=new Set(), homes=new Set(), packs=new Map();
    const mark=(x,y,r=0)=>{
      for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++)blocked.add(j*layout.w+i);
    };
    mark(...layout.entry.map(Math.round),3);
    for(const e of layout.entities){
      if(e.huntDistrict){
        homes.add(e.y*layout.w+e.x);
        for(let y=e.y-2;y<=e.y+2;y++)for(let x=e.x-2;x<=e.x+2;x++){
          const cell=y*layout.w+x, nearby=packs.get(cell);
          if(!nearby)packs.set(cell,e);
          else if(nearby.pack!==e.pack||nearby.huntDistrict!==e.huntDistrict)packs.set(cell,true);
        }
      }else mark(e.x,e.y,e.kind==='dtravel'?3:1);
      for(const [x,y] of e.cells||[])mark(x,y);
    }
    return {blocked,homes,packs};
  }
  function idle(m,e,directions,clear,random=Math.random) {
    const kind=behavior.get(e.species)||'roam', habit=habits[kind];
    const [hx,hy]=e.home, axis=(hx+hy)%2;
    const {blocked,homes,packs}=m.idleReserve??=reserve(m.layout);
    let best=-Infinity,next;
    for(const [dx,dy] of directions){
      const x=e.x+dx,y=e.y+dy,i=y*m.w+x;
      const distance=Math.hypot(x-hx,y-hy);
      if(distance>habit.radius||distance>1&&packs.get(i)===true||
          distance>0&&(blocked.has(i)||homes.has(i))||m.keep[i]||
          m.doorApproaches?.has(i)||!clear(e,dx,dy))continue;
      let score=random();
      if(kind==='scurry'&&byWall(m,x,y))score+=1.25;
      if(kind==='sidle' && (axis?dx:dy)===0)score+=1;
      if(kind==='patrol' && (axis?dx:dy)===0)score+=2;
      if(kind==='drift' && dx && dy)score+=.6;
      if(kind==='prowl' && !byWall(m,x,y))score+=.6;
      if(e.idleStep){
        const dot=dx*e.idleStep[0]+dy*e.idleStep[1];
        if(dot<0)score-=.8;
        if(dot>0)score+=kind==='patrol'?1.5:.35;
      }
      if(score>best){best=score;next=[dx,dy];}
    }
    e.idleStep=next;
    e.idleCount=next?(e.idleCount||0)+1:0;
    if(!next||e.idleCount>=habit.burst){
      e.idleCount=0;
      e.t=habit.rest*(1+random());
    }else e.t=0;
    return next;
  }
  return {traveler,preference,scout,behavior,habits,idle};
})();
if(typeof module!=='undefined')module.exports=DungeonMovement;
