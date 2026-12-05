/* Drive the actual thumb control along a prepared collision-checked fixture route. */
async function drivePath(frame, path, run = true, allowResolvedCombat = false) {
  if(!path.length)return;
  // One clamped walking frame can travel .11 cells. Alignment is performed by
  // input, so its precision must accommodate that frame without snapping P.
  const precision = .12;
  const position = () => frame.evaluate(() => ({ at:[Scene.debug().P.fx,Scene.debug().P.fy], cell:Scene.pos() }));
  const base = frame.locator('.movement-joystick'),box=await base.boundingBox();
  if (!box) throw Error('Movement joystick is not visible');
  const page = typeof frame.page === 'function' ? frame.page() : frame;
  const mouse = page.mouse, x = box.x + box.width / 2, y = box.y + box.height / 2;
  async function leg(target,dx,dy,running,tiles,from) {
    const distance = box.width / 2 * (running ? .84 : .38);
    const available=await base.evaluate(n=>{
      if(n.getAttribute('aria-disabled')==='true')return false;
      n.addEventListener('pointerdown',e=>n.dataset.driverPointer=String(e.pointerId),{once:true});return true;
    });
    if(!available)return false;
    await mouse.move(x, y);
    await mouse.down();
    try {
      // Observe progress in the rendering page. Polling it across the browser
      // protocol every 40 ms generated thousands of trace actions on a full
      // guided day, competing with WebKit rendering and delaying teardown.
      // Input, the collision authority and the actual crossing remain intact.
      await frame.evaluate(({target,dx,dy,precision,from,tiles,running,allowResolvedCombat})=>{
        const n=document.querySelector('.movement-joystick');n.dataset.driverReached='';
        // Distance advances on clamped scene time. A busy WebKit frame can take
        // longer to paint than the simulation step it contributes.
        const started=performance.now(), sceneStart=Scene.tacticalTime();
        const budget=(tiles+1)*(running?600:900)+1200;
        let last=from.join(','),progressed=started;
        window.__bwDriverLeg=new Promise(resolve=>{
          function stopAtCentre(){
            const p=Scene.debug().P,now=performance.now();
            if(!n.hasPointerCapture(+n.dataset.driverPointer)){resolve(false);return;}
            if((dx?(p.fx-target[0])*dx>=0:Math.abs(p.fx-target[0])<=precision)&&(dy?(p.fy-target[1])*dy>=0:Math.abs(p.fy-target[1])<=precision)){
              n.dataset.driverReached='true';n.dispatchEvent(new PointerEvent('pointercancel',{pointerId:+n.dataset.driverPointer}));resolve(true);return;
            }
            const fight=__bw.F;
            const blockedByFight=fight&&!(allowResolvedCombat&&fight.live&&fight.st==='after'&&!fight.over&&!fight.busy);
            if(blockedByFight||__bw.SB||__bw.Q||Scene.tacticalTime()-sceneStart>=budget||now-started>=4*budget){resolve(false);return;}
            const current=[p.fx,p.fy].join(',');
            if(current!==last){last=current;progressed=now;}
            else if(now-progressed>1000){resolve(false);return;}
            requestAnimationFrame(stopAtCentre);
          }
          requestAnimationFrame(stopAtCentre);
        });
      },{target,dx,dy,precision,from,tiles,running,allowResolvedCombat});
      const [sx,sy] = await frame.evaluate(([dx,dy]) => Scene.projectHeading(dx,dy), [dx,dy]);
      await mouse.move(x + sx * distance, y + sy * distance);
      return await frame.evaluate(()=>window.__bwDriverLeg);
    } finally { await mouse.up(); }
  }
  async function align(axis,coordinate,at) {
    if(Math.abs(at[axis]-coordinate)<=precision)return true;
    const target=at.slice();target[axis]=coordinate;
    return leg(target,axis===0?Math.sign(coordinate-at[0]):0,axis===1?Math.sign(coordinate-at[1]):0,false,1,at);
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
    if(!await leg(target,dx?Math.sign(target[0]-current[0]):0,dy?Math.sign(target[1]-current[1]):0,run,end-i+1,current))return;
    i = end + 1;
  }
}
module.exports = { drivePath };
