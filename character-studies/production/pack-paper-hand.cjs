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
// Reconstruct the skin or glove behind the removed dowel. The measured arc is the
// upper edge of the web; the existing thumb and nails stay in front of the item.
function restoreWeb(palm, front, width, left, right, top, sag, bottom) {
  const original=Buffer.from(palm);
  const alpha=(x,y)=>original[(y*width+x)*4+3];
  for(let y=top;y<=bottom;y++){
    let near=left,far=right;
    while(near<right && alpha(near+1,y)>=150)near++;
    while(far>near && alpha(far,y)<150)far--;
    while(far>near && alpha(far-1,y)>=150)far--;
    if(far<=near+1)continue;
    for(let x=near+1;x<far;x++){
      const t=(x-near)/(far-near);
      const coverage=Math.min(1,Math.max(0,y-top-sag*4*t*(1-t)+.5));
      if(!coverage)continue;
      const i=(y*width+x)*4;
      const inset=Math.max(1,Math.round((right-left)*.09));
      const a=(y*width+Math.max(left-inset,near-inset))*4,b=(y*width+Math.min(right,far+inset))*4;
      for(let c=0;c<3;c++)palm[i+c]=Math.round((original[a+c]*(1-t)+original[b+c]*t)*(1-.12*4*t*(1-t)));
      palm[i+3]=Math.max(palm[i+3],Math.round(255*coverage));
    }
    // Preserve the entire curved thumb edge where it crosses the handle.
    for(let x=far;x<=right;x++){
      const i=(y*width+x)*4;
      if(original[i+3]>front[i+3])original.copy(front,i,i,i+4);
    }
    // The fleshy base at the thumb side rolls in front of the shaft. Feather its
    // inside edge into the existing pad, leaving the rest of the web behind it.
    const wrap=Math.min((right-left)*.24,(y-top)*.90);
    for(let x=Math.max(near+1,Math.floor(far-wrap));x<far;x++){
      const i=(y*width+x)*4;
      const cover=Math.min(1,Math.max(0,x-(far-wrap)));
      if(cover*palm[i+3]>front[i+3]){
        palm.copy(front,i,i,i+3);
        front[i+3]=Math.round(cover*palm[i+3]);
      }
    }
  }
}
// Carry the painted thumb pad across the near edge of the handle at doll scale.
// The original wrist, outside thumb joint and three lower fingers are fixed.
function wrapThumb(layer,width) {
  const source=Buffer.from(layer);
  for(let y=49;y<110;y++)for(let x=96;x<171;x++){
    const reach=12*Math.sin(Math.PI*(y-49)/61)**2*Math.sin(Math.PI*(x-96)/75)**2;
    const srcX=x+reach, mix=srcX%1, dst=(y*width+x)*4, i=(y*width+Math.floor(srcX))*4;
    const a=source[i+3]*(1-mix),b=source[i+7]*mix;
    for(let c=0;c<3;c++)layer[dst+c]=a+b?Math.round((source[i+c]*a+source[i+4+c]*b)/(a+b)):0;
    layer[dst+3]=Math.round(a+b);
  }
}
async function main(){
 const layers=[], source=path.join(guide,'paper-grip-bare.png');
 // A large segmentation master retains subpixel coverage at each differently sized wrist.
 const skin=await sharp(source).metadata();
 const skinLayers=[];
 for(let i=0;i<2;i++)skinLayers.push(await sharp(source).extract({left:0,top:i*skin.height/2,width:skin.width,height:skin.height/2}).ensureAlpha().raw().toBuffer());
 restoreWeb(...skinLayers,skin.width,96,172,51,6,77);
 for(const layer of skinLayers)wrapThumb(layer,skin.width);
 for(const [i,pixels] of skinLayers.entries())layers.push({input:await render(pixels,skin.width,skin.height/2).resize(96,102).png().toBuffer(),left:i*96,top:0});
 const metal=path.join(guide,'paper-grips.png');
 // Co-register the two approved gauntlet layers on the original arm canvas.
 const steelLayers=[];
 for(let i=0;i<2;i++){
   const part=i?{left:0,top:422,width:31,height:30}:{left:0,top:215,width:114,height:104};
   const fg=await sharp(metal).extract(part).png().toBuffer();
   const canvas=await sharp({create:{width:300,height:450,channels:4,background:'#0000'}}).composite([{input:fg,left:i?72:8,top:i?215:152}]).png().toBuffer();
   steelLayers.push(await sharp(canvas).extract({left:66,top:210,width:39,height:39}).ensureAlpha().raw().toBuffer());
 }
 restoreWeb(...steelLayers,39,22,32,5,1,9);
 for(const [i,pixels] of steelLayers.entries())layers.push({input:await render(pixels,39,39).png().toBuffer(),left:i*39,top:102});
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
   const center=points.sort((a,b)=>a-b)[5];
   spec.weapons[id]={pivot:[center/w,v],side:entry.kind==='bow'?1:0,cm:entry.length*100};
 }
 const target=path.join(game,'art',file),width=cellW*6,height=144+4*cellH;
 await sharp({create:{width,height,channels:4,background:'#0000'}}).composite(layers).webp({lossless:true,effort:6}).toFile(target);
 // The old dowel cutout left 20 open skin samples and one open plate sample
 // across these two painted thumb roots. Check the decoded production pixels.
 const packed=await sharp(target).ensureAlpha().raw().toBuffer();
 for(const [left,right,y] of [[50,81,32],[23,30,109]]){
   for(let x=left;x<=right;x++)if(packed[(y*width+x)*4+3]<180)throw Error('Open thumb web at '+x+','+y);
 }
 fs.writeFileSync(path.join(game,'src/artpaperhand.js'),'ArtData.paperHand = '+JSON.stringify(spec)+';\n');
 const manifest=path.join(root,'arttools/packed_manifest.json'),records=JSON.parse(read(manifest)),bytes=fs.readFileSync(target);
 const rec={path:'art/'+file,size:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),dimensions:[width,height]};
 const rest=records.filter(i=>i.path!==rec.path);rest.push(rec);rest.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 fs.writeFileSync(manifest,JSON.stringify(rest,null,2)+'\n');
}
main().catch(e=>{console.error(e);process.exitCode=1});
