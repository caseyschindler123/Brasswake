// Offline packer for the approved Living Wilderness painted body series.
// node arttools/pack_wilderness.cjs <originals> [id ...]
// Sharp 0.34.5. Rebuild from original transparent paintings, never from WebP.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const catalog=require('../game/src/wilderness_species');
const sha=b=>createHash('sha256').update(b).digest('hex');
const game=path.resolve(__dirname,'../game');
const source=path.join(__dirname,'wilderness_paintings.json');
const table=path.join(game,'src/artwildernessmotion.js');
const manifest=path.join(__dirname,'packed_manifest.json');
const output=path.join(game,'art/wildlife');
const json=(file,data)=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
const directions=[0,1,2,3,4,3,2,1];
const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];

// Use connected silhouettes instead of fixed grid crops. Tails and antlers
// regularly cross nominal cell boundaries. Zero is the transparent background.
function silhouettes(bytes,w,h,cutoff=70){
 const tags=new Int32Array(w*h),pending=new Int32Array(w*h);
 const groups=[];
 let code=0;
 for(let i=0;i<tags.length;i++){
   if(tags[i]||bytes[4*i+3]<cutoff)continue;
   tags[i]=++code;pending[0]=i;
   let size=1,x0=w,x1=0,y0=h,y1=0;
   for(let j=0;j<size;j++){
     const k=pending[j],x=k%w,y=(k/w)|0;
     if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
     for(let b=Math.max(0,y-1);b<=Math.min(h-1,y+1);b++){
       const end=b*w+Math.min(w-1,x+1);
       for(let a=b*w+Math.max(0,x-1);a<=end;a++){
         if(tags[a]||bytes[a*4+3]<cutoff)continue;
         tags[a]=code;pending[size++]=a;
       }
     }
   }
   if(size>100)groups.push({code,size,x0,x1,y0,y1,cx:(x0+x1)/2,cy:(y0+y1)/2});
 }
 return {tags,groups:groups.sort((a,b)=>b.size-a.size)};
}
function extract(sheet,recipe){
 const {data,info:{width:w,height:h}}=sheet;
 const rows=recipe.rows||5,cols=recipe.cols||5;
 const {tags,groups}=silhouettes(data,w,h,recipe.cutoff);
 const list=groups.slice(0,cols*rows).sort((a,b)=>a.cy-b.cy);
 const poses=[];
 for(let y=0;y<rows;y++){
   const row=list.slice(y*cols,(y+1)*cols).sort((a,b)=>a.cx-b.cx);
   poses.push(...row);
 }
 if(poses.length<rows*cols||poses.some((p,i)=>Math.abs(p.cx*cols/w-(i%cols+.5))>.48||
   Math.abs(p.cy*rows/h-(Math.floor(i/cols)+.5))>.49||p.size<650)){
   throw Error('Check silhouettes '+groups.filter(p=>p.size>=650).length+' instead of '+cols*rows);
 }
 return Array.from({length:25},(_,j)=>{
   const i=recipe.cells?.[j]??((recipe.phases?.[Math.floor(j/5)]??Math.floor(j/5))*cols+(recipe.angles?.[j%5]??j%5));
   const {x0,x1,y0,y1,code}=poses[i];
   const width=x1-x0+5,height=y1-y0+5;
   const bytes=Buffer.alloc(width*height*4);
   for(let y=Math.max(0,y0-2);y<=Math.min(h-1,y1+2);y++){
     for(let x=Math.max(0,x0-2);x<=Math.min(w-1,x1+2);x++){
       const k=y*w+x;
       if(!data[4*k+3])continue;
       if(tags[k]!==code){
         if(tags[k])continue;
         if(![k-w,k+w,k-1,k+1,k-w-1,k+w+1,k-w+1,k+w-1].some(v=>tags[v]===code))continue;
       }
       bytes.writeUInt32LE(data.readUInt32LE(4*k),4*((y-y0+2)*width+x-x0+2));
     }
   }
   return {bytes,width,height,flip:(recipe.flip||[]).includes(j%5)!==(recipe.reverse||[]).includes(j)};
 });
}

