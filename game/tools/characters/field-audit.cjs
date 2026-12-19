'use strict';
// Run with a development server on localhost:8934. Render the actual bank without standing substitutes.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const output=path.resolve('work/characters');fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch();
 try{
 const page=await browser.newPage({viewport:{width:1280,height:850}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:8934/__dev/game?visual_test=1');
 await page.waitForFunction(()=>window.Dev);
 const report=await page.evaluate(async()=>{
  Scene.pause();
  const directions=['S','SW','W','NW','N','NE','E','SE'];
  const base=__bw.HOST.app(),counts={},failures=[],sample=document.createElement('canvas');
  sample.width=1200;sample.height=1152;const g=sample.getContext('2d');
  g.fillStyle='#d7c4a1';g.fillRect(0,0,1200,1152);
  const suits=['tunic','robe','leather','chain','plate','knight'];
  function person(sex,suit){
   const a={...base,combo:sex==='w'?6:1,wpn:-1,gear:{weapon:null,shield:null},armorGear:'armor-'+suit,hat:-1,hairstyle:sex==='w'?'gathered':'short'};
   const p=CharacterIdentity.resolve(a);
   return {...p,suit,key:[p.key,suit].join('|')};
  }
  async function check(task,id,draw,col,row){
   try{
    let c;
    for(let j=0;j<12;j++){
      c=draw();if(c)break;
      if(!CharacterBank.status().pending)break;
      await CharacterBank.wait();
    }
    if(!c||c.width<6||c.height<8||!Number.isFinite(c.originY+c.originX))throw Error('empty frame');
    if(col!=null){
      const z=Math.min(144/c.width,122/c.height);
      g.drawImage(c,150*col+75-z*c.width/2,144*row+123-z*c.height,z*c.width,z*c.height);
      g.fillStyle='#362918';g.font='12px system-ui';g.fillText(id,150*col+8,144*row+138,135);
    }
    counts[task]=(counts[task]||0)+1;
   }catch(e){failures.push([task,id,e.message]);}
  }
  for(const r of CharacterBank.data('activity')){
    const p=person(r.body==='Woman'?'w':'m',r.key);
    for(const [d,dir] of directions.entries())for(let i=0;i<r.seq.length;i++){
     const col=r.n===8505&&d===6&&i<4?i:r.n===8505&&d===2&&i<4?4+i:null;
     await check('activity',r.n+' '+dir+' '+i,()=>CharacterField.activity(p,r.activity,dir,i/r.seq.length),col,0);
    }
  }
  for(const [i,r] of CharacterBank.data('mounts').entries()){
    const p=['tack','wild'].includes(r.mode)?null:person(r.mode==='m'?'m':'w',suits[i%6]);
    for(let d=0;d<8;d++)for(let k=0;k<r.frames;k++){
     const col=r.key==='highwatch-black'&&r.mode==='f'&&r.gait==='gallop'&&k===1?d:null;
     await check('mount',[r.key,r.mode,r.gait,d,k].join('/'),()=>CharacterField.mount(p,r.key,d,r.gait!=='idle',r.gait==='gallop',0,(k+.01)/r.frames,r.mode==='tack'),col,1);
    }
  }
  for(const sex of ['m','w'])for(const suit of suits){
   const p=person(sex,suit);
   for(const [i,dir] of directions.entries()){
    for(let k=0;k<12;k++)await check('jab',[sex,suit,dir,k].join('/'),()=>CharacterField.strike(p,dir,k/12,false,false),suit==='tunic'&&k===3?i:null,sex==='w'?3:2);
    for(let k=0;k<8;k++)await check('cast',[sex,suit,dir,k].join('/'),()=>CharacterField.fish(p,dir,k),suit==='robe'&&k===2?i:null,sex==='w'?5:4);
   }
  }
  for(const r of CharacterBank.data('cloth').filter(r=>r.action!=='Portrait')){
    const sex=r.body==='Woman'?'w':'m',p=person(sex,r.key);
    for(const [d,dir] of directions.entries())for(let k=0;k<r.frames;k++){
      await check('cloth',[r.n,dir,k].join('/'),()=>CharacterField.travel(p,r.action,dir,k/r.frames),r.action==='Run'&&r.key==='tunic'&&k===5?d:null,sex==='w'?7:6);
    }
  }
  return {counts,failures,bank:CharacterBank.status(),png:sample.toDataURL()};
 });
 fs.writeFileSync(output+'/field-audit.png',Buffer.from(report.png.split(',')[1],'base64'));delete report.png;
 report.errors=errors;
 fs.writeFileSync(output+'/field-audit.json',JSON.stringify(report,null,2));
 console.log(report.counts,report.failures.length,report.failures.slice(0,6),report.bank.failed.slice(0,6),errors.slice(0,4));
 if(errors.length||report.failures.length||report.bank.failed.length)process.exitCode=1;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
