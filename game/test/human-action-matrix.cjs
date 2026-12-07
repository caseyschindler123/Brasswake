/* Check the complete production registry and both normal body compositors. */
require('./browser-path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
  const output=path.resolve(process.argv[2]||'../work/human-combat-proof/full-matrix.json');
  fs.mkdirSync(path.dirname(output),{recursive:true});
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:720},hasTouch:true});
    await page.goto((process.env.BW_PROOF_URL||'http://localhost:8781')+'/__dev/game?visual_test=1');
    await page.waitForFunction(()=>window.Dev,undefined,{timeout:45000});
    const results=await page.evaluate(async()=>{
      const {S,HOST}=__bw,scene=Scene.debug();
      const fixtures=[
        [0,'swords'],[1,'swords'],[2,'swords'],[3,'swords'],[4,'swords'],[5,'swords'],[6,'swords'],
        [14,'fencing'],[15,'fencing'],[16,'fencing'],[7,'fencing'],[28,'swords'],[29,'fencing'],[30,'swords'],[31,'fencing'],
        [25,'archery'],[26,'archery'],[27,'archery'],[9,'magery'],[8,'magery'],[13,'magery'],
        [11,'magery'],[10,'magery'],[12,'magery']
      ];
      const armors=['','Robe','Leather Jerkin','Chain Shirt','Plate Cuirass','Knight’s Plate'];
      const offhands=[[20,'Wooden Shield'],[21,'Steel Shield'],[22,'Fluted Iron Shield'],[23,'Glass Orb'],[24,'Spellbook']];
      const actions={
        swing: [28,10,'attack8'],thrust:[29,13,'attack8'],swingtwo:[2,10,'attack8'],thrusttwo:[31,13,'attack8'],
        bow:[26,13,'attack8'],crossbow:[27,13,'attack8'],cast:[13,16,'attack8'],book:[24,16,'attack8'],
        unarmed:[-1,10,'attack8'],block:[28,22,'block8'],hit:[28,20,'recoil8'],fall:[28,19,'fall8']
      };
      const packed=ArtData.illustratedHumanActions;
      const checks={registry:0,outfits:0,weapons:0,offhands:0},examples=[],failures=[];
      function item(slot,name,fields={}){
        const id='art-matrix-'+slot+'-'+name;
        if(!S.inv.some(entry=>entry.id===id))S.inv.push({id,slot,name,rarity:'common',tier:1,stats:{},...fields});
        return id;
      }
      function weapon(v){
        const w=fixtures.find(entry=>entry[0]===v)?.[1];
        return v<0||v===24?null:item('weapon','v'+v,{v,w});
      }
      function setLook(body,armor,v,off){
        Object.assign(S.app,{body,build:0,wear:0,skinTone:'dark'});
        S.eq.armor=armor?item('armor',armor):null;
        S.eq.weapon=weapon(v);
        S.eq.shield=off?item('shield',off[1],{off:off[0]}):null;
        return {...HOST.app(),key:['matrix',body,armor,v,off?.[0]].join('/')};
      }
      function select(body,armor,mode,off){
        const [v,row,bank]=actions[mode],native=setLook(body,armor,v,off);
        return {row,bank,look:v===24
          ? {...native,wpn:24,wkind:'book',style:'cast',gear:{...native.gear,weapon:'off-book'}}
          : native};
      }
      async function measure(look,row,source,bank,frames,expected){
        const start=performance.now();
        const gait=expected==='unarmed'?'swing':expected;
        for(;;){
          const hero=scene.humanSprite(look);
          const drawn=frames.every(frame=>{
            const player=hero?.[bank][source][frame];
            const npc=scene.npcFrame(look,{row,source,frame});
            return [player,npc].every(image=>image?.illustratedAction && !image.pendingParts &&
              image.gait===gait && image.gaitFrame===frame);
          });
          if(drawn)return Math.round((performance.now()-start)*10)/10;
          if(performance.now()-start>4000)return null;
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
      }
      for(const body of [0,1])for(const armor of armors){
        const problemsBefore=failures.length;
        for(const [mode,[,row,bank]] of Object.entries(actions)){
          const {look}=select(body,armor,mode);
          for(let source=0;source<8;source++){
            const frames=Array.from({length:12},(_,frame)=>frame);
            const missing=frames.filter(frame=>!PaintedTwoBody.illustratedAction(packed,look,mode,source,frame));
            if(missing.length){
              failures.push({kind:'registry',body,armor,mode,source,missing});
              continue;
            }
            checks.registry++;
            if(source!==6 && source!==3)continue;
            const time=await measure(look,row,source,bank,[0,3,6,9,11],mode);
            if(time==null)failures.push({kind:'outfit',body,armor,mode,source});
            else checks.outfits++;
          }
        }
        examples.push({body,armor,missing:failures.length-problemsBefore});
      }
      for(const body of [0,1])for(const [v] of fixtures){
        const look=setLook(body,'',v);
        const row={cast:16,thrust:13,swing:10}[look.style];
        const expected=PaintedCharacterView.state(look,row);
        for(let source=0;source<8;source++){
          if(!PaintedTwoBody.illustratedAction(packed,look,expected,source,6)){
            failures.push({kind:'weapon-registry',body,v,source,expected});
            continue;
          }
          const time=await measure(look,row,source,'attack8',[6],expected);
          if(time==null)failures.push({kind:'weapon',body,v,source,expected});
          else checks.weapons++;
        }
      }
      for(const body of [0,1])for(const off of offhands)for(const mode of ['swing','block','cast']){
        const {row,bank,look}=select(body,'',mode,off);
        for(let source=0;source<8;source++){
          if(!PaintedTwoBody.illustratedAction(packed,look,mode,source,6)){
            failures.push({kind:'offhand-registry',body,off,mode,source});
            continue;
          }
          const time=await measure(look,row,source,bank,[6],mode);
          if(time==null)failures.push({kind:'offhand',body,off,mode,source});
          else checks.offhands++;
        }
      }
      return {checks,examples,failures,cache:scene.npcCache()};
    });
    fs.writeFileSync(output,JSON.stringify(results,null,2));
    console.log(JSON.stringify(results.checks));
    assert.equal(results.failures.length,0,JSON.stringify(results.failures.slice(0,8)));
    assert.deepEqual(results.checks,{registry:1152,outfits:288,weapons:384,offhands:240});
    assert(results.cache.assetBytes<=results.cache.assetLimit);
    assert(results.cache.bytes<=results.cache.budgetBytes);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
