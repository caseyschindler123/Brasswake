/* Exercise world NPC attack dispatch for the native primary-book profiles. */
require('./browser-path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
  const width=Number(process.env.BW_PROOF_WIDTH||390),height=width===390?720:800;
  const output=path.resolve(process.argv[2]||'../work/human-combat-proof/native-book/'+width);
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390});
    await page.goto((process.env.BW_PROOF_URL||'http://localhost:8781')+'/__dev/game?visual_test=1');
    await page.waitForFunction(()=>window.Dev,undefined,{timeout:45000});
    const results=await page.evaluate(async()=>{
      const scene=Scene.debug(),clock=performance.now;
      const [x,y]=Scene.safePosition([scene.P.x,scene.P.y],1);
      Dev.teleport({region:1,x,y});
      const directions=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
      const stage=document.querySelector('#stage canvas.game'),context=stage.getContext('2d');
      const report=[];
      const nativeBookLooks=new Set(scene.world.ents.map(entity=>{
        const look=entity.npcLook||NpcAppearance.describe(entity);
        return look?.wkind==='book'?[entity.kind,entity.name,look.combo].join('/'):null;
      }).filter(Boolean));
      for(const [name,combo] of [['Scrivener Hale Quarto',2],['The Archivist Under',7]]){
        const {P}=scene;
        const entity=Scene.hallAdd({kind:'foe',name,x:P.x+1,y:P.y,solid:0,wander:0});
        const look=entity.npcLook;
        if(!look||look.combo!==combo||look.wpn!==24||look.wkind!=='book'||PaintedTwoBody.outfit(look)!=='robe')
          throw Error('Native book profile differs for '+name);
        for(let heading=0;heading<8;heading++){
          const [dx,dy]=directions[(heading+7)%8];
          const target={fx:entity.fx+dx,fy:entity.fy+dy};
          const cancel=Scene.playHumanAction(entity,target,'attack',2400);
          try {
            const {until,duration}=entity.attack;
            const frame=6,time=until-duration+(frame+.5)*duration/12;
            const pose=scene.npcPose(entity,true,time);
            let sprite,readyBy=performance.now()+5000;
            while(performance.now()<readyBy){
              sprite=scene.npcFrame(look,pose);
              if(sprite?.illustratedAction&&!sprite.pendingParts)break;
              await new Promise(resolve=>requestAnimationFrame(resolve));
            }
            const draw=context.drawImage;
            let worldDraw=false;
            try {
              performance.now=()=>time;
              context.drawImage=function(image,...args){
                if(image===sprite)worldDraw=true;
                return draw.call(this,image,...args);
              };
              scene.draw();
            } finally {performance.now=clock;context.drawImage=draw;}
            report.push({name,combo,heading,source:pose.source,row:pose.row,frame:sprite?.gaitFrame,
              action:sprite?.gait,illustrated:sprite?.illustratedAction,worldDraw,
              cel:heading===6?sprite?.toDataURL():null,hall:heading===6?stage.toDataURL():null});
          } finally {cancel();}
        }
        entity.hidden=true;
      }
      return {nativeBookLooks:[...nativeBookLooks].sort(),report};
    });
    for(const entry of results.report){
      for(const field of ['cel','hall']){
        if(entry[field])fs.writeFileSync(path.join(output,entry.name.replaceAll(' ','-')+'-'+field+'.png'),
          Buffer.from(entry[field].split(',')[1],'base64'));
        delete entry[field];
      }
    }
    fs.writeFileSync(path.join(output,'native-book.json'),JSON.stringify(results,null,2));
    for(const row of results.report){
      assert.equal(row.source,row.heading,JSON.stringify(row));
      assert.equal(row.row,16,JSON.stringify(row));
      assert.equal(row.action,'book',JSON.stringify(row));
      assert.equal(row.frame,6,JSON.stringify(row));
      assert(row.illustrated&&row.worldDraw,JSON.stringify(row));
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