async function pack(id,root,recipe){
 const profile=catalog.get(id);
 assert(profile?.id===id,id);
 const input=fs.readFileSync(path.join(root,id+'.png'));
 assert.equal(sha(input),recipe.sha256,id);
 const sheet=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const poses=extract(sheet,recipe);
 const long=recipe.long,fly=profile.pose==='overhead'||recipe.fly;
 const pivot=long||fly?'center':'ground';
 const aim=long?Math.max(profile.height,Math.min(profile.length||profile.height*2,2.4)):profile.height;
 const baseline=Array.from({length:5},(_,i)=>median(poses.slice(0,20).filter((p,n)=>n%5===i)
  .map(p=>long||fly?Math.max(p.height,p.width):p.height)));
 const unit=64;
 const fitted=poses.map((p,j)=>{
   const col=j%5;
   const factor=unit*aim/baseline[col];
   return {w:p.width*factor,h:p.height*factor};
 });
 // Constrain the decoded page. Large bodies retain their world size via msc.
 const max=k=>Math.max(...fitted.map(p=>p[k]));
 const scale=Math.max(.72,max('w')/164,max('h')/150);
 const W=2*Math.ceil(max('w')/scale/2)+10,H=2*Math.ceil(max('h')/scale/2)+10;
 const anchor=[W/2,pivot==='center'?Math.round(H*.54):H-6];
 const sheets=[[],[]];
 for(const [row,col] of directions.entries())for(let phase=0;phase<5;phase++){
   const j=phase*5+col,p=poses[j],w=Math.round(fitted[j].w/scale),h=Math.round(fitted[j].h/scale);
   const frame=sharp(p.bytes,{raw:{width:p.width,height:p.height,channels:4}});
   if((row>0&&row<4)!==p.flip)frame.flop();
   const buffer=await frame.resize(w,h).raw().toBuffer();
   const left=Math.round((W-w)/2),top=pivot==='center'?Math.round((H-h)/2):H-5-h;
   const entry={input:buffer,raw:{width:w,height:h,channels:4},top:top+row*H,left};
   sheets[1].push({...entry,left:left+phase*W});
   if(phase===0)sheets[0].push(entry);
 }
 const files=[];
 for(let k=0;k<2;k++){
   const name='wildlife/'+id+(k?'-motion.webp':'-still.webp');
   const width=W*(k?5:1),height=H*8;
   const bytes=await sharp({create:{width,height,channels:4,background:'#0000'}})
     .composite(sheets[k]).webp({quality:90,alphaQuality:100,effort:3}).toBuffer();
   const file=path.join(game,'art',name);
   if(!fs.existsSync(file)||!bytes.equals(fs.readFileSync(file)))fs.writeFileSync(file,bytes);
   files.push({path:'art/'+name,size:bytes.length,sha256:sha(bytes),dimensions:[width,height]});
 }
 return {files,entry:{anchor,cell:[W,H],stride:+Math.min(1.5,.52+profile.height*.52).toFixed(2),
   scale:+scale.toFixed(4),columns:5,attack:true,painted:true,still:files[0].path.slice(4),motion:files[1].path.slice(4)}};
}
async function main(root,ids){
 const recipes=JSON.parse(fs.readFileSync(source,'utf8'));
 const all=Object.keys(recipes).sort();
 const entries={},assets=JSON.parse(fs.readFileSync(manifest,'utf8')).filter(f=>!f.path.startsWith('art/wildlife/'));
 const errors=[];
 fs.mkdirSync(output,{recursive:true});
 for(const id of ids.length?ids:all){
   try{
     const {files,entry}=await pack(id,root,recipes[id]);
     entries[id]=entry;assets.push(...files);
   }catch(e){errors.push(id+' '+e.message)}
 }
 if(errors.length)throw Error(errors.join('\n'));
 if(!ids.length){
   json(manifest,assets);
   fs.writeFileSync(table,'/* Generated by arttools/pack_wilderness.cjs */\nconst WildernessMotionArt = '+JSON.stringify(entries,null,2)+';\nif(typeof module!=="undefined")module.exports=WildernessMotionArt;\n');
 }
 console.log('Packed '+Object.keys(entries).length+' painted bodies');
}
if(require.main===module)main(process.argv[2],process.argv.slice(3)).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={silhouettes,extract,pack};
