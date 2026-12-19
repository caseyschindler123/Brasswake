'use strict';
const fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const [w26,w33,output]=process.argv.slice(2);
const source=path.join(__dirname,'../src');
const api=require(source+'/character_identity');
const roster=require(source+'/character_roster');
const heads=fs.readdirSync(path.join(w26,'folio/people')).filter(x=>/-(none|wool|leather|steel|head-\d|dojo-8)\.webp$/.test(x));
assert.equal(heads.length,297);
for(const name of heads){
  const [sex,shade,cut,...hat]=name.slice(0,-5).split('-');
  const files=api.paths({sex:sex[0],shade,cut,hat:hat.join('-'),colors:['#000000']});
  assert.equal(files[0],'folio/people/'+name);
  for(const file of files)assert(fs.existsSync(path.join(w26,file)));
}
const named=Object.entries(roster).filter(([,r])=>r[15]).map(([id,r])=>[id,r[0]]);
assert.equal(named.length,20);
const pose=JSON.parse(fs.readFileSync(path.join(w26,'folio/people/pose.json')));
(async()=>{
 const browser=await chromium.launch();
 try{
 const page=await browser.newPage();
 await page.route('http://study/**',route=>{
  const file=new URL(route.request().url()).pathname.slice(1);
  if(!file)return route.fulfill({contentType:'text/html',body:'<style>body{margin:0;background:#253641}</style>'});
  assert(/^(folio|roster|activity|horses)\/[\w./-]+\.webp$/.test(file)&&!file.includes('..'));
  return route.fulfill({path:path.join(file.startsWith('folio/')?w26:w33,file)});
 });
 page.on('console',m=>{if(m.type()==='log') console.log(m.text())});
 await page.goto('http://study/');
 await page.addScriptTag({content:['painted_character_view','painted_gear','character_roster','character_identity'].map(n=>fs.readFileSync(path.join(source,n+'.js'),'utf8')).join('\n')+
   '\nconst images=new Map(),CharacterBank={image:k=>images.get(k)};'});
 const count=await page.evaluate(async({pose,named})=>{
   const api=CharacterIdentity;
   const load=async file=>{
     if(!images.has(file)){const im=new Image();im.src=file;await im.decode();images.set(file,im)}
     return images.get(file);
   };
   const paper=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
   const prep=look=>Promise.all(api.paths(look).map(load));
   const dirs=['S','SE','E','NE','N'];
   const make=(name,w,h)=>{
     const out=paper(w,h);
     out.id=name;
     document.body.append(out);
     return out.getContext('2d');
   };
   const check=(expr,label)=>{if(!expr)throw Error(label)};
   const refs=make('reference',1152,540);
   let exact=0;
   for (const [body,sex] of ['man','woman'].entries())for (const [s,shade] of ['standard','light','dark'].entries()){
     const key=sex+'-'+shade+'-0-0',m=pose[key];
     const base=await load('folio/people/'+key+'.webp');
     for(const [index,heading] of ['Portrait',...dirs].entries()){
       const look=api.resolve({combo:body*5+1,skinTone:shade,hairstyle:'bald'});
       const [atlas]=await prep(look);
       const seat=m.poses[index],target=paper(m.w,m.h),g=target.getContext('2d');
       g.drawImage(base,index%m.cols*m.w,Math.floor(index/m.cols)*m.h,m.w,m.h,0,0,m.w,m.h);
       const expected=paper(m.w,m.h),e=expected.getContext('2d');
       e.drawImage(target,0,0);
       e.drawImage(atlas,(index%3)*256,Math.floor(index/3)*320,256,320,seat.center-64*seat.s,seat.top-44*seat.s,128*seat.s,160*seat.s);
       check(api.apply(target,look,heading,{x:seat.center,y:seat.top,s:seat.s,h:72*seat.s,headless:true,skinPainted:true}),'head application');
       const a=g.getImageData(0,0,m.w,m.h).data,b=e.getImageData(0,0,m.w,m.h).data;
       check(a.every((v,i)=>v===b[i]),'W26 control delta '+key+' '+heading);
       exact++;
       for (const [i,src] of [expected,target].entries()) refs.drawImage(src,seat.center-96,seat.top-32,192,180,index*192+i*96,(body*3+s)*90,96,90);
     }
   }
   let motion=0;
   for(const [body,sex] of ['man','woman'].entries()){
     for (const [mode,heading,index,hat,cut] of [[1,'SE',2,'head-4','loose'],[2,'E',3,'head-3',body?'gathered':'short']]){
       const key=sex+'-standard-'+mode+'-'+index,m=pose[key];
       const base=await load('folio/people/'+key+'.webp');
       const look=api.resolve({combo:body*5+1,skinTone:'standard',hairstyle:cut,gear:{head:hat}});
       const [atlas]=await prep(look);
       for (const [n,seat] of m.poses.entries()) {
         const target=paper(m.w,m.h),g=target.getContext('2d');
         g.drawImage(base,n%m.cols*m.w,Math.floor(n/m.cols)*m.h,m.w,m.h,0,0,m.w,m.h);
         const expected=paper(m.w,m.h),e=expected.getContext('2d');
         e.drawImage(target,0,0);
         e.drawImage(atlas,(index%3)*256,Math.floor(index/3)*320,256,320,seat.center-64*seat.s,seat.top-44*seat.s,128*seat.s,160*seat.s);
         check(api.apply(target,look,heading,{x:seat.center,y:seat.top,s:seat.s,h:72*seat.s,headless:true,skinPainted:true}),'gait application');
         const a=g.getImageData(0,0,m.w,m.h).data,b=e.getImageData(0,0,m.w,m.h).data;
         check(a.every((v,i)=>v===b[i]),'W26 motion delta '+key+' '+n);
         motion++;
       }
       images.delete('folio/people/'+key+'.webp');
     }
   }
   // A reflected crop leaves the context transformed. Seat calculations
   // are in bitmap coordinates and must give identical output either way.
   const aligned=paper(288,288),flipped=paper(288,288);
   const actor=api.resolve({combo:6,skinTone:'light',hairstyle:'ponytail'});
   await prep(actor);
   const context=flipped.getContext('2d');
   context.translate(288,0);context.scale(-1,1);
   for(const c of [aligned,flipped]) check(api.apply(c,actor,'NW',{x:78,y:64,h:48,headless:true,skinPainted:true}),'reflected cell');
   check(aligned.toDataURL()===flipped.toDataURL() && context.getTransform().a===-1,'reflected placement');
   const cast=make('cast',1080,1200);
   for(const [n,[castId,name]] of named.entries()){
    const look=api.resolve({combo:1},{castId,name});
    const [,turn]=await prep(look);
    const base=await load('activity/'+(look.sex==='w'?'woman':'man')+'-recover-tunic.webp');
    for(const [i,dir] of dirs.entries()){
      const x=(n%2)*540+i*108,y=Math.floor(n/2)*120;
      const c=paper(384,376),g=c.getContext('2d');
      g.drawImage(base,i*384,0,384,376,0,0,384,376);
      const m=api.measure(g.getImageData(0,0,384,376),dir);
      check(api.apply(c,look,dir,m),name+' '+dir);
      cast.drawImage(turn,i*248+73,18,106,137,x,y,54,70);
      cast.drawImage(c,m.x-53,m.y-17,106,137,x+54,y,54,70);
      if(!i){cast.fillStyle='#dce9ce';cast.fillText(name,x+3,y+91)}
    }
   }
   const work=make('work',1170,864);
   for(const [n,hat] of [null,'head-0','head-1','head-2','head-3','head-4','head-5','dojo-8','wool-cap'].entries()){
    for(let s=0;s<6;s++){
      const look=api.resolve({combo:s<3?1:6,skinTone:['light','standard','dark'][s%3],hairstyle:s<3?'short':'braid',hc:['#5c4418','#ecd08a'],gear:{head:hat}});
      await prep(look);
      const rider=s%2===1, dir=rider?'E':'SE';
      const [w,h]=rider?[288,288]:[384,376];
      const source=await load(rider?'horses/rider-plate.webp':'activity/'+(s<3?'man':'woman')+'-sit-tunic.webp');
      let c=paper(w,h),g=c.getContext('2d');
      g.drawImage(source,rider?w*4:w,rider?(s<3?0:h):h,w,h,0,0,w,h);
      const seat={bodyHeight:rider?260:264};
      if(rider)c=api.rider(source,look,{x:w*4,y:s<3?0:h},dir);
      else check(api.apply(c,look,dir,seat),dir);
      const x=(n%3)*390+s*65,y=Math.floor(n/3)*288;
      work.drawImage(c,w/2-80,0,160,h,x,y,65,h*.40625);

      work.drawImage(c,w/2-56,0,112,180,x,y+157,65,105);
    }
   }
   const garments=make('garments',1200,720);
   for(const [j,[name,suit]] of [['Tamsin','work'],['Reid Wagner','courier'],['Sorrel Ashby','courier'],['Bram Tull','work']].entries()){
     const look=api.resolve({combo:1},{name});await prep(look);
     const source=await load('folio/cloth/'+suit+'-turn.webp');
     for (const [d,dir] of dirs.entries()) {
       const c=paper(264,384),g=c.getContext('2d');
       g.drawImage(source,264*d,look.sex==='w'?384:0,264,384,0,0,264,384);
       garments.drawImage(c,240*d,j*180,120,174);
       const sample=()=>{const p=g.getImageData(93,111,80,48).data;const f=[0,0,0];let n=0;for(let k=0;k<p.length;k+=4)if(p[k+3]>128){n++;for(let i=0;i<3;i++)f[i]+=p[k+i]}return f.map(v=>Math.round(v/n))};
       const old=sample();
       check(api.apply(c,look,dir,{bodyHeight:330}),name+dir);
       if (!d && suit==='work') {
         const [red,,blue]=sample();
         check(old[0]>old[2] && blue>red,name+' work shirt color');
       }
       garments.drawImage(c,240*d+120,j*180,120,174);
     }
   }
   const march=make('gait',1200,1280);
   for(const [j,[name,m]] of [['Tamsin',1],['Tamsin',2],['Reid Wagner',1],['Reid Wagner',2]].entries()){
     const look=api.resolve({combo:1},{name});
     await prep(look);
     const k=look.sex,source=await load('folio/cloth/'+look.suit+'-'+k+m+'.webp');
     for(const [i,dir] of dirs.entries())for(let n=0;n<3;n++){
       const f=n*3,cols=m===1?6:7;
       const c=paper(224,272),g=c.getContext('2d');
       g.drawImage(source,f%cols*224,(2*i+Math.floor(f/cols))*272,224,272,0,0,224,272);
       const original=paper(224,272); original.getContext('2d').drawImage(c,0,0);
       const seat={bodyHeight:182,activity:m===1?'walk':'run',phase:f};
       check(api.apply(c,look,dir,seat),name+dir+n);
       if(j<2) {
         check(api.apply(original,{...look,right:'gear/w1'},dir,seat),'unfitted control');
         check(c.toDataURL()!==original.toDataURL(),'missing coil '+dir+n);
       }
       march.drawImage(c,53,42,119,166,240*i+80*n,320*j,80,112);
       if(n===1) march.drawImage(c,52,44,120,103,240*i,320*j+112,240,206);
     }
   }
   const action=make('action',1150,1120);
   for(const [j,[activity,phase]] of [['fall',2],['fall',3],['swim',2],['rescue',1]].entries()){
     for (const [s,sex] of ['man','woman'].entries()) {
       const look=api.resolve({combo:s?6:1,skinTone:'light',hairstyle:'short',gear:{head:'head-2'}});
       await prep(look);
       const source=await load('activity/'+sex+'-'+activity+'-tunic.webp');
       for(const [i,dir] of dirs.entries()){
         const c=paper(384,376),g=c.getContext('2d');
         g.drawImage(source,i*384,phase*376,384,376,0,0,384,376);
         check(api.apply(c,look,dir,{bodyHeight:230,activity,phase}),dir);
         action.drawImage(c,0,activity==='fall'?144:0,384,232,230*i,140*(2*j+s),230,139);
       }
     }
   }
   return {exact,motion,named:named.length*5,headwear:54,action:40};
 },{pose,named});
 for(const [width,height] of [[1280,800],[390,720]]){
   await page.setViewportSize({width,height});
   for(const id of ['reference','cast','work','action','garments','gait']){
     await page.evaluate(({id,width})=>{for(const c of document.querySelectorAll('canvas')){c.style.display=c.id===id?'block':'none';c.style.width=Math.min(width,c.width)+'px'}},{id,width});
     await page.locator('#'+id).screenshot({path:path.join(output,id+'-'+width+'.png')});
   }
 }
 console.log({...count,files:heads.length});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
