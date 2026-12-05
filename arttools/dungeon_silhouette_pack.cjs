/* Pack the archived transparent source. Run from the repo with Node. */
const fs=require('node:fs/promises'),path=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('../game/node_modules/playwright');
const input=require('./dungeon_silhouette_inputs.json');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

async function pack(directory) {
  const bytes=await fs.readFile(path.join(directory,input.source));
  if(digest(bytes)!==input.sha256)throw Error('The silhouette sheet does not match its receipt');
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    const atlases=await page.evaluate(async ({url,rows})=>{
      const image=new Image();image.src=url;await image.decode();
      function sprite(cut) {
        const [,,width,height]=cut,canvas=document.createElement('canvas');
        canvas.width=width;canvas.height=height;
        const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(image,...cut,0,0,width,height);
        const rgba=g.getImageData(0,0,width,height),{data}=rgba;
        const alpha=index=>data[index*4+3]||0;
        let x0=width,y0=height,x1=0,y1=0;
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          const i=y*width+x,j=i*4;
          const [red,green,blue]=[data[j],data[j+1],data[j+2]];
          // Clear the sheet's saturated red/magenta key fringe along cut edges.
          if(red>150&&green<65&&(red-blue>105||blue-green>100)&&
            [i-1,i+1,i-width,i+width].some(n=>alpha(n)<60))data[j+3]=0;
          if(data[j+3]<50)continue;
          x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
        }
        if(x0>x1||y0>y1)throw Error('Missing sprite in measured crop');
        g.putImageData(rgba,0,0);
        return [canvas,x0,y0,x1-x0+1,y1-y0+1];
      }
      return Object.entries(rows).map(([region,cuts])=>{
        const canvas=document.createElement('canvas');canvas.width=480;canvas.height=128;
        const g=canvas.getContext('2d');g.imageSmoothingQuality='high';
        cuts.forEach((cut,i)=>{
          const [spriteImage,x,y,w,h]=sprite(cut),scale=Math.min(152/w,116/h);
          const width=Math.round(w*scale),height=Math.round(h*scale);
          g.drawImage(spriteImage,x,y,w,h,160*i+Math.floor((160-width)/2),125-height,width,height);
        });
        return {region,dims:[canvas.width,canvas.height],data:canvas.toDataURL('image/webp',.92).split(',')[1]};
      });
    },{url:'data:image/png;base64,'+bytes.toString('base64'),rows:input.rows});
    const manifestFile=path.join(__dirname,'packed_manifest.json');
    const manifest=JSON.parse(await fs.readFile(manifestFile,'utf8'));
    for(const {region,dims,data} of atlases){
      const file='art/dun/diagonal/'+region+'-silhouette.webp',atlas=Buffer.from(data,'base64');
      await fs.writeFile(path.join(__dirname,'../game',file),atlas);
      const entry={path:file,size:atlas.length,sha256:digest(atlas),dimensions:dims};
      const existing=manifest.findIndex(item=>item.path===file);
      const after=manifest.findIndex(item=>item.path==='art/dun/diagonal/'+region+'-landmark.webp')+1;
      manifest.splice(existing<0?after:existing,existing<0?0:1,entry);
    }
    await fs.writeFile(manifestFile,JSON.stringify(manifest,null,2)+'\n');
  } finally { await browser.close(); }
}
pack(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
