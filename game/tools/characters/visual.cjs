'use strict';
const fs=require('fs'),{chromium}=require('playwright'),path=require('path');
const output=path.resolve('work/characters');fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch();
 try{
 for(const [width,height] of [[390,720],[1280,850]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<500});
  const issues=[];
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,120))});
  page.on('pageerror',e=>{issues.push(e.stack?.slice(0,340));console.log(e.message.slice(0,134))});
  page.on('response',r=>{if(r.status()>=400)issues.push([r.status(),r.url().slice(-95)])});
  await page.goto('http://localhost:8934/__dev/game?visual_test=1');
  await page.waitForFunction(()=>window.Dev||document.documentElement.dataset.devError,null,{timeout:40000}).catch(e=>console.log(e.message));
  await page.waitForTimeout(1450);
  console.log(width,await page.evaluate(()=>[document.documentElement.dataset.devError,typeof CharacterField,typeof Scene,typeof CharacterField==='object'?CharacterBank.status():null,document.body.innerText.slice(0,140)]),issues.slice(0,3));
  await page.screenshot({path:output+'/scene-'+width+'.png'});
  if(width===390){
   const res=await page.evaluate(async()=>{
    Scene.pause();const a=__bw.HOST.app();const poses=[],errors=[],c=document.createElement('canvas');
    c.width=1120;c.height=1210;const g=c.getContext('2d');g.fillStyle='#dfd0b5';g.fillRect(0,0,1120,1210);g.font='13px system-ui';
    const suits=['tunic','leather','chain','robe','plate','knight','tunic','robe'];
    for(let i=0;i<10;i++)for(let d=0;d<8;d++){
      const o={...a,combo:d%2?6:1,armorGear:'armor-'+suits[d],gear:{weapon:i===3||i===4?'w0':null,shield:null},wpn:i===3||i===4?0:-1,hat:-1,hairstyle:d%2?'ponytail':'short',skinTone:['standard','dark','light'][d%3]};
      const l=CharacterIdentity.resolve(o);
      const make=()=>i===8?CharacterField.cast(o,d,{phase:'waiting',time:435}):i===9?CharacterField.mount(l,'highwatch-black',d,true,true,2,.2):CharacterField.frame(o,{row:[-1,0,5,0,10,10,20,23][i],source:d,frame:3,progress:i===0?0:.28});
      try{
       let z;
       for(let j=0;j<18&&!z;j++){z=make();if(!z)await CharacterBank.wait()}
       if(!z)throw Error('blank');
       const x=d*140+70,y=i*110+90+(i===9?81:0);
       g.fillStyle='#5a4c39';g.fillText([i,d,l.suit].join(' '),x-46,y+16);
       g.drawImage(z,x-z.originX,y-z.originY);poses.push([i,d,z.width,z.height]);
      } catch(e){errors.push([i,d,e.stack.slice(0,210)])}
    }
    return {url:c.toDataURL(),poses,errors,bank:CharacterBank.status()};
   });
   fs.writeFileSync(output+'/board.png',Buffer.from(res.url.split(',')[1],'base64'));delete res.url;
   fs.writeFileSync(output+'/board.json',JSON.stringify(res));if(res.errors.length||res.poses.length!==80||res.bank.failed.length)process.exitCode=1;console.log('Samples',res.poses.length,'missing',res.errors.length,res.errors.slice(0,4),res.bank);
  }
  if(issues.length)process.exitCode=1;console.log('issues',issues.slice(0,6));await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
