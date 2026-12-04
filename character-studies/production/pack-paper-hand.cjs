/* Rebuild the paper-doll review atlas from the approved painted skin and plate hands. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sharp=require(require.resolve('sharp',{paths:[process.argv[2]||__dirname]}));
const root=path.resolve(__dirname,'../..'), game=path.join(root,'game'), guide=path.join(__dirname,'guides');
const read=file=>fs.readFileSync(file,'utf8');
const data={};
for(const name of ['artpaintedtwo','artreviewedarmory','artbodymaterials']) new Function('ArtData',read(path.join(game,'src',name+'.js')))(data);
const rowGuide=JSON.parse(read(path.join(game,'docs/character-assets/measurements/worn-hand-foot-rows.md')).replace(/\r\n/g,'\n').split('json\n').pop().split('\x60')[0]);
const file='painted-two-body/held-hands.webp', spec={file,fits:{},weapons:{}};
const cellW=52,cellH=56;
const bodies=['tunic','robe','leather','mail','plate','knight'];
// Wrist cut row, measured for the right and left hands in the painted frontal figure.
const wrists={tunic:[[219,219],[225,225]],robe:[[229,229],[230,230]],leather:[[219,219],[225,225]],mail:[[219,219],[225,225]],plate:[[221,221],[224,224]],knight:[[226,225],[229,229]]};
const render=(input,width,height)=>sharp(input,{raw:{width,height,channels:4}});
async function main(){
 const layers=[], source=path.join(guide,'paper-grip-bare.png');
 // A large segmentation master retains subpixel coverage at each differently sized wrist.
 const skin=await sharp(source).metadata();
 for(let i=0;i<2;i++) layers.push({input:await sharp(source).extract({left:0,top:i*skin.height/2,width:skin.width,height:skin.height/2}).resize(96,102).png().toBuffer(),left:i*96,top:0});
 const metal=path.join(guide,'paper-grips.png');
 // Co-register the two approved gauntlet layers on the original arm canvas.
 for(let i=0;i<2;i++){
   const part=i?{left:0,top:422,width:31,height:30}:{left:0,top:215,width:114,height:104};
   const fg=await sharp(metal).extract(part).png().toBuffer();
   const canvas=await sharp({create:{width:300,height:450,channels:4,background:'#0000'}}).composite([{input:fg,left:i?72:8,top:i?215:152}]).png().toBuffer();
   const tile=await sharp(canvas).extract({left:66,top:210,width:39,height:39}).png().toBuffer();
   layers.push({input:tile,left:i*39,top:102});
 }
 for(const [index,outfit] of bodies.entries())for(let sex=0;sex<2;sex++)for(let side=0;side<2;side++){
   const frame=data.twoBodyMovement.dolls[outfit][sex],src=path.join(game,'art',frame.file);
   const raw=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   const owners=require(path.join(game,'src/painted_character_view.js')).decodeMaterials(data.bodyMaterials[frame.file]?.['0,0'],300*450);
   const alpha=(x,y)=>raw.data[(y*raw.info.width+x)*4+3];
   const top=wrists[outfit][sex][side],limb=rowGuide[outfit+'-'+sex+'-hands'].limbs[side];
   const first=limb.rows.find(row=>row[0]>=top);
   const cx=(first[1]+first[2]+1)/2, left=Math.round(cx)-26;
   const mask=Buffer.alloc(cellW*cellH*4);
   const limit=side?Math.min(...limb.rows.map(r=>r[1])):Math.max(...limb.rows.map(r=>r[2]));
   for(let y=top;y<=Math.min(limb.rows.at(-1)[0]+1,top+cellH-1);y++){
     const row=limb.rows.find(r=>r[0]===y)||(y<limb.rows[0][0]?limb.rows[0]:limb.rows.at(-1));
     // Include disconnected fingertips. Where fabric touches the hand, the registered
     // row and the sampled alpha valley delimit which side owns the seam.
     let edge=limit;
     for(let x=side?row[1]-1:row[2]+1;side?x>=limit-2:x<=limit+2;x+=side?-1:1){
       if(alpha(x,y)<23&&alpha(x+(side?-1:1),y)<23){let next=x;while(Math.abs(next-x)<6&&alpha(next,y)<23)next+=side?-1:1;
         if(side?next<=limit:next>=limit){edge=x;break;}}
     }
     if(outfit==='robe'&&y>=top+14)edge=side?Math.max(edge,sex?194:198):Math.min(edge,sex?107:105);
     for(let x=0;x<cellW;x++) if(owners?.[y*300+x+left]!==1 && (side?x+left>=edge:x+left<=edge))mask[(cellW*(y-top)+x)*4+3]=255;
   }
   const col=index,slot=sex*2+side;
   layers.push({input:await render(mask,cellW,cellH).png().toBuffer(),left:col*cellW,top:144+slot*cellH});
   spec.fits[[outfit,sex,side].join('-')]={wrist:[cx,top],width:first[2]-first[1]+1,erase:[left,top,col*cellW,144+slot*cellH]};
 }
 const armory=data.reviewedArmory, pixels=await sharp(path.join(game,'art',armory.file)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(const [id,entry] of Object.entries(armory.entries)){
   if(!/^w\d+$/.test(id))continue;
   const [x,y,w,h]=entry.rect,[u,v]=entry.paper.man.pivot, at=(xx,yy)=>pixels.data[((yy+y)*pixels.info.width+xx+x)*4+3];
   const points=[];for(let dy=-5;dy<=5;dy++){
     const yy=Math.round(v*h)+dy;let mid=Math.round(u*w);
     if(at(mid,yy)<100){let best=-1;for(let d=1;d<=8&&best<0;d++)for(const t of [mid-d,mid+d])if(t>=0&&t<w&&at(t,yy)>=100){best=t;break;}if(best<0)throw Error('Missing handle '+id);mid=best;}
     let l=mid,r=mid;while(l>0&&at(l-1,yy)>=100)l--;while(r<w-1&&at(r+1,yy)>=100)r++;
     points.push((l+r+1)/2);
   }
   const center=points.reduce((a,b)=>a+b)/points.length,slope=points.reduce((s,x,i)=>s+(i-5)*x,0)/110;
   spec.weapons[id]={pivot:[center/w,v],sourceAngle:Math.atan(slope),side:entry.kind==='bow'?1:0,cm:entry.length*100};
 }
 const target=path.join(game,'art',file),width=cellW*6,height=144+4*cellH;
 await sharp({create:{width,height,channels:4,background:'#0000'}}).composite(layers).webp({lossless:true,effort:6}).toFile(target);
 fs.writeFileSync(path.join(game,'src/artpaperhand.js'),'ArtData.paperHand = '+JSON.stringify(spec)+';\n');
 const manifest=path.join(root,'arttools/packed_manifest.json'),records=JSON.parse(read(manifest)),bytes=fs.readFileSync(target);
 const rec={path:'art/'+file,size:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),dimensions:[width,height]};
 const rest=records.filter(i=>i.path!==rec.path);rest.push(rec);rest.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 fs.writeFileSync(manifest,JSON.stringify(rest,null,2)+'\n');
}
main().catch(e=>{console.error(e);process.exitCode=1});
