'use strict';
// Reproduce the runtime bank from the verified private study. No source archive or credentials ship.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [study,dist,w]=process.argv.slice(2).map(x=>path.resolve(x));
const game=path.resolve(__dirname,'../..'),lib=study+'/character-studies/in-progress',W=w+'/review';
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const out=(f,t)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,t.replace(/\r\n/g,'\n').replace(/[ \t]+$/gm,''))};
const base=json(lib+'/inventory.json'),patch=json(lib+'/updates.json'),source=json(lib+'/sources.json'),checked=json(study+'/character-studies/library-w33/review-files.json');
const archive=json(study+'/art-archive/retired-characters/inventory.json');
const deny=new Set([...archive.retired,...archive.legacy].map(r=>r.sha256));
const routes={},files={},data={},registry={},where=new Map();
function place(id,rel){
 const [area,...tail]=rel.split('/'),name=tail.join('/'),f=lib+'/'+rel;
 assert(/^[\w./-]+\.(webp|png)$/.test(name)&&!name.includes('..'));
 const sha=(area==='assets'?base:patch).files[name];
 assert(sha&&!deny.has(sha)&&hash(f)===sha,id);
 const final=where.get(sha)||name;
 if(!where.has(sha)){
  assert(!files[final],final);
  const dst=game+'/art/characters/'+final;
  fs.mkdirSync(path.dirname(dst),{recursive:true});
  if(fs.existsSync(dst))assert(hash(dst)===sha,'Conflicting destination '+final);
  else fs.copyFileSync(f,dst);
  files[final]=sha;where.set(sha,final);
 }
 routes[id]=final;
}
for(const [id,r] of Object.entries(source.map))place(id,'assets/'+r);
for(const [id,r] of Object.entries(patch.route))place(id,r);
for(const [id,digest] of Object.entries(source.deps)){
 assert.equal(hash(dist+'/'+id),digest,id);
 if(id.endsWith('.json'))data[id]=json(dist+'/'+id);
}
for(const id of ['combat/combat.js','activity/views.json','horses/horses.js','fishing/fish/shirt.js',...['plate','chain','robe','leather'].map(k=>'fishing/fish/'+k+'/motion.json')]){
 const file=W+'/'+id;
 assert.equal(hash(file),checked[id]);
 if(id.endsWith('.json'))data[id]=json(file);
}
const combat=JSON.parse(read(W+'/combat/combat.js').trim().slice(13,-1));
data.combat={atlas:combat.atlas,rows:combat.rows.filter(r=>r.group==='Jab')};
data.activity=data['activity/views.json'].views.map(({file,key,activity,body,width,height,frames,seq,n})=>({file,key,activity,body,width,height,frames,seq,n}));
delete data['activity/views.json'];
const folio=json(dist+'/folio.json').rows;
data.cloth=folio.filter(r=>r.part==='cloth'&&['turn','gait','cut','doll'].includes(r.layout)).map(({body,key,action,file,width,height,frames,cols,layout,sequence,n})=>({body,key,action,file,width,height,frames,cols,layout,sequence,n}));
data['bearing.json']=json(dist+'/bearing.json');
assert.equal(data['bearing.json'].rows.length,266);
const horse=read(W+'/horses/horses.js'),m=horse.indexOf('globalThis.Horses=');
assert(m>0);
const mountRows=JSON.parse(horse.slice(m).split('rows:')[1].split('};')[0]);
data.mounts=mountRows.concat(folio.filter(r=>r.part==='mounts'&&r.farm!==undefined));
const mounted=horse.slice(horse.indexOf('const data='),m).replace(/async function prepare\(/,'function prepare(').replaceAll('await Promise.all([','([').replaceAll('await metadata','metadata').replaceAll('await load(','load(');
assert(!mounted.includes('await '));
const rig=mounted.replace('function stamp(g,img,fr,x,y,scale) {','function stamp(g,img,fr,x,y,scale,look,dir) {\\n if(look){img=CharacterIdentity.rider(img,look,fr,dir);if(!img)throw CharacterIdentity;fr={...fr,x:0,y:0}}'.replace('\\n','\n'))
 .replace('stamp(g,rider,fr,x,y,1)','stamp(g,rider,fr,x,y,1,row.look,"E")')
 .replace('stamp(g,riders,fr,x,y,scale)',"stamp(g,riders,fr,x,y,scale,row.look,['S','SE','E','NE','N'][r])");
const garment=read(dist+'/folio/cloth/render.js').split('export async function prepare')[0];
const fish=read(W+'/fishing/fish/shirt.js');
out(game+'/src/character_sources.js','// Generated from W26, W30 and W33. Run tools/characters/pack.cjs with the private study inputs.\nconst CharacterSources=(()=>{\n'+rig+'\n'+garment+'\n'+fish.slice(fish.indexOf('function knight('),fish.indexOf('function dyed('))+'\nreturn {prepare,finish,knight};\n})();\n');
// W10 uses the original 30-degree projection. Source cells in the current game are half size.
const control=study+'/character-studies/';
const {construct,camera}=require(control+'anatomy-a/reference.js'),profile=json(control+'anatomy-a/profile.json');
const {sample}=require(control+'anatomy-a/motion.cjs');
data.contact={};data.elevation={};
for(const run of [false,true]){
 const clip=require(control+(run?'run-j':'skeleton-walk')+'/read.cjs')(path.join(w,'../Soldier.glb'));
 for(const [dir,degrees] of Object.entries({S:0,SE:45,E:90,NE:135,N:180})){
  const project=camera(degrees,30);
  data.contact[(run?'run':'walk')+dir]=Array.from({length:run?14:12},(_,i)=>{
   const pose=construct(sample(clip,run?i/14:Math.round(i*62/12)/62),profile);
   const heights=data.elevation[run?'run':'walk']||=[];
   heights[i]=['Right','Left'].map(side=>+Math.max(0,Math.min(...['heel','ball','tip'].map(k=>pose.feet[side][k][1]))).toFixed(5));
   return ['Right','Left'].map(side=>['heel','ball','tip'].map(name=>{
    const [x,y]=project(pose.feet[side][name]);return [+(112+x*106.5).toFixed(3),+(136+y*106.5).toFixed(3)];
   }));
  });
 }
}
const references=json(study+'/character-studies/approved/inventory.json');
for(const [id,h] of Object.entries(references.files))assert.equal(hash(study+'/character-studies/approved/references/'+id),h);
const decisions=json(study+'/game/docs/character-assets/player-evidence.json');
for(const [id,tasks] of Object.entries(decisions)){
 registry[id]=Object.fromEntries(Object.entries(tasks).map(([k,x])=>[k,{source:x.proof?.batch,view:x.proof?.n,revision:x.proof?.revision,decision:x.approved?x.decision:'study'}]));
}
const held=data['bearing.json'].rows.map(r=>r.n);
assert.equal(held.length,266);assert(held.every(n=>base.routes.some(r=>r.n===n)));
// Preserve every assignment, including jobs without an approval decision.
const requirements=require(study+'/game/docs/character-assets/player.cjs').player;
const jobs=Object.fromEntries(requirements.map(({id,title,category,revision,steps})=>[id,{
 title,category,revision,steps:Object.fromEntries(steps.map(step=>{
  const source=registry[id]?.[step];
  const state=source?source.decision==='study'?'study':'recorded decision':
   step==='mapping'?'integral to suit':id==='player/phone'?'physical review outstanding':'integration check';
  return [step,state];
 }))
}]));
assert.equal(Object.keys(jobs).length,279);
const review={jobs,checks:json(game+'/docs/character-assets/w34-checks.json'),stage:'candidate',study:'cb475e84',referenceFiles:references.files,sourceDecisions:registry,
 scopedAcceptance:[{family:'W30 armed motion',revision:'W30-940f105eb2791a',views:[6193,6458],excludes:['new outfit fits','combined equipment','gameplay integration']},{family:'W25 Highwatch',scope:'accepted right-facing profile'}],
 files,paths:routes,baseViews:base.routes.map(r=>[r.n,r.ids,r.assets]),updates:patch.views};
out(game+'/docs/character-assets/character-bank.json',JSON.stringify(review,null,1)+'\n');
// Keep the historical verification register complete, but never issue a
// runtime URL for a retired W30 cell.
const {characterAsset}=require('../../character-package.cjs');
const current=Object.fromEntries(Object.entries(routes).filter(([,file])=>characterAsset('art/characters/'+file)));
out(game+'/src/character_data.js','// Generated from verified study sources by tools/characters/pack.cjs\nconst CharacterData='+JSON.stringify({routes:current,data}).replace(/<\//g,'<\\/')+';\n');
console.log('Packed',Object.keys(files).length,'images, routes',Object.keys(routes).length,'rows',base.routes.length,'mounts',data.mounts.length);
