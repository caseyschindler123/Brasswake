'use strict';
// Compare the actual W30 painter and the game painter. Pass the private
// W32 dist folder, an evidence folder and optional --full.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const full=process.argv.includes('--full');
fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 if(req.url==='/')return res.end('<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0;background:#1e2730;color:#fff">');
 const file=path.resolve(root,'.'+req.url);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.json')?'application/json':'image/webp');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:820}});
 page.on('console',m=>{if(m.type()==='log') console.log(m.text())}); page.on('pageerror',e=>console.error(e));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(async files=>{
  const data={},cache=new Map();
  for(const file of files)data[file]=await(await fetch(file)).json();
  window.CharacterBank={data:key=>{const v=data[key==='bearing'?'bearing.json':key];if(!v)throw Error('Missing data '+key);return v},image:name=>{if(!cache.get(name))throw Error('Missing image '+name);return cache.get(name)}};
  window.warm=async name=>{
   if(cache.has(name)){const im=cache.get(name);cache.delete(name);cache.set(name,im);return im}
   const im=new Image();im.src=name;
   try{await im.decode()}catch{throw Error('Missing '+name)}
   cache.set(name,im);if(cache.size>40)cache.delete(cache.keys().next().value);return im;
  };
  window.rows=data['bearing.json'].rows;
  window.reference=async(r,d)=>{
   const part=r.route?.[d]||r.part,base=new URL('folio/'+part+'/',location);
   const m=await import(base.href+'render.js');
   return m.prepare({...r,part},d,f=>warm(new URL(f,base).pathname.slice(1)));
  };
 },['bearing.json',...'blade29/poses edge29/poses edge28/keys force28/motion range28/atlas shield29/brace forward30/poses far30/poses guard30/poses bow30/poses haft29/poses arms/data'.split(' ').map(n=>'folio/'+n+'.json')]);
 for(const script of ['character_data','painted_gear','painted_character_view','character_roster','character_identity','character_armed'])await page.addScriptTag({path:path.resolve(__dirname,'../src/'+script+'.js')});
 await page.evaluate(()=>{
  for(const [file,value] of Object.entries(CharacterData.data))if(file.endsWith('.json')&&file!=='bearing.json'&&file.startsWith('folio/')&&!file.includes('/mounts/')&&!file.includes('/people/')){if(JSON.stringify(value)!==JSON.stringify(CharacterBank.data(file)))throw Error('unmatched bank '+file)}
  window.person=async(r,suit)=>{
   const look={right:r.id,sex:r.sex?'w':'m',suit,shade:'standard',cut:r.sex?'gathered':'loose',hat:'none',colors:['#2e1c10','#8f5e34']};
   for(const f of CharacterIdentity.paths(look))await warm(f);if(['robe','hood','death'].includes(suit)&&r.mode>0)await warm('folio/cloth/'+suit+'-'+look.sex+r.mode+'.webp');return look;
  };
 });
 for(const [width,height] of [[1280,820],[390,720]]){
 await page.setViewportSize({width,height});
 await page.evaluate(async({width,height})=>{
  const c=document.createElement('canvas');c.width=width;c.height=height;
  document.body.replaceChildren(c);const g=c.getContext('2d');g.font='13px sans-serif';g.fillStyle='#f9f3dc';
  const cases=width>400?[[6193,'S',0],[6194,'SE',3],[6195,'NW',9],[6196,'SE',6],[6220,'E',4],[6402,'NE',6],[6367,'W',7],[6292,'N',2]]:[[6194,'S',4],[6195,'NW',6],[6196,'E',4],[6402,'NE',2]];
  const suits=width>400?['tunic','plate','robe','chain','knight']:['tunic','plate','robe'];
  const w=width/cases.length,h=height/suits.length;
  for(const [j,[n,d,i]] of cases.entries()){
   const r=rows.find(x=>x.n===n);
   await reference(r,d);
   for(const [k,suit] of suits.entries()){
    if(suit!=='tunic')await warm('folio/cloth/'+(suit==='knight'?'plate':suit)+'-turn.webp');
    const look=await person(r,suit);
    const {canvas,audit}=CharacterArmed.frame(r,d,i,look),z=Math.min(.54,(w-4)/190);
    g.fillText([n,d,suit].join(' '),j*w+3,k*h+15);
    g.drawImage(canvas,j*w+w/2-canvas.width*z/2,(k+1)*h-8-audit.floor*z,canvas.width*z,canvas.height*z);
   }
  }
 },{width,height});
 await page.screenshot({path:path.join(out,width+'.png')});
 }
 await page.setViewportSize({width:1380,height:940});
 await page.evaluate(async()=>{
  const c=document.createElement('canvas');c.width=1380;c.height=940;document.body.replaceChildren(c);
  const g=c.getContext('2d');g.font='14px sans-serif';g.fillStyle='#ffde9d';
  const cloaks=['royal','mark','wool','silk','storm','travelling','kraken','scribe','road'];
  const items=[[6194,'S',3],[6195,'NW',11],[6305,'W',0],[6308,'NE',5],[6196,'SE',3],[6367,'SW',7],[6403,'N',8],[6220,'E',4]];
  for(const [k,[n,d,i]] of items.entries()){
   const r=rows.find(x=>x.n===n);await reference(r,d);
   g.fillText([n,r.title,d,r.action,i+1].join('  '),8,k*116+54);
   for(const [j,cloak] of cloaks.entries()){
    const look=await person(r,k%2?'chain':'tunic');
    look.dye='#457490';look.cloak=cloak;
    const file=['mark','royal'].includes(cloak)?cloak:cloak==='travelling'&&r.sex===1&&r.mode===1?'mist':'cape';
    await warm('folio/cloth/'+(r.mode?file+'-'+look.sex+r.mode:cloak+'-turn')+'.webp');
    if(look.suit==='chain')await warm('folio/cloth/chain-turn.webp');
    if(k===0||k===2||k===3||k===4||k===7){
     look.left='gear/shield-wooden';
     await warm('folio/shield29/wooden-'+d+'.webp');
    }
    const x=362+117*j,y=112+k*116,phase=(i+.01)/r.frames;
    if(!k)g.fillText(cloak,x-30,14);
    if(!CharacterArmed.draw(g,look,r.act,d,phase,x,y,76))throw Error('draw '+n+' '+d+' '+cloak);
   }
  }
 });
 await page.screenshot({path:path.join(out,'cloaks.png')});
 await page.setViewportSize({width:1536,height:760});
 await page.evaluate(async()=>{
  const c=document.createElement('canvas');c.width=1536;c.height=760;document.body.replaceChildren(c);
  const g=c.getContext('2d');g.font='14px sans-serif';g.fillStyle='#ffe2aa';
  for(const [j,[id,dir,suit]] of [[6194,'SE','leather'],[6195,'NW','plate'],[6195,'S','robe'],[6196,'E','chain'],[6220,'SE','knight']].entries()){
   const r=rows.find(x=>x.n===id);await reference(r,dir);
   const look=await person(r,suit);
   await warm('folio/cloth/'+(suit==='knight'?'plate':suit)+'-turn.webp');
   const times=Array.isArray(r.ms)?r.ms:Array(r.frames).fill(r.ms),duration=times.reduce((s,t)=>s+t);
   g.fillText([id,r.title,r.action,dir,suit].join('   '),12,150*j+18);
   let t=0;
   for(let i=0;i<r.frames;i++){
    if(!CharacterArmed.draw(g,look,r.act,dir,(t+times[i]/2)/duration,56+i*109,j*150+139,81))throw Error('cycle '+id);t+=times[i];
   }
  }
 });
 await page.screenshot({path:path.join(out,'cycles.png')});
 const counts=await page.evaluate(async full=>{
  const summary={routes:0,frames:0,matched:0,measurements:0,variants:0,projected:0,grips:0,differences:[],sizes:{}};
  const ref=document.createElement('canvas'),g=ref.getContext('2d',{willReadFrequently:true});
  const native=document.createElement('canvas'),a=native.getContext('2d',{willReadFrequently:true});
  const equivalent=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const focus=[6193,6194,6195,6196,6198,6199,6220,6249,6265,6292,6308,6356,6359,6360,6364,6367,6368,6372,6376,6402,6403,6431,6437,6454];
  for(const r of rows){
   if(!full&&!focus.includes(r.n))continue;
   if(r.n%16===0)console.log('View',r.n);
   for(const d of r.angles){
    const draw=await reference(r,d);summary.routes++;
    const look={right:r.id,sex:r.sex?'w':'m',suit:'tunic'};
    if(CharacterArmed.lookup(look,r.act)!==r)throw Error('lookup '+r.n);
    ref.width=native.width=r.width;ref.height=native.height=r.height;
    const times=Array.isArray(r.ms)?r.ms:Array(r.frames).fill(r.ms);
    let t=0;
    for(let i=0;i<r.frames;i++){
     const id=r.n+'-'+d+'-'+(i+1);summary.frames++;
     if(CharacterArmed.keyAt(r,(t+times[i]/2)/times.reduce((s,v)=>s+v))!==i)throw Error('duration '+id);
     t+=times[i];
     g.save();g.clearRect(0,0,r.width,r.height);g.imageSmoothingQuality='high';
     let audit;g.audit=v=>audit=v;draw(g,i);g.restore();
     const now=CharacterArmed.frame(r,d,i,look,null);
     if(!equivalent(now.audit,audit))throw Error('pose '+id);summary.measurements++;
     const k=(r.route?.[d]||r.part)+'/'+r.act+'/'+r.sex;
     const sizes=summary.sizes[k]??=[1000,0,1000,0];
     sizes[0]=Math.min(sizes[0],now.body.height);sizes[1]=Math.max(sizes[1],now.body.height);
     sizes[2]=Math.min(sizes[2],audit.floor-r.height/2);sizes[3]=Math.max(sizes[3],audit.floor-r.height/2);
     a.clearRect(0,0,r.width,r.height);a.drawImage(now.canvas,0,0);
     const p=new Uint32Array(g.getImageData(0,0,r.width,r.height).data.buffer);
     const q=new Uint32Array(now.canvas.getContext("2d").getImageData(0,0,r.width,r.height).data.buffer);
     let diffs=0;for(let k=0;k<p.length;k++)if(p[k]!==q[k])diffs++;
     if(!diffs)summary.matched++;else if(summary.differences.length<20)summary.differences.push({id,diffs});
     const suit=['plate','robe','chain','leather','knight','sunburst','studded','milanese','gothic','work','courier','embroidered','hood','death','tunic'][(r.n+r.angles.indexOf(d))%15];
     await warm('folio/cloth/'+(suit==='knight'?'plate':suit)+'-turn.webp');
     const dressed=await person(r,suit);
     const fit=CharacterArmed.frame(r,d,i,dressed);
     if(!CharacterArmed.draw(a,dressed,r.act,d,(t-times[i]/2)/times.reduce((s,v)=>s+v),190,260,128))throw Error('draw '+id);
     if(r.act==='action'){
      const actual=a.characterAudit,z=128/174;
      if(actual.key!==i||actual.row.n!==r.n||!equivalent(audit,actual.audit))throw Error('audit '+id);
      for(const k of ['foot','front','near','far']){
       if(!audit[k])continue;
       const [u,v]=audit[k],pos=actual.audit[k];
       const dx=(190+(u-r.width/2)*z)-(actual.x+actual.scale*pos[0]);
       const dy=(260+(v-audit.floor)*z)-(actual.y+actual.scale*pos[1]);
       if(Math.hypot(dx,dy)>1e-8)throw Error('support '+id);summary.projected++;
      }
     }
     if(!equivalent(fit.audit,now.audit))throw Error('dressed pose '+id);
     if(fit.body.source!==now.body.source||fit.body.floor!==now.body.floor)throw Error('body '+id);
     // W30 registered fingers must retain their coverage at the pivot,
     // even where a new collar or cloak crosses a raised hand.
     for(const [x,y] of now.body.hands){
      const px=Math.round(x)-2,py=Math.round(y)-2;
      const before=now.body.canvas.getContext('2d').getImageData(px,py,5,5).data;
      const after=fit.body.canvas.getContext('2d').getImageData(px,py,5,5).data;
      for(let j=3;j<before.length;j+=4)if(before[j]>200&&after[j]<128)throw Error('lost grip coverage '+id+' '+JSON.stringify([before[j],after[j],x,y,j,now.body.seat,fit.body.seat,fit.body.hands]));
      summary.grips++;
     }
     if(r.part==='range29'&&d==='N'){
      // The original upper edge is a skull, never the occluded palm.
      // Verify the seat against the transparent unmodified W30 source.
      const body=now.body.canvas,span=body.width*4;
      const ink=body.getContext('2d').getImageData(0,0,body.width,body.height).data;
      const first=Math.floor(ink.findIndex((v,k)=>k%4===3&&v>110)/span);
      if(Math.abs(fit.body.seat.y-first)>5)throw Error('rear archer crown '+id+' '+fit.body.seat.y+' vs '+first);
     }
     summary.variants++;
    }
   }
  }
  return summary;
 },full);
 fs.writeFileSync(path.join(out,full?'all.json':'sample.json'),JSON.stringify(counts,null,2));
 console.log(JSON.stringify(counts));
 if(counts.frames!==counts.matched)throw Error('Unmodified pixels changed');
 if(full&&(counts.routes!==2128||counts.frames!==20080||counts.grips<counts.frames))throw Error('Incomplete coverage');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
