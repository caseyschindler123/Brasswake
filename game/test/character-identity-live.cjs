'use strict';
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
// Run against a local prepared build with BW_DIST and BW_TEST_PORT set.
const out=path.resolve(process.argv[2] || 'work/identity');
fs.mkdirSync(out,{recursive:true});
const errors=[];
const port=Number(process.env.BW_TEST_PORT);
assert(Number.isInteger(port) && port>=1024 && port<=65535);
assert(process.env.BW_DIST);
const server=spawn(process.execPath,[path.join(__dirname,'server.js')],{windowsHide:true,stdio:['ignore','pipe','inherit']});
(async()=>{
 await new Promise((resolve,reject)=>{
   server.stdout.once('data',resolve);
   server.once('error',reject);
   server.once('exit',code=>reject(Error('Local fixture exited: '+code)));
 });
 const browser=await chromium.launch();
 try{
 const url='http://localhost:'+process.env.BW_TEST_PORT+'/__dev/game?visual_test=1';
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.on('pageerror',err=>errors.push(err.message));
 await page.goto(url);
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,100))});
 await page.waitForFunction(()=>window.Dev||document.documentElement.dataset.devError);
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.devError),undefined);
 await page.waitForFunction(()=>!Scene.debug().map.pending);
 const all=await page.evaluate(()=>{
   const {world}=Scene.debug();
   return world.ents.filter(e=>e.npcLook).map(e=>{
     const l=CharacterIdentity.resolve(e.npcLook,e),fields=['name','kind','id','fieldId','hid','r','venueId','role','zone','sub','side','route','lessonRole','species'];
     return {...Object.fromEntries(fields.map(k=>[k,e[k]])),cast:l.id,roleFit:l.role,gender:l.sex,skin:l.shade,cut:l.cut,hat:l.hat,suit:l.suit,resident:e.adventurer&&[e.adventurer.id,e.adventurer.name,e.adventurer.life]};
   })
 });
 fs.writeFileSync(out+'/world.json',JSON.stringify(all,null,1));
 const byKind=list=>Object.entries(Object.groupBy(list,e=>e.kind)).map(([k,g])=>k+'='+g.length).join(' ');
 console.log(all.length,byKind(all),'mapped',all.filter(r=>r.cast).length,byKind(all.filter(r=>!r.cast)));
 const roster=require('../src/character_roster');
 assert.equal(Object.keys(roster).length,795);
 for(const row of all){
   if(row.cast){
     const ref=roster[row.cast];
     assert(ref&&!ref[16],row.name);
     assert.deepEqual([row.gender,row.skin,row.cut],ref.slice(1,4),row.cast);
   }else assert(row.roleFit,row.name);
 }
 assert.equal(all.find(e=>e.name==='Tamsin').cast,'person/tamsin');
 assert.equal(all.find(e=>e.name==='Reid Wagner').cast,'person/reid-wagner');
 assert.equal(all.find(e=>e.name==='Watch runner').cast,'extra/7/npc/civic-7/watch-runner');
 console.log('shared',byKind(all.filter(r=>r.roleFit)),'unmapped',byKind(all.filter(r=>!r.cast&&!r.roleFit)));
 const test=await page.evaluate(async()=>{
   const c=document.createElement('canvas'); c.width=1280;c.height=1320;
   const g=c.getContext('2d');g.fillStyle='#a3a790';g.fillRect(0,0,c.width,c.height);
   const errors=[];
   const entries=['Tamsin','Reid Wagner','Watch runner','Dockworker','Floor Manager'];
   for (const [group,name] of entries.entries()) {
    const e=Scene.debug().world.ents.find(e=>e.name===name);
    for(let n=0;n<3;n++)for(let d=0;d<8;d++) {
     const sample=()=>CharacterField.frame(e.npcLook,{row:[-1,0,5][n],source:d,progress:.27,frame:3},e);
     let f=sample();
     for(let i=0;i<6&&!f;i++){await CharacterBank.wait();f=sample()}
     if(!f) {errors.push([name,n,d]);continue}
     const x=d*160+80,y=group*264+n*85+84;
     g.drawImage(f,x-f.originX,y-f.originY);
     if(!n&&!d){g.fillStyle='#112238';g.fillText(name,x-76,y-72)}
    }
   }
   return {url:c.toDataURL(),errors};
 });
 fs.writeFileSync(out+'/npc-board.png',Buffer.from(test.url.split(',')[1],'base64'));
 assert.deepEqual(test.errors,[]);
 for (const [width,height] of [[390,720],[1280,800]]) {
   await page.setViewportSize({width,height});
   for (const name of ['Tamsin','Reid Wagner','Dockworker']) {
     await page.evaluate(name=>{
       const {world}=Scene.debug(),e=world.ents.find(e=>e.name===name);
       const [x,y]=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>!world.solid[y*world.w+x]&&!world.occ.has(y*world.w+x)&&world.t[y*world.w+x]!==4);
       Scene.hop(x,y);
     },name);
     await page.waitForFunction(()=>Scene.debug().viewSettled);
     await page.waitForFunction(name=>{
       const e=Scene.debug().world.ents.find(x=>x.name===name);
       const {cam,zoom}=Scene.debug();
       return e.rendered && !e.hidden && Math.abs((e.rendered.headX-cam.x)*zoom-innerWidth/2)<innerWidth/3
         && e.rendered.headY>cam.y && (e.rendered.headY-cam.y)*zoom<innerHeight;
     },name);
     await page.evaluate(()=>CharacterBank.wait().then(()=>null));
     await page.screenshot({path:out+'/'+name.replace(' ','-')+'-'+width+'.png'});
     console.log(name,width,'visible');
   }
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();server.kill()}
})().catch(e=>{server.kill();console.error(e);process.exitCode=1});
