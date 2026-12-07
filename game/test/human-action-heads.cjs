/* Keep the fitted head attached on the half-profile paintings used by both renderers. */
require('./browser-path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
  const output=path.resolve(process.argv[2]||'../work/human-combat-proof/west-heads');
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:720},hasTouch:true});
    await page.goto((process.env.BW_PROOF_URL||'http://localhost:8781')+'/__dev/game?visual_test=1');
    await page.waitForFunction(()=>window.Dev,undefined,{timeout:45000});
    const rows=await page.evaluate(async()=>{
      const scene=Scene.debug(),results=[];
      function components(sprite,frame){
        const {width,height}=sprite,ctx=sprite.getContext('2d');
        const pixels=ctx.getImageData(0,0,width,height).data;
        const visited=new Set(),samples=[];
        const headX=frame.head[1]-128+sprite.originX,headY=frame.head[0]-128+sprite.originY,span=frame.head[2];
        for(let start=0;start<width*height;start++){
          if(visited.has(start)||pixels[start*4+3]<30)continue;
          const queue=[start];visited.add(start);
          let above=0,near=0;
          for(let i=0;i<queue.length;i++){
            const n=queue[i],x=n%width,y=Math.floor(n/width);
            if(Math.abs(x-headX)<span*1.02&&y>=headY-span*.82&&y<headY+span*1.5){
              near++;
              if(y<headY+span*.78)above++;
            }
            for(const next of [x>0?n-1:-1,x<width-1?n+1:-1,n-width,n+width]){
              if(next>=0&&next<width*height&&pixels[next*4+3]>=30&&!visited.has(next)){
                visited.add(next);queue.push(next);
              }
            }
          }
          if(near)samples.push({size:queue.length,near,above});
        }
        samples.sort((a,b)=>b.size-a.size);
        return {headAlpha:samples[0]?.above||0,detached:samples.slice(1).filter(part=>part.size<=28)
          .reduce((sum,part)=>sum+part.near,0)};
      }
      for(const item of [26,27])for(const combo of [1,2,3,4])for(const actor of ['player','npc']){
        const look={key:['west-head',item,combo,actor].join('/'),combo,build:0,skinTone:'standard',
          hairstyle:'short',wpn:item,wkind:'bow',style:'thrust',gear:{weapon:'w'+item},hat:-1,shield:-1};
        for(const phase of [0,3,5,6,9,11]){
          const sourceSlot=actor==='npc'||item===26?phase:6+Math.min(5,phase);
          const frame=PaintedTwoBody.illustratedAction(ArtData.illustratedHumanActions,
            look,item===26?'bow':'crossbow',2,sourceSlot);
          const end=performance.now()+6000;
          let sprite;
          for(;;){
            const hero=actor==='player'?scene.humanSprite(look):null;
            sprite=hero?item===26?hero.bowFrame(2,phase):hero.attack8[2][phase]
              :scene.npcFrame(look,{row:13,source:2,frame:phase});
            if(sprite?.illustratedAction&&!sprite.pendingParts&&sprite.gaitFrame===phase)break;
            if(performance.now()>end)throw Error('No fitted view '+look.key+'/'+phase);
            await new Promise(resolve=>requestAnimationFrame(resolve));
          }
          results.push({actor,item,combo,phase,...components(sprite,frame),
            image:combo===1?sprite.toDataURL():null});
        }
      }
      return results;
    });
    for(const row of rows){
      if(row.image)fs.writeFileSync(path.join(output,[row.actor,row.item,row.phase].join('-')+'.png'),
        Buffer.from(row.image.split(',')[1],'base64'));
      delete row.image;
    }
    fs.writeFileSync(path.join(output,'west-heads.json'),JSON.stringify(rows,null,2));
    assert.equal(rows.length,96);
    for(const row of rows){
      assert(row.headAlpha>=12,'Fitted head failed to connect to the painted body '+JSON.stringify(row));
      assert(row.detached<8,'Detached pixels remain near the fitted head '+JSON.stringify(row));
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
