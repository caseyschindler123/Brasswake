/* Pack the archived ImageGen originals after installing the game's Chromium test browser. */
const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('../game/node_modules/playwright');
const receipt=require('./town_catalog_scenery_inputs.json');
const digest=data=>createHash('sha256').update(data).digest('hex');
const asset='art/landscape/catalog-scenery.webp';

async function pack(archive,previewPath){
  const sources=await Promise.all(receipt.sources.map(async source=>{
    const bytes=await fs.readFile(path.join(archive,source.file));
    if(digest(bytes)!==source.sha256)throw Error('Unexpected art source '+source.file);
    return {...source,data:'data:image/png;base64,'+bytes.toString('base64')};
  }));
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    const result=await page.evaluate(async sources=>{
      const canvas=document.createElement('canvas');
      const width=200,height=184,ax=100,ay=172;
      canvas.width=width*3;canvas.height=height*2;
      const g=canvas.getContext('2d');g.imageSmoothingQuality='high';
      let index=0;
      for(const {data,grid=1,shapes} of sources){
        const original=new Image();original.src=data;await original.decode();
        for(const [key,cell,limitH,limitW] of shapes){
          const col=cell%grid,row=Math.floor(cell/grid);
          const left=Math.floor(col*original.width/grid),top=Math.floor(row*original.height/grid);
          const w=Math.floor((col+1)*original.width/grid)-left,h=Math.floor((row+1)*original.height/grid)-top;
          const crop=document.createElement('canvas');crop.width=w;crop.height=h;
          const ctx=crop.getContext('2d',{willReadFrequently:true});
          ctx.drawImage(original,left,top,w,h,0,0,w,h);
          const pixels=ctx.getImageData(0,0,w,h),rgba=pixels.data;
          let x0=w,y0=h,x1=0,y1=0;
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const k=(y*w+x)*4,a=rgba[k+3];
            if(a<25){rgba[k+3]=0;continue;}
            if(a<160){
              const mean=(rgba[k]+rgba[k+1]+rgba[k+2])/3;
              for(let channel=0;channel<3;channel++)rgba[k+channel]=(rgba[k+channel]+2*mean)/3;
            }
            if(a<65)continue;
            x0=Math.min(x0,x);x1=Math.max(x1,x+1);y0=Math.min(y0,y);y1=Math.max(y1,y+1);
          }
          if(x1-x0<25||y1-y0<25)throw Error('Empty scenery cell '+key);
          ctx.putImageData(pixels,0,0);
          let foot=0,mass=0;
          const band=Math.max(6,Math.ceil((y1-y0)*.11));
          for(let y=y1-band;y<y1;y++)for(let x=x0;x<x1;x++){
            const alpha=rgba[(y*w+x)*4+3];
            if(alpha<145)continue;
            foot+=x*alpha;mass+=alpha;
          }
          if(!mass)throw Error('Missing ground contact for '+key);
          foot/=mass;
          const step=Math.min(limitH/(y1-y0),limitW/(x1-x0),95/Math.max(foot-x0,x1-foot));
          g.drawImage(crop,x0,y0,x1-x0,y1-y0,(index%3)*width+ax-(foot-x0)*step,
            Math.floor(index/3)*height+ay-(y1-y0)*step,(x1-x0)*step,(y1-y0)*step);
          index++;
        }
      }
      const preview=document.createElement('canvas');preview.width=canvas.width;preview.height=canvas.height;
      const show=preview.getContext('2d');
      show.fillStyle='#555b5d';show.fillRect(0,0,preview.width,preview.height);show.drawImage(canvas,0,0);
      return {atlas:canvas.toDataURL('image/webp',.89),preview:preview.toDataURL('image/png'),
        dimensions:[canvas.width,canvas.height]};
    },sources);
    const fromURL=value=>Buffer.from(value.split(',')[1],'base64');
    if(!result.atlas.startsWith('data:image/webp;'))throw Error('Missing WebP encoder');
    const bytes=fromURL(result.atlas);
    if(bytes.length>125*1024)throw Error('Scenery atlas exceeds 125 KiB');
    const manifestPath=path.join(__dirname,'packed_manifest.json');
    const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8')).filter(entry=>entry.path!==asset);
    const after=manifest.findIndex(entry=>entry.path==='art/landscape/region-8.webp');
    if(after<0)throw Error('Landscape art manifest anchor is missing');
    manifest.splice(after+1,0,{path:asset,size:bytes.length,sha256:digest(bytes),dimensions:result.dimensions});
    await fs.writeFile(path.join(__dirname,'../game',asset),bytes);
    await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
    if(previewPath)await fs.writeFile(previewPath,fromURL(result.preview));
    console.log(result.dimensions.join(' × ')+' scenery atlas, '+bytes.length+' bytes, '+digest(bytes));
  }finally {
    await browser.close();
  }
}
pack(process.argv[2],process.argv[3]).catch(error=>{console.error(error);process.exitCode=1;});
