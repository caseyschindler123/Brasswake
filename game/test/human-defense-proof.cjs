/* Exercise the real live damage path with parry, bare guard, hit and defeat. */
require('./browser-path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
  const output=path.resolve(process.argv[2]||'../work/human-combat-proof/defense');
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:720},hasTouch:true});
    await page.goto((process.env.BW_PROOF_URL||'http://localhost:8781')+'/__dev/game?visual_test=1');
    await page.waitForFunction(()=>window.Dev,undefined,{timeout:45000});
    const setup=await page.evaluate(async()=>{
      const {S,Combat,HOST}=__bw;
      Object.assign(S.app,{body:0,build:0,wear:0,skinTone:'dark'});
      S.eq.armor=S.eq.weapon=S.eq.shield=S.eq.hands=null;
      Dev.skills({magery:100,parrying:100});
      const wild=Scene.ents().find(e=>e.kind==='mon'&&e.r===1&&!Geography.inTown(e.x,e.y));
      const start=Scene.safePosition([wild.x,wild.y+2],1);
      Dev.teleport({region:1,x:start[0],y:start[1]});
      for(const e of Scene.ents())if(e.kind==='mon')e.wander=e.agg=0;
      const [enemyId]=Dev.spawn({monster:'b101'});
      const enemy=Scene.find(e=>e.id===enemyId)||Scene.find(e=>e.kind==='mon'&&e.x===wild.x&&e.y===wild.y);
      if(!enemy)throw Error('No live enemy for the defense trial');
      const shield=Dev.grant({slot:'shield',equip:false});
      Techniques.teach(S,Techniques.get('magery.ward').source.dojo);
      const equipped=Combat.equip('magery.ward',0);
      const begun=Combat.begin('magery.ward');
      window.defenseProof={enemy,shield:shield.id,physical:null};
      const scene=Scene.debug();
      const directions=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
      window.defenseProof.physical=directions.findIndex(([dx,dy])=>{
        const [sx,sy]=Scene.projectHeading(dx,dy);
        return (Math.round(Math.atan2(-sx,sy)/(Math.PI/4))+8)%8===6;
      });
      async function warm(row, frame, shielded) {
        const look=HOST.app(),probe={...look,key:'defense-warm:'+row+':'+shielded};
        const end=performance.now()+5000;
        for(;;){
          const sprite=scene.npcFrame(probe,{row,frame,source:6});
          if(sprite?.illustratedAction&&!sprite.pendingParts)break;
          if(performance.now()>end)throw Error('Missing illustrated defense '+row);
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
      }
      await warm(22,0,false);await warm(20,0,false);await warm(19,0,false);
      return {equipped,begun,sql:__bw.F?.task?.sql,physical:window.defenseProof.physical};
    });
    assert(setup.equipped.ok && setup.begun && setup.sql && setup.physical>=0,JSON.stringify(setup));
    await page.locator('#fight #sql').fill(setup.sql);
    await page.locator('#kb [data-fn=run]').click();
    await page.waitForFunction(()=>__bw.F?.st==='after');
    const outcomes=await page.evaluate(async()=>{
      const {S,Combat,HOST}=__bw;
      const {enemy,shield,physical}=window.defenseProof;
      const scene=Scene.debug(),P=scene.P,random=Math.random,clock=performance.now;
      const originalHit=Scene.FX.hit;
      let requestedLabel;
      Scene.FX.hit=function(target,text,...args){
        if(target==='me')requestedLabel=String(text);
        return originalHit.call(this,target,text,...args);
      };
      const release={attack:{magic:false,power:1},round:0};
      const snapshot=(name,before)=>{
        scene.draw();
        const frame=scene.heroPaintImage(), float=Scene.debug().effects.floats.at(-1);
        return {name,before,after:S.hp,label:requestedLabel,screenLabel:float?.txt,mode:frame?.gait,
          painted:frame?.illustratedAction,frame:frame?.gaitFrame,png:frame?.toDataURL()};
      };
      P.d8=physical;
      const active=Combat.enemy(enemy);
      const results=[];
      try {
        Math.random=()=>.01;
        let hp=S.hp;
        Combat.hit(enemy,active,release);results.push(snapshot('bare-guard',hp));
        Combat.tick(5.05,false);
        hp=S.hp;
        Combat.hit(enemy,active,release);results.push(snapshot('incoming-hit',hp));
        S.eq.shield=shield;
        const look={...HOST.app(),key:'shielded-defense-warm'};
        const until=performance.now()+5000;
        while(!scene.npcFrame(look,{row:22,frame:0,source:6})?.illustratedAction){
          if(performance.now()>until)throw Error('Missing shielded block art');
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        hp=S.hp;
        Combat.hit(enemy,active,release);results.push(snapshot('live-parry',hp));
        Scene.FX.hit('me','block','#9be0da',true);results.push(snapshot('legacy-block-label',hp));
        S.eq.shield=null; S.hp=1;
        Combat.hit(enemy,active,release);
        performance.now=()=>P.falling.started+240;
        results.push(snapshot('fall',1));
        performance.now=()=>P.falling.started+490;
        results.push(snapshot('fallen',1));
        return results;
      } finally {Math.random=random;performance.now=clock;Scene.FX.hit=originalHit;}
    });
    for (const outcome of outcomes) {
      if (outcome.png)fs.writeFileSync(path.join(output,outcome.name+'.png'),Buffer.from(outcome.png.split(',')[1],'base64'));
      delete outcome.png;
    }
    fs.writeFileSync(path.join(output,'defense.json'),JSON.stringify(outcomes,null,2));
    const [guard,hit,parry,legacy,fall,fallen]=outcomes;
    assert.equal(guard.mode,'block');assert(guard.after<guard.before);assert.match(guard.label,/^−/);
    assert.equal(hit.mode,'hit');assert(hit.after<hit.before);assert.match(hit.label,/^−/);
    assert.equal(parry.mode,'block');assert.equal(parry.label,'blocked');assert.equal(parry.after,parry.before);
    assert.equal(legacy.mode,'block');assert.equal(legacy.label,'block');assert.equal(legacy.after,legacy.before);
    assert.equal(fall.mode,'fall');assert.equal(fall.after,0);
    assert.equal(fallen.mode,'fall');assert.equal(fallen.frame,11);
    assert(outcomes.every(outcome=>outcome.painted),JSON.stringify(outcomes));
    assert(outcomes.every(outcome=>outcome.screenLabel===outcome.label),JSON.stringify(outcomes));
    await page.screenshot({path:path.join(output,'fall-viewport.png')});
    await page.locator('[data-a=fdone]').click();
    await page.waitForFunction(()=>__bw.S.hp>0&&!Scene.debug().P.falling);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
