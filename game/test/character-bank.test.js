'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {check,methods,bank,program}=require('./characters/check.cjs');
test('registered character sources, design controls, placement and exact image bytes',check);
test('missing approved movement, wrong bearing, wrong outfit and stale file are refused',()=>{
  for(const corrupt of [
    p=>p.data.contact.runS.pop(),
    p=>p.data['bearing.json'].rows[1].angles.reverse(),
    p=>p.data.cloth.pop(),
    p=>p.routes[Object.keys(p.routes)[0]]='legacy.webp'
  ]){
    const copy=structuredClone(program);
    corrupt(copy);
    assert.throws(()=>methods(bank,copy),assert.AssertionError);
  }
});
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const grab=name=>fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8');
test('W32 rod follows the W33 palm clock with mirrored recoil and an independent axial angle',()=>{
 const CharacterBank={data:key=>program.data[key]};
 const view=vm.runInNewContext(grab('character_field')+';CharacterField',{CharacterBank});
 const frames=program.data['folio/force28/motion.json']['cast-m'].E.frames;
 const angles=frames.map(f=>f.a);
 for(const [i,time] of [0,143,290,395,551,649,803].entries()){
   const pose=view.castClock({phase:'waiting',time});
   assert.equal(pose.k,i);
   const [x,y]=view.castAxis('E',angles,pose),[mx,my]=view.castAxis('W',angles,pose);
   assert(Math.abs(x+mx)<1e-8&&Math.abs(y-my)<1e-8);
   assert(Math.abs(Math.hypot(x,y)-1)<1e-8);
 }
 const rest=view.castClock({phase:'waiting',time:415});
 assert(Math.abs(view.castAxis('E',angles,rest)[0]-Math.sin(-37*Math.PI/180))<1e-8);
 for(const outcome of ['land','break','miss']){
   assert.equal(view.castClock({phase:'reel',outcome,time:1400,duration:1400}).k,0);
 }
});
test('production selection retains only the registered character roots',()=>{
 const {characterAsset}=require('../character-package.cjs');
 for(const key of Object.keys(bank.files))assert(characterAsset('art/characters/'+key));
 for(const name of ['mount','human','painted','human-actions','painted-two-body','character-poses','fishing/actions','fishing/rod-pilot','paintedgear'])assert(!characterAsset('art/'+name+'/old.webp'));
});
test('full armor changes run travel once, preserving actual-distance foot contacts',()=>{
 const rig=require('../src/actor_rig');
 const suits={'armor-tunic':1,'armor-robe':1,'armor-leather':.93,'ensemble-studded':.93,
   'armor-chain':.85,'gear/armor-plate':.73,'armor-knight':.73,'ensemble-gothic':.73};
 for(const [id,expected] of Object.entries(suits)){
  assert.equal(rig.armorRunScale(id),expected);
  for(const gaitProfile of [0,3]){
   const actor={gaitProfile,wd:0},stride=rig.gait(true,gaitProfile).stride;
   const delta=rig.speed(true)*expected/60;
   let contacts=0;
   for(let i=0;i<120;i++)contacts+=rig.advance(actor,delta,true);
   assert.equal(contacts,Math.floor(2*delta*120/stride));
   assert.equal(rig.advance(actor,0,true),0);
   const phase=rig.strideProgress(rig.distance(actor),true,gaitProfile);
   rig.advance(actor,.001,false);
   assert(Math.abs(rig.strideProgress(rig.distance(actor)-.001,false,gaitProfile)-phase)<1e-8);
  }
 }
});
test('a cold doll can use the first sheet after the last one evicts it',async()=>{
 class Image{
   width=4096;height=4096;
   decode(){return Promise.resolve()}
 }
 const bank=vm.runInNewContext(grab('character_bank')+';CharacterBank',{Image,CharacterData:{routes:{head:'h',armor:'a',shield:'s'}}});
 const keys=['head','armor','shield'];
 let mounted=false;
 await bank.compose(keys,()=>{
   assert.equal(bank.status().loaded,1);
   assert.equal(bank.status().pending,0);
   for(const k of keys)assert.equal(bank.image(k).src,bank.url(k));
   mounted=true;
 });
 assert(mounted);
 assert.equal(bank.image('head'),null);
 await bank.wait();
 assert.equal(bank.status().loaded,1);
});

test('browser fixtures point to current registered character sheets',()=>{
 const {characterAsset}=require('../character-package.cjs');
 const dir=path.join(__dirname,'browser'),files=Object.keys(bank.files);
 for(const name of fs.readdirSync(dir,{recursive:true}).filter(n=>n.endsWith('.js'))){
   const source=fs.readFileSync(path.join(dir,name),'utf8');
   for(const [link] of source.matchAll(/\bart\/[a-zA-Z0-9_.\/-]+/g)){
     assert(characterAsset(link),name+' references archived art '+link);
     if(!link.startsWith('art/characters/'))continue;
     const key=link.slice('art/characters/'.length);
     if(/\.(webp|png)$/i.test(key))assert(Object.hasOwn(bank.files,key),name+' missing '+key);
     else assert(files.some(p=>p.startsWith(key)),name+' missing character folder or prefix '+key);
   }
 }
});
