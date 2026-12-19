'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
 const page=await b.newPage({viewport:{width:390,height:720},isMobile:true,hasTouch:true});
 await page.goto('http://localhost:8934/__dev/game?visual_test=1');
 await page.waitForFunction(()=>window.Dev,null,{timeout:45000});
 const data=await page.evaluate(async()=>{
  Scene.pause();
  const base=__bw.HOST.app(),a={...base,combo:5,armorGear:'armor-plate',wpn:-1,shield:-1,hat:-1,gear:{cloak:'cloak-wool',weapon:null,shield:null}};
  const board=document.createElement('canvas');board.width=768;board.height=396;
  const g=board.getContext('2d');g.fillStyle='#ead7b4';g.fillRect(0,0,768,396);
  const times=[];
  for(const [i,d] of [3,4,5,2].entries())for(const row of [0,5]){
    const pose={row,source:d,frame:0};
    let c;for(let t=0;t<20&&!c;t++){c=CharacterField.frame(a,pose);if(!c)await CharacterBank.wait()}
    g.drawImage(c,96+i*192-c.originX*2.35,(row?380:182)-c.originY*2.35,c.width*2.35,c.height*2.35);
  }
  const armed={...a,gear:{...a.gear,weapon:'w0'},wpn:0};
  await CharacterField.warm(armed);
  const read=async k=>{
    const pose={source:6,row:5,frame:k,progress:k/24};
    for(let n=0;n<20;n++){const c=CharacterField.frame(armed,pose);if(c?.weaponPose)return c;await CharacterBank.wait()}
    throw Error('Unresolved equipped frame');
  };
  const start=performance.now();
  for(let k=0;k<24;k++)await read(k);
  const cold=performance.now()-start;
  for(let i=0;i<20;i++){
    const t=performance.now();for(let k=0;k<24;k++)await read(k);
    times.push(performance.now()-t);
  }
  return {cold,medianCached24:times.sort((a,b)=>a-b)[10],frames:CharacterField.stats(),bank:CharacterBank.status(),png:board.toDataURL()};
 });
 fs.writeFileSync('work/characters/mantle.png',Buffer.from(data.png.split(',')[1],'base64'));delete data.png;
 fs.writeFileSync('work/characters/runtime.json',JSON.stringify(data,null,2));console.log(data);
 assert(data.frames.bytes<=data.frames.budgetBytes&&data.frames.assetBytes<=data.frames.assetLimit);
 assert.equal(data.bank.failed.length,0);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
