/* Drive the actual thumb control along a prepared collision-checked fixture route. */
async function drivePath(frame, path, run = true, allowResolvedCombat = false) {
  if(!path.length)return;
  // Centre alignment and fractional walking stops use the same .12-cell
  // tolerance. A cold town frame can contain two movement updates.
  const precision = .12;
  const position = () => frame.evaluate(() => ({ at:[Scene.debug().P.fx,Scene.debug().P.fy], cell:Scene.pos() }));
  const base = frame.locator('.movement-joystick'),box=await base.boundingBox();
  if (!box) throw Error('Movement joystick is not visible');
  const page = typeof frame.page === 'function' ? frame.page() : frame;
  const mouse = page.mouse, x = box.x + box.width / 2, y = box.y + box.height / 2;
  async function leg(target,dx,dy,running,tiles,from) {
    const mark=(step)=>console.log('joystick-leg '+dx+','+dy+' '+step+' '+(Date.now()-opened));
    const opened=Date.now();
    mark('begin');
    const distance = box.width / 2 * (running ? .84 : .38);
    await mouse.move(x, y);
    mark('pointer-positioned');
    const heading = await base.evaluate((n,{target,dx,dy,precision,from,tiles,running,allowResolvedCombat})=>{
      if(n.getAttribute('aria-disabled')==='true')return null;
      const heading=Scene.projectHeading(dx,dy);
      const listeners=new AbortController(), options={signal:listeners.signal};
      // Start the simulation budget when native input deflects the thumb.
      // Browser automation can take time between pressing and steering it.
      const budget=(tiles+1)*(running?600:900)+1200;
      let pointer, animation;
      window.__bwDriverLeg=new Promise(resolve=>{
        const timeout=setTimeout(()=>finish(false),4*budget);
        function finish(reached){
          clearTimeout(timeout);
          cancelAnimationFrame(animation);
          listeners.abort();
          if(pointer!==undefined&&n.hasPointerCapture(pointer))
            n.dispatchEvent(new PointerEvent('pointercancel',{pointerId:pointer}));
          const p=Scene.debug().P;
          resolve(reached?[p.fx,p.fy]:null);
        }
        n.addEventListener('pointerdown',e=>{pointer=e.pointerId;},{...options,once:true});
        function start(e){
          if(e.pointerId!==pointer||!n.hasPointerCapture(pointer))return;
          n.removeEventListener('pointermove',start);
          const sceneStart=Scene.tacticalTime();
          let [lastX,lastY]=from, progressed=performance.now();
          function stopAtCentre(){
            const p=Scene.debug().P, now=performance.now();
            if(!n.hasPointerCapture(pointer))return finish(false);
            if((dx?(p.fx-target[0])*dx>=0:Math.abs(p.fx-target[0])<=precision)&&
               (dy?(p.fy-target[1])*dy>=0:Math.abs(p.fy-target[1])<=precision))return finish(true);
            // Hosted verification has the real controls without the local test bridge.
            const local=window.__bw, fight=local?.F;
            const blockedByFight=fight&&!(allowResolvedCombat&&fight.live&&fight.st==='after'&&!fight.over&&!fight.busy);
            if(blockedByFight||local?.SB||local?.Q||Scene.tacticalTime()-sceneStart>=budget)return finish(false);
            if(p.fx!==lastX||p.fy!==lastY){lastX=p.fx;lastY=p.fy;progressed=now;}
            else if(now-progressed>1000)return finish(false);
            animation=requestAnimationFrame(stopAtCentre);
          }
          animation=requestAnimationFrame(stopAtCentre);
        }
        n.addEventListener('pointermove',start,options);
      });
      return heading;
    },{target,dx,dy,precision,from,tiles,running,allowResolvedCombat});
    mark('listener-ready');
    if(!heading)return false;
    const [sx,sy]=heading;
    try {
      await mouse.down();
      mark('down');
      await mouse.move(x + sx * distance, y + sy * distance);
      mark('deflected');
      const result=await frame.evaluate(()=>window.__bwDriverLeg);
      mark(result?'stopped':'unreached');
      return result;
    } finally { if(!page.isClosed())await mouse.up(); mark('released'); }
  }
  async function align(axis,coordinate,at) {
    const delta=coordinate-at[axis];
    if(Math.abs(delta)<=precision)return true;
    const target=at.slice();target[axis]=coordinate;
    const direction=Math.sign(delta);
    // Cross into the centre band from the near side before turning.
    target[axis]-=direction*precision/2;
    const stopped=await leg(target,axis===0?direction:0,axis===1?direction:0,false,1,at);
    return stopped&&Math.abs(stopped[axis]-coordinate)<=precision;
  }
  async function finishFractionalWalk(target,axis,direction,stopped) {
    for(let correction=0;stopped;correction++){
      const past=(stopped[axis]-target[axis])*direction;
      if(past>=0&&past<=precision)return true;
      if(correction===2)return false;
      // When a frame jumps the whole stop band, use the stick to approach
      // its nearest edge from the feet's actual stopped position.
      const adjusted=target.slice();
      const heading=past>precision?-direction:direction;
      if(past>precision)adjusted[axis]+=direction*precision;
      stopped=await leg(adjusted,axis===0?heading:0,axis===1?heading:0,false,1,stopped);
    }
    return false;
  }
  for (let i = 0; i < path.length;) {
    let from = await position();const point=path[i];
    const dx = Math.sign(point[0] - (Number.isInteger(point[0])?from.cell[0]:from.at[0]));
    const dy = Math.sign(point[1] - (Number.isInteger(point[1])?from.cell[1]:from.at[1]));
    if (!dx && !dy) {
      if(!await align(0,point[0],from.at))return;
      if(Math.abs(from.at[0]-point[0])>precision)from=await position();
      if(!await align(1,point[1],from.at))return;
      i++;continue;
    }
    // Tile ownership can change before the feet reach its centre. Releasing
    // for dialogue at that boundary must not carry an offset into a narrow turn.
    const axis=!dx?0:!dy?1:null;
    if(axis!==null&&Math.abs(from.at[axis]-point[axis])>precision){
      if(!await align(axis,point[axis],from.at))return;
      from=await position();
    }
    let end = i;
    while (end + 1 < path.length && path[end + 1][0] - path[end][0] === dx && path[end + 1][1] - path[end][1] === dy) end++;
    const target = path[end];
    const current=from.at;
    const stepX=dx?Math.sign(target[0]-current[0]):0,stepY=dy?Math.sign(target[1]-current[1]):0;
    const stopped=await leg(target,stepX,stepY,run,end-i+1,current);
    if(!stopped)return;
    const axisMoved=stepX&&!stepY?0:stepY&&!stepX?1:null;
    if(!run&&axisMoved!==null&&!Number.isInteger(target[axisMoved])&&
       !await finishFractionalWalk(target,axisMoved,axisMoved===0?stepX:stepY,stopped))return;
    i = end + 1;
  }
}
module.exports = { drivePath };
