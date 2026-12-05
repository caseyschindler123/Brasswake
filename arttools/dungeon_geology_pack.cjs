/* Crop the original regional geology sheet. Run after game/npm ci. */
const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {chromium} = require('../game/node_modules/playwright');
const {sources, materials} = require('./dungeon_geology_inputs.json');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

async function pack(directory) {
  const inputs=await Promise.all(Object.entries(sources).map(async ([key,{source,sha256}])=>{
    const bytes=await fs.readFile(path.join(directory,source));
    if(digest(bytes)!==sha256)throw Error('Unexpected geology source: '+source);
    return [key,'data:image/png;base64,'+bytes.toString('base64')];
  }));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const entries = await page.evaluate(async ({inputs,materials})=>{
      const sheets=new Map(await Promise.all(inputs.map(async ([key,source])=>{
        const image=new Image();image.src=source;await image.decode();return [key,image];
      })));
      return Object.entries(materials).map(([name,{source,crops}])=>{
        const sheet=sheets.get(source);
        const canvas=document.createElement('canvas');
        canvas.width=960;
        canvas.height=320;
        const ctx=canvas.getContext('2d');
        const overlap=crops.length>1?96:0;
        const stripWidth=(canvas.width+overlap*(crops.length-1))/crops.length;
        crops.forEach((crop,i)=>{
          const strip=document.createElement('canvas');strip.width=Math.ceil(stripWidth);strip.height=canvas.height;
          const surface=strip.getContext('2d');surface.imageSmoothingQuality='high';
          surface.drawImage(sheet,...crop,0,0,stripWidth,strip.height);
          if(i){
            const join=surface.createLinearGradient(0,0,overlap,0);
            join.addColorStop(0,'transparent');join.addColorStop(1,'black');
            surface.globalCompositeOperation='destination-in';surface.fillStyle=join;
            surface.fillRect(0,0,strip.width,strip.height);
          }
          ctx.drawImage(strip,i*(stripWidth-overlap),0);
        });
        // Feather to a half-period phase at each border. Opposite
        // boundaries then sample the same uninterrupted original pixels.
        const {width,height}=canvas;
        const image=ctx.getImageData(0,0,width,height), pixels=new Uint8ClampedArray(image.data);
        const feather=(n,length)=>{
          const t=Math.min(1,Math.min(n,length-1-n)/(length*.18));
          return t*t*(3-2*t);
        };
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          const u=feather(x,width),v=feather(y,height);
          const bx=(x+width/2)%width,by=(y+height/2)%height;
          const a=(y*width+x)*4,b=(y*width+bx)*4,c=(by*width+x)*4,d=(by*width+bx)*4;
          for(let channel=0;channel<3;channel++)
            image.data[a+channel]=v*(u*pixels[a+channel]+(1-u)*pixels[b+channel])+
              (1-v)*(u*pixels[c+channel]+(1-u)*pixels[d+channel]);
        }
        ctx.putImageData(image,0,0);
        return {name,data:canvas.toDataURL('image/webp',.89).split(',')[1],dimensions:[canvas.width,canvas.height]};
      });
    },{inputs,materials});
    const manifestPath=path.join(__dirname,'packed_manifest.json');
    const paths=new Set(Object.keys(materials).map(name=>'art/dun/diagonal/'+name+'.webp'));
    const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8')).filter(item=>!paths.has(item.path));
    for(const {name,data,dimensions} of entries){
      const region=name.split('-')[0],bytes=Buffer.from(data,'base64'),file='art/dun/diagonal/'+name+'.webp';
      await fs.writeFile(path.join(__dirname,'../game',file),bytes);
      const before=manifest.findIndex(item=>item.path==='art/dun/diagonal/'+region+'-landmark.webp');
      if(before<0)throw Error('Missing regional landmark '+region);
      manifest.splice(before,0,{path:file,size:bytes.length,sha256:digest(bytes),dimensions});
    }
    await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  }finally {
    await browser.close();
  }
}

pack(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
