/* Continuous manual motion over the existing tile-owned collision and events. */
const Movement = (() => {
  const radius = .16;
  function clear(x, y, blocked, fromX, fromY) {
    return [[-radius,-radius],[radius,-radius],[-radius,radius],[radius,radius]]
      .every(([dx,dy]) => {
        const bx=Math.round(x+dx),by=Math.round(y+dy);if(!blocked(bx,by))return true;
        // A dynamic occupant may have reserved an already overlapped cell.
        // Permit movement out of that overlap, never deeper into the blocker.
        return Number.isFinite(fromX)&&Math.abs(fromX-bx)<.5+radius&&Math.abs(fromY-by)<.5+radius
          && Math.hypot(x-bx,y-by)+1e-9>=Math.hypot(fromX-bx,fromY-by);
      });
  }
  // Sweep the square footprint through each tile touched by a short step.
  // Point samples at the ends can miss a corner grazed between them.
  function segmentClear(x,y,nx,ny,blocked) {
    if (![x,y,nx,ny].every(Number.isFinite)) return false;
    const dx=nx-x,dy=ny-y,reach=.5+radius;
    const left=Math.round(Math.min(x,nx)-radius),right=Math.round(Math.max(x,nx)+radius);
    const top=Math.round(Math.min(y,ny)-radius),bottom=Math.round(Math.max(y,ny)+radius);
    for(let by=top;by<=bottom;by++) for(let bx=left;bx<=right;bx++){
      if (!blocked(bx,by)) continue;
      // A newly occupied tile may overlap the starting footprint. Permit
      // tangential or outward movement without crossing through the blocker.
      if(Math.abs(x-bx)<reach&&Math.abs(y-by)<reach){
        if((x-bx)*dx+(y-by)*dy>=-1e-12)continue;
        return false;
      }
      const tx=dx?(bx-x)/dx:0,ty=dy?(by-y)/dy:0;
      const spanX=dx?reach/Math.abs(dx):Infinity,spanY=dy?reach/Math.abs(dy):Infinity;
      if(Math.max(0,tx-spanX,ty-spanY)<Math.min(1,tx+spanX,ty+spanY))return false;
    }
    return true;
  }
  // End a rejected footstep just inside the current tile. Otherwise a later
  // shorter frame can fit into the leftover gap and count as another walk.
  function edgeStep(position,delta) {
    if(!delta)return 0;
    const gap=Math.round(position)+Math.sign(delta)*(.5-radius-1e-7)-position;
    return gap*delta>0&&Math.abs(gap)<=Math.abs(delta)?gap:0;
  }
  function advance(actor, dx, dy, distance, blocked, entered = () => true, clearStep, slideStep, afterStep, onFoot=false) {
    const length = Math.hypot(dx,dy);
    if (!length || !(distance > 0) || !Number.isFinite(distance)) return 0;
    const steps = Math.ceil(distance/.06), sx = dx/length*distance/steps, sy = dy/length*distance/steps;
    const canMove=(x,y,nx,ny)=>segmentClear(x,y,nx,ny,blocked)&&(!clearStep||clearStep(x,y,nx,ny));
    let travelled = 0;
    for (let i=0;i<steps;i++) {
      const x=actor.fx, y=actor.fy;
      if (canMove(x,y,x+sx,y+sy)) {actor.fx+=sx;actor.fy+=sy;}
      else {
        const slide=slideStep?.(x,y,x+sx,y+sy);
        if(slide&&Math.hypot(...slide)>.001&&canMove(x,y,x+slide[0],y+slide[1])){
          actor.fx+=slide[0];actor.fy+=slide[1];
        }else if(sx&&canMove(x,y,x+sx,y))actor.fx+=sx;
        else if(sy&&canMove(x,y,x,y+sy))actor.fy+=sy;
        if(onFoot&&actor.fx===x&&actor.fy===y){
          const ax=edgeStep(x,sx),ay=edgeStep(y,sy);
          if((ax||ay)&&canMove(x,y,x+ax,y+ay)){actor.fx+=ax;actor.fy+=ay;}
        }
      }
      afterStep?.(x,y);
      travelled+=Math.hypot(actor.fx-x,actor.fy-y);
      const nx=Math.round(actor.fx),ny=Math.round(actor.fy);
      if (nx!==actor.x||ny!==actor.y) {
        actor.x=nx;actor.y=ny;
        if (entered(nx,ny)===false) break;
      }
    }
    return travelled;
  }
  function stop(actor) { if(actor){actor.path=[];actor.run=false;actor.manual=false;actor.moving=false;} }
  function advanceOnFoot(actor,dx,dy,distance,blocked,entered,clearStep,slideStep,afterStep){
    return advance(actor,dx,dy,distance,blocked,entered,clearStep,slideStep,afterStep,true);
  }
  return {advance,advanceOnFoot,stop,clear,segmentClear,radius};
})();
if(typeof module!=='undefined')module.exports=Movement;
