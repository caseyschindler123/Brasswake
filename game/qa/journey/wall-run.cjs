'use strict';
const assert=require('node:assert/strict');
const {enter,checkpoint}=require('./player.cjs');

// Choose a straight exterior with a clear apron. Only position the fixture.
// The approach, diagonal run, reversal and release use one continuous drag.
function prepare(){
  const {world,movementTile,movementClear}=Scene.debug();
  for(const b of world.blds){
    const shape=b.measuredCollision||b.regionalOutline||b.foundation;
    if(!shape || !b.enter || !b.name || b.r!==1)continue;
    for(const edge of shape.edges){
      const {a,b:end,door}=edge;
      if(door||a[1]!==end[1]||Math.abs(a[0]-end[0])<4.5)continue;
      const left=b.x+Math.min(a[0],end[0])-.5, right=b.x+Math.max(a[0],end[0])-.5;
      const y=b.y+a[1]-(shape.centerFeet ? .5:15/16);
      for(const sign of [1,-1]){
        const x=Math.ceil(left+.65),start=Math.round(y+sign*1.2),touch=y+sign*(Movement.radius+.025);
        if(x+2.5>right-.6||LandmarkFootprints.footInside(shape,x-b.x,start-b.y))continue;
        const clear=(px,py)=>Movement.clear(px,py,movementTile)&&movementClear(px,py,px,py);
        if(!clear(x,start)||!movementClear(x,start,x,touch)||!movementClear(x,touch,x+2.5,touch)||
           !Array.from({length:11},(_,i)=>clear(x+i*.25,touch)).every(Boolean))continue;
        Scene.hop(x,start);
        return {wall:b.name,x,y,sign,limit:right-.3};
      }
    }
  }
  throw Error('Missing exterior with an open approach');
}
async function run(ctx){
  const {page,log}=ctx;
  await enter(ctx,'Robin',{});
  const wall=await page.evaluate(prepare);
  log(JSON.stringify(wall));
  const pos=()=>page.evaluate(()=>Scene.dungeonFoot());
  const joystick=page.locator('#movement-joystick');
  await page.waitForFunction(()=>document.querySelector('#movement-joystick')?.getAttribute('aria-disabled')==='false'&&Scene.debug().viewSettled);
  const box=await joystick.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  async function steer(dx,dy){
    const [sx,sy]=await page.evaluate(([dx,dy])=>Scene.projectHeading(dx,dy),[dx,dy]);
    await page.mouse.move(x+.45*box.width*sx,y+.45*box.height*sy);
  }
  const gap=point=>wall.sign*(point[1]-wall.y);
  await page.mouse.move(x,y);
  await page.mouse.down();
  try{
    await steer(0,-wall.sign);
    // Let the head-on input reach the solid edge and stay blocked across
    // frames. Turning early would miss the stuck-at-rest regression.
    const contact=await page.evaluate(async w=>{
      let previous,still=0;
      const start=performance.now();
      while(performance.now()-start<5000){
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const point=Scene.dungeonFoot(),gap=w.sign*(point[1]-w.y);
        still=gap<=Movement.radius+.06 && Math.abs(previous-gap)<1e-6 ? still+1 : 0;
        if(still>=4)return point;
        previous=gap;
      }
      throw Error('Did not settle against the exterior, last gap '+previous);
    },wall);
    await steer(1,-wall.sign);
    await page.waitForFunction(x=>Scene.dungeonFoot()[0]-x>1.35,contact[0],{timeout:4000});
    const along=await pos();
    await steer(-1,-wall.sign);
    await page.waitForFunction(x=>x-Scene.dungeonFoot()[0]>.8,along[0],{timeout:4000});
    const reverse=await pos();
    await steer(0,wall.sign);
    await page.waitForFunction(w=>w.sign*(Scene.dungeonFoot()[1]-w.y)>.7,wall,{timeout:4000});
    const away=await pos();
    log(JSON.stringify({contact,along,reverse,away}));
    for(const point of [contact,along,reverse]){
      assert.ok(gap(point)>=.1599 && gap(point)<=.22001,JSON.stringify({point,wall}));
      assert.ok(point[0]<wall.limit);
    }
    assert.ok(gap(away)>.7);
  }finally{await page.mouse.up();log('Released at '+JSON.stringify(await pos()));}
  await checkpoint(ctx,'wall-run');
}
module.exports={name:'wall-run',localOnly:true,run};
