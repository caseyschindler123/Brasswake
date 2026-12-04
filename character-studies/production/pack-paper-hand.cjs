/* Native frontal doll registration. Rebuild with Node and a directory containing Sharp. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sharp=require(require.resolve('sharp',{paths:[process.argv[2]||__dirname]}));
const root=path.resolve(__dirname,'../..'),game=path.join(root,'game');
const read=file=>fs.readFileSync(file,'utf8'),data={};
for(const name of ['artpaintedtwo','artreviewedarmory'])new Function('ArtData',read(path.join(game,'src',name+'.js')))(data);
const outfits=['tunic','robe','leather','mail','plate','knight'];
const file='painted-two-body/held-hands.webp',spec={file,fits:{},weapons:{}};
const guide=path.join(__dirname,'guides/equipped-arm/raised-arms.png');
const tile=[82,104],eraseSize=[91,163],cutTop=108;
const targets={
 'tunic-0':{join:[92,134,116,148],edge:[[130,117],[147,117],[158,115],[180,110],[210,109],[245,108],[260,108]]},
 'tunic-1':{join:[103,146,122,155],edge:[[140,124],[155,124],[180,116],[215,109],[250,110],[264,109]]},
 'leather-0':{join:[91,136,118,145],edge:[[123,119],[145,118],[161,117],[176,112],[201,106],[238,108],[260,109]]},
 'leather-1':{join:[102,146,123,153],edge:[[130,125],[149,123],[172,119],[187,115],[214,106],[250,108],[264,108]]},
 'robe-0':{join:[91,137,117,147],edge:[[131,119],[148,118],[165,117],[182,112],[220,109],[243,107],[254,105],[259,104]]},
 'robe-1':{join:[104,148,123,158],edge:[[145,125],[160,124],[183,118],[207,112],[237,109],[252,108],[263,107]]},
 'plate-0':{join:[92,129,119,134],edge:[[124,124],[138,122],[156,121],[174,115],[203,108],[229,110],[251,110],[259,109]]},
 'plate-1':{join:[103,137,126,140],edge:[[131,129],[145,127],[163,123],[182,118],[208,110],[245,110],[262,109]]}
};
const lerp=(a,b,t)=>a+(b-a)*t,clamp=v=>Math.max(0,Math.min(1,v));
function rowAt(rows,y){for(let i=1;i<rows.length;i++){if(y<=rows[i][0])return lerp(rows[i-1][1],rows[i][1],clamp((y-rows[i-1][0])/(rows[i][0]-rows[i-1][0])))}return rows.at(-1)[1]}

async function main(){
 const layers=[{input:guide,left:0,top:0}];
 for(const [index,n] of outfits.entries())for(const sex of [0,1]){
  const column=(index*2+sex)*tile[0],color=[column,0,...tile],mask=[column,104,...tile];
  const frame=data.twoBodyMovement.dolls[n][sex];
  const original=await sharp(path.join(game,'art',frame.file)).extract({left:0,top:0,width:300,height:450}).ensureAlpha().raw().toBuffer();
  const sum=Math.round(frame.palms[0][0]+frame.palms[1][0]);
  const cfg=targets[(n==='mail'?'leather':n==='knight'?'plate':n)+'-'+sex];
  const [x0,y0,x1,y1]=cfg.join,low=(sex?153:145)+(['plate','knight'].includes(n)?-8:n==='leather'?-5:1);
  for(const side of [0,1]){
   const eraseX=side?sum-151:60,left=side?sum-152:70;
   const [w,h]=eraseSize,atlasX=index*w,atlasY=416+(sex*2+side)*h;
   const buffer=Buffer.alloc(w*h*4);
   for(let j=0;j<h;j++){
    const py=cutTop+j,limit=rowAt(cfg.edge,py+.5);
    // Find the actual torso boundary separately on each side of the body.
    let bodyEdge=136;
    while(bodyEdge>70){const x=side?sum-bodyEdge:bodyEdge-1;if(original[(py*300+x)*4+3]<=1)break;bodyEdge--;}
    let edge=bodyEdge>=limit-1?bodyEdge:limit;
    if(n==='robe'&&py>=(sex?245:239)&&py<=(sex?263:261))edge=sex?lerp(110,107,(py-244)/19):lerp(108,105,(py-238)/23);
    for(let i=0;i<w;i++){const nx=side?sum-(eraseX+i+.5):eraseX+i+.5;
     const join=lerp(y0,y1,clamp((nx-x0)/(x1-x0)));
     const fade=clamp((py+.5-low+6)/7);const shoulder=fade*fade*(3-2*fade);
     buffer[(j*w+i)*4+3]=Math.round(255*shoulder*clamp((py+.5-join-4)/3)*clamp(edge-nx+.7));}
   }
   layers.push({input:await sharp(buffer,{raw:{width:w,height:h,channels:4}}).png().toBuffer(),left:atlasX,top:atlasY});
   const gx=sex?131.7:129.9,gy=sex?191.3:188.1;
   spec.fits[[n,sex,side].join('-')]={color,mask,bare:[column,208,...tile],plate:[column,312,...tile],at:[left,113],mirror:!!side,
    grip:[side?sum-gx:gx,gy],erase:[eraseX,cutTop,atlasX,atlasY,w,h]};
  }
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

 const width=984,height=416+eraseSize[1]*4,target=path.join(game,'art',file);
 await sharp({create:{width,height,channels:4,background:'#0000'}}).composite(layers).webp({lossless:true,effort:6}).toFile(target);
fs.writeFileSync(path.join(game,'src/artpaperhand.js'),'ArtData.paperHand = '+JSON.stringify(spec)+';\n');
 const manifest=path.join(root,'arttools/packed_manifest.json'),records=JSON.parse(read(manifest)),bytes=fs.readFileSync(target);
 const rec={path:'art/'+file,size:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),dimensions:[width,height]};
 const rest=records.filter(i=>i.path!==rec.path);rest.push(rec);rest.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 fs.writeFileSync(manifest,JSON.stringify(rest,null,2)+'\n');
}
main().catch(e=>{console.error(e);process.exitCode=1});
