/* Local intent for one awake group. Scene handles actual movement and combat.
   Keep only state between decisions. Inputs are live members with integer tile
   coordinates and stable slots. The caller resolves visibility before threats. */
const WildernessGroups = (() => {
  const moves8 = [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
  const open = () => true;
  const at = e => [e.x, e.y];
  const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
  const point = (e,angle,r) => [Math.round(e.x+r*Math.cos(angle)),Math.round(e.y+r*Math.sin(angle))];
  const direction = (e,goal) => [Math.sign(goal[0]-e.x), Math.sign(goal[1]-e.y)];
  const closest = (members,p) => members.reduce((a,b) => !a || distance(b,p)<distance(a,p) ? b : a, null);
  // An animal already taking a step can still be its family's guardian.
  // Only a committed player interaction suspends that role.
  const committed = e => e.busy || e.pinned || e.engaged || e.chase>0;

  // A group's decisions never consume terrain, loot or combat randomness.
  function phaseAngle(seed,cycle) {
    let n=0;
    for (const c of String(seed)) n=(Math.imul(n,31)+c.charCodeAt(0))|0;
    n+=Math.imul(cycle,2654435761);
    n=Math.imul(n^(n>>>16),2246822507);
    n=Math.imul(n^(n>>>13),3266489909);
    return ((n^(n>>>16))>>>0)/4294967296*Math.PI*2;
  }

  // Pick a local destination. A retreat prefers an open, safe direction and
  // can also favor cover or connected water. Avoid pushing against a home edge.
  function destination(e,angle,flight,legal,preferred) {
    let best=at(e), score=0;
    for (const turn of [0,.55,-.55,1.1,-1.1,1.57,-1.57,Math.PI]) {
      if (flight && Math.abs(turn)>1.57) continue;
      for (const r of [6,4,2]) {
        const p=point(e,angle+turn,r);
        if (!legal(p[0],p[1],e)) continue;
        const value=r - Math.abs(turn) + (preferred?.(p[0],p[1],e) ? 5 : 0);
        if (value>score) { score=value; best=p; }
        if (turn===0 && r===6 && !preferred) return p;
      }
    }
    return best;
  }

  // A bounded detour for each member. Reserve an adjacent tile only. A
  // blocked animal can wait while its neighbor passes through a narrow gap.
  function route(e,goal,legal,clear,taken,avoid,clearance) {
    const hold={goal:at(e),step:null};
    const score=(x,y)=>(x-goal[0])**2+(y-goal[1])**2;
    const start=score(e.x,e.y);
    if (!start) return hold;
    const limit=avoid ? Math.min(distance(e,avoid),clearance) : 0;
    const pass=(x,y,dx,dy)=>{
      const nx=x+dx,ny=y+dy;
      return legal(nx,ny,e) && (!dx || !dy || legal(x,ny,e) && legal(nx,y,e)) &&
        (!avoid || Math.hypot(nx-avoid.x,ny-avoid.y)>=limit);
    };
    // Walk a short unobstructed ray first. Greedy one-tile decisions alone
    // oscillate at U-shaped obstructions when the detour leads away.
    const direct=direction(e,goal);
    let x=e.x,y=e.y;
    for (let i=0;i<10;i++) {
      const dx=Math.sign(goal[0]-x), dy=Math.sign(goal[1]-y);
      if (!pass(x,y,dx,dy) || !i && (taken.has((x+dx)+','+(y+dy)) || !clear(e,dx,dy))) break;
      x+=dx;
      y+=dy;
      if (x===goal[0] && y===goal[1]) return {goal,step:direct};
    }
    const queue=[[e.x,e.y,null]], seen=new Set([e.x+','+e.y]);
    let best=hold, cost=start;
    for (let i=0; i<queue.length && i<36; i++) {
      const [x,y,first]=queue[i];
      for (const delta of moves8) {
        const [dx,dy]=delta, nx=x+dx, ny=y+dy, key=nx+','+ny;
        if (seen.has(key) || !pass(x,y,dx,dy)) continue;
        if (!first && (taken.has(key) || !clear(e,dx,dy))) continue;
        seen.add(key);
        const next=score(nx,ny);
        if (next<cost) {
          best={goal:[nx,ny],step:first || [dx,dy]};
          cost=next;
          if (cost===0) return best;
        }
        queue.push([nx,ny,first || [dx,dy]]);
      }
    }
    return best;
  }

  function step(previous, {
    members=[], home, range=30, dt=.25, threat, mode='flee', seed=0,
    allowed=open, clear=open, preferred
  }) {
    const moves=new Map();
    const live=members.filter(e=>!e.dead && e.dying==null && !e.hidden)
      .sort((a,b)=>a.slot-b.slot);
    if (!live.length) return {state:null,moves};
    const free=live.filter(e=>!committed(e));
    const adults=live.filter(e=>!e.young);
    const young=live.filter(e=>e.young);
    const leader=adults[0] || live[0];
    const origin=home || previous?.home || at(leader);
    const legal=(x,y,e)=>Math.hypot(x-origin[0],y-origin[1])<=range && allowed(x,y,e);
    const state=previous ? {...previous} : {
      home:origin,phase:'graze',elapsed:0,cycle:0,leader:leader.slot,guard:null,target:null
    };
    const visible=threat && !threat.hidden && !threat.protected && Number.isFinite(threat.x) && Number.isFinite(threat.y);
    const watcher=visible && closest(live,threat);
    const d=watcher ? distance(watcher,threat) : Infinity;
    const predator=mode==='pack'||mode==='ambush';
    const defenders=(mode==='defend'||mode==='circle') && young.length && free.some(e=>!e.young);
    const transition=(phase,target=null)=>{
      state.phase=phase;
      state.elapsed=0;
      state.target=target;
    };
    if (leader.slot!==state.leader) {
      state.leader=leader.slot;
      state.target=null;
    }
    state.elapsed+=Math.max(0,Math.min(1,dt));
    const center={
      x:Math.round(live.reduce((sum,e)=>sum+e.x,0)/live.length),
      y:Math.round(live.reduce((sum,e)=>sum+e.y,0)/live.length)
    };
    const recover=()=>{
      state.guard=null;
      transition('recover',at(closest(adults.length ? adults : live,center)));
    };
    const escape=()=>{
      const away=Math.atan2(leader.y-threat.y,leader.x-threat.x);
      transition('flee',destination(leader,away,true,legal,preferred));
      state.guard=null;
    };
    const guarding=['gather','warn','defend'].includes(state.phase);
    if (guarding && !defenders) recover();
    else if (guarding && !free.some(e=>e.slot===state.guard && !e.young)) {
      // A new guardian always warns before it moves toward a threat.
      state.guard=null;
      transition('alert');
    }
    switch (state.phase) {
      case 'graze':
        if (d<=(predator ? 8 : 5.5)) {
          state.scout=watcher.slot;
          transition('alert');
        } else if (!state.target || state.elapsed>=10) {
          const angle=phaseAngle(seed,state.cycle++);
          const lagging=live.some(e=>distance(e,leader)>10);
          transition('graze',lagging ? at(leader) : destination(leader,angle,false,legal,preferred));
        }
        break;
      case 'alert':
        if (d>(predator ? 9 : 6.5)) recover();
        else if (state.elapsed>=.75) {
          if (predator) transition(mode==='pack' ? 'stalk' : 'ambush');
          else if (defenders) {
            state.guard=closest(free.filter(e=>!e.young),threat).slot;
            transition('gather',[center.x,center.y]);
          } else escape();
        }
        break;
      case 'gather':
        if (d>6.5) recover();
        else if (state.elapsed>=1.5) transition('warn',state.target);
        break;
      case 'warn':
        if (d>5.5) recover();
        else if (state.elapsed>=2 && d<=3) transition('defend',state.target);
        else if (state.elapsed>=4) escape();
        break;
      case 'defend':
        if (d>4 || state.elapsed>=1.25) recover();
        break;
      case 'stalk':
      case 'ambush':
        if (!predator || d>9 || state.elapsed>=3) recover();
        break;
      case 'flee':
        if (state.elapsed>=3 || (!visible && state.elapsed>=1)) recover();
        break;
      case 'recover':
        if (state.elapsed>=6) transition('graze');
        break;
    }
    const taken=new Set(live.map(e=>e.x+','+e.y));
    const anchor=state.target || at(leader);
    const heading=phaseAngle(seed,state.cycle);
    const facing=visible ? at(threat) : null;
    const toward=visible ? Math.atan2(threat.y-anchor[1],threat.x-anchor[0]) : 0;
    const guardingNow=['gather','warn','defend'].includes(state.phase);
    for (const [i,e] of live.entries()) {
      if (e.tx!=null || committed(e)) continue;
      const ordinal=Math.max(0,adults.indexOf(e));
      const guardian=e.young && adults.length ? adults[young.indexOf(e)%adults.length] : null;
      const memberAngle=heading+i*2.399963;
      const spread=(mode==='flock' ? 1.25 : 2)*Math.sqrt(i);
      let goal=at(e), action=state.phase, run=false, look=null;
      if (state.phase==='alert') {
        if (e.slot===state.scout || state.elapsed>=.15+(i%4)*.12) look=facing;
        else action='graze';
      } else if (guardingNow) {
        const area={x:anchor[0],y:anchor[1]};
        if (e.young) {
          goal=point(area,memberAngle,young.length>1 ? 1 : 0);
          action='shelter';
        } else if (mode==='circle') {
          const slot=(ordinal-adults.findIndex(a=>a.slot===state.guard))/adults.length;
          const angle=toward+slot*Math.PI*2;
          goal=point(area,angle,Math.max(2,Math.ceil(adults.length/3)));
          look=point(e,angle,2);
          action='circle';
        } else if (e.slot===state.guard) {
          goal=point(area,toward,2);
          look=facing;
          if (state.phase==='defend') {
            // A short bluff charge. The scene remains the sole combat owner.
            goal=point(area,toward,3);
            run=true;
          }
        } else {
          goal=point(area,memberAngle,2);
          action='escort';
        }
      } else if (state.phase==='stalk' || state.phase==='ambush') {
        look=facing;
        if (state.phase==='stalk' && (e.slot===state.scout || e===leader) && distance(e,threat)>3)
          goal=point(threat,Math.atan2(e.y-threat.y,e.x-threat.x),3);
      } else if (state.phase==='flee') {
        if (state.elapsed>=(i%4)*.12) {
          goal=e===leader ? anchor : point({x:anchor[0],y:anchor[1]},memberAngle,e.young ? 1 : 2);
          run=true;
        } else {
          action='alert';
          look=facing;
        }
      } else if (guardian) {
        action='follow';
        if (distance(e,guardian)>1.5) goal=point(guardian,memberAngle,1);
        run=distance(e,guardian)>5;
      } else if (e===leader) {
        goal=anchor;
        if (state.phase==='graze' && state.elapsed<.5) goal=at(e);
      } else {
        goal=point(leader,memberAngle,Math.max(1,Math.min(spread,state.phase==='recover' ? 3 : 6)));
        run=distance(e,leader)>8;
        if (state.phase==='graze' && !run && state.elapsed<(i%5)*.35) goal=at(e);
      }
      const clearance=action==='defend' ? 1.25 : action==='flee' ? Infinity : 2;
      const result=route(e,goal,legal,clear,taken,visible ? threat : null,clearance);
      if (result.step) taken.add((e.x+result.step[0])+','+(e.y+result.step[1]));
      const face=look && direction(e,look);
      moves.set(e.slot,{...result,action,run:run && !!result.step,face:face && (face[0] || face[1]) ? face : null});
    }
    return {state,moves};
  }

  return {step};
})();
if (typeof module!=='undefined' && module.exports) module.exports=WildernessGroups;
