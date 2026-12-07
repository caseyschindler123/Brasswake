/* Local review of the assembled bow through the regular combat query flow. */
require('./browser-path');
const {chromium}=require('playwright');
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch();
  const directory=path.resolve(process.argv[2]||'../work/human-combat-proof/captures/390');
  const width=Number(process.env.BW_PROOF_WIDTH)||390;
  const height=width===390?720:800;
  fs.mkdirSync(directory,{recursive:true});
  try {
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390});
    await page.goto((process.env.BW_PROOF_URL||'http://localhost:8781')+'/__dev/game?visual_test=1');
    await page.waitForFunction(()=>window.Dev,undefined,{timeout:45000});
    const start=await page.evaluate(()=>{
      const {S,Combat}=__bw;
      Object.assign(S.app,{body:0,build:0,wear:0,skinTone:'dark'});
      const bow={id:'draw-proof',name:'Reedbank Short Bow',slot:'weapon',v:25,w:'archery',rarity:'common',tier:1,stats:{}};
      S.inv.push(bow);S.eq.weapon=bow.id;S.eq.armor=null;
      const wild=Scene.ents().find(e=>e.kind==='mon'&&e.r===1&&!Geography.inTown(e.x,e.y));
      const stand=Scene.safePosition([wild.x,wild.y+2],1);
      Dev.teleport({region:1,x:stand[0],y:stand[1]});
      const scene=Scene.debug(),P=scene.P,world=scene.world;
      for(const e of Scene.ents())if(e.kind==='mon')e.wander=e.agg=0;
      const match=[[1,-1],[1,0],[1,1],[0,-1]].map(([ix,iy])=>{
        const [vx,vy]=Scene.projectHeading(ix,iy);
        return {x:P.x+ix,y:P.y+iy,d:(Math.round(Math.atan2(-vx,vy)/(Math.PI/4))+8)%8};
      }).find(({x,y,d})=>d===6&&!world.solid[y*world.w+x]);
      if(!match)throw Error('No east test lane');
      const [id]=Dev.spawn({monster:'b101'});
      const enemy=Scene.find(e=>e.id===id);
      Scene.hallMove(enemy,match.x,match.y);
      Combat.selectTarget(enemy);
      return {ready:Combat.descriptor('basic.archery').ready,
        opened:Combat.begin('basic.archery'),x:match.x,y:match.y};
    });
    assert(start.ready && start.opened,JSON.stringify(start));
    await page.waitForFunction(()=>Scene.debug().heroPaintImage()?.illustratedAction,undefined,{timeout:5000});
    const samples=await page.evaluate(()=>{
      const scene=Scene.debug(), clock=performance.now, base=scene.P.bowPreparation.start;
      Scene.pause();
      const result=[];
      try {
        for (const offset of [25,130,295]) {
          performance.now=()=>base+offset;scene.draw();
          const sprite=scene.heroPaintImage();
          result.push({slot:sprite.gaitFrame,illustrated:sprite.illustratedAction,image:sprite.toDataURL()});
        }
      } finally {performance.now=clock;}
      return result;
    });
    assert.deepEqual(samples.map(sample=>sample.slot),[0,2,5]);
    for(const sample of samples){
      assert(sample.illustrated);
      fs.writeFileSync(path.join(directory,'shortbow-preparation-'+sample.slot+'.png'),Buffer.from(sample.image.split(',')[1],'base64'));
    }
    const drawnScene=await page.evaluate(()=>document.querySelector('#stage canvas.game').toDataURL());
    fs.writeFileSync(path.join(directory,'shortbow-drawn-scene.png'),Buffer.from(drawnScene.split(',')[1],'base64'));
    await page.screenshot({path:path.join(directory,'shortbow-drawn-viewport.png')});
    const sql=await page.evaluate(()=>{
      Scene.resume();
      const swing=Scene.FX.swing;
      Scene.FX.swing=function(actor,target,kind,...options) {
        const scene=Scene.debug(),before=scene.effects.shots.length;
        const result=swing.call(this,actor,target,kind,...options);
        if(actor==='me' && kind==='archery'){
          Scene.pause();
          scene.draw();
          const image=scene.heroPaintImage();
          window.testBowRelease={added:scene.effects.shots.length-before,slot:image?.gaitFrame,
            illustrated:image?.illustratedAction};
          window.testBowReleaseImage=image?.toDataURL();
          Scene.FX.swing=swing;
        }
        return result;
      };
      return __bw.F.task.sql;
    });
    await page.locator('#fight #sql').fill(sql);
    await page.locator('#kb [data-fn=run]').click();
    await page.waitForFunction(()=>window.testBowRelease);
    assert.deepEqual(await page.evaluate(()=>window.testBowRelease),{added:1,slot:0,illustrated:true});
    const released=await page.evaluate(()=>window.testBowReleaseImage);
    fs.writeFileSync(path.join(directory,'shortbow-release-sprite.png'),Buffer.from(released.split(',')[1],'base64'));
    await page.screenshot({path:path.join(directory,'shortbow-release-viewport.png')});
    await page.evaluate(()=>Scene.resume());
    await page.waitForFunction(()=>!Scene.debug().heroPaintImage()?.illustratedAction);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
