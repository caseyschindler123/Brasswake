/* Exercise the saved boot repro and worn equipment through both actor renderers. */
require('./browser-path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
  const output=path.resolve(process.argv[2]||'../work/human-combat-proof/equipment');
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:720},hasTouch:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(String(error)));
    await page.goto((process.env.BW_PROOF_URL||'http://localhost:8781')+'/__dev/game?visual_test=1');
    await page.waitForFunction(()=>window.Dev,undefined,{timeout:45000});
    const rows=await page.evaluate(async()=>{
      const {S,HOST}=__bw,scene=Scene.debug(),records=[];
      const items={weapon:['Short Sword',{v:0,w:'swords'}],feet:['Leather Boots',{}],
        head:['Leather Cap',{}],hands:['Leather Gloves',{}],cloak:['Wool Cloak',{}],
        shield:['Wooden Shield',{off:20}]};
      for(const [slot,[name,fields]] of Object.entries(items))
        S.inv.push({id:'equipment-proof-'+slot,slot,name,rarity:'common',tier:1,stats:{},...fields});
      const masks=(sprite,foot)=>{
        const x=Math.round(foot[0]-128+sprite.originX),y=Math.round(foot[1]-128+sprite.originY);
        const context=sprite.getContext('2d');
        return [...context.getImageData(x-4,y-5,9,11).data];
      };
      for(const body of [0,1]){
        Object.assign(S.app,{body,build:0,wear:0,skinTone:'dark'});
        S.eq.armor=null;
        for(const [source,slot] of [[1,6],[6,7],[7,4]]){
          const last={};
          for(const mode of ['swing','fall']){
            const phase=mode==='fall'?11:slot,row=mode==='fall'?19:10,bank=mode==='fall'?'fall8':'attack8';
            for(const outfit of ['bare','boots','full']){
              for(const item of Object.keys(items)){
                S.eq[item]=item==='weapon'||(outfit==='boots'&&item==='feet')||outfit==='full'
                  ? 'equipment-proof-'+item : null;
              }
              const look={...HOST.app(),key:['worn',body,outfit,mode,source].join('/')};
              const slotSources=PaintedCharacterView.slotSources(look).map(slot=>slot.slot);
              if(outfit!=='bare'&&!slotSources.includes('feet'))throw Error('No native equipped boots');
              if(outfit==='full'&&(!slotSources.includes('hands')||!slotSources.includes('cloak')||
                !look.gear.head||!look.gear.shield))throw Error('Full loadout is missing equipment');
              const fit=PaintedTwoBody.illustratedAction(ArtData.illustratedHumanActions,look,mode,source,phase);
              const feet=['leftFoot','rightFoot'].map(side=>fit?.sockets[side]?.p);
              if(feet.some(foot=>!foot))throw Error('Packed foot attachment missing '+look.key);
              const wait=performance.now()+6000;
              let player,npc;
              for(;;){
                player=scene.humanSprite(look)?.[bank][source][phase];
                npc=scene.npcFrame(look,{row,source,frame:phase});
                if([player,npc].every(image=>image?.illustratedAction&&!image.pendingParts&&image.gaitFrame===phase))break;
                if(performance.now()>wait)throw Error('Equipped illustrated frame unavailable '+look.key);
                await new Promise(resolve=>requestAnimationFrame(resolve));
              }
              const compare=(a,b)=>a.reduce((sum,value,index)=>sum+(value!==b[index]),0);
              const difference=[];
              for(const [actor,sprite] of [['player',player],['npc',npc]]){
                const samples=feet.map(foot=>masks(sprite,foot)),key=actor+'/'+mode;
                if(outfit==='bare')last[key]=samples;
                else difference.push([actor,...samples.map((sample,index)=>compare(last[key][index],sample))]);
              }
              const keep=body===0&&source===1;
              records.push({body,source,phase,mode,outfit,feet,difference,slotSources,
                player:keep?player.toDataURL():null,npc:keep?npc.toDataURL():null});
            }
          }
        }
      }
      return records;
    });
    for(const row of rows)for(const actor of ['player','npc']){
      if(row[actor])fs.writeFileSync(path.join(output,[actor,row.mode,row.outfit].join('-')+'.png'),
        Buffer.from(row[actor].split(',')[1],'base64'));
      delete row[actor];
    }
    fs.writeFileSync(path.join(output,'equipment.json'),JSON.stringify(rows,null,2));
    assert.deepEqual(errors,[]);
    assert.equal(rows.length,36);
    for(const row of rows.filter(row=>row.body===0&&row.source===1&&row.mode==='swing'&&row.outfit!=='bare'))
      for(const [actor,left,right] of row.difference)
        assert(left>=3&&right>=3,actor+' boot paint absent at a fitted foot '+JSON.stringify(row));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
