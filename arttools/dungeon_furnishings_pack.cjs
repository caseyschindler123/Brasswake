/* Replay the built-in transparent sprite sheets from the archived originals. */
const fs=require('node:fs/promises'),path=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('../game/node_modules/playwright');
const sources=require('./dungeon_furnishings_inputs.json');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

async function pack(directory) {
  const inputs=await Promise.all(Object.entries(sources).map(async ([key,{source,sha256,regions}])=>{
    const bytes=await fs.readFile(path.join(directory,source));
    if(hash(bytes)!==sha256)throw Error('Unexpected artwork source '+source);
    return {key,regions,url:'data:image/png;base64,'+bytes.toString('base64')};
  }));
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    const output=await page.evaluate(async inputs=>{
      const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
      function trim(image,sx,sy,width,height){
        const cut=canvas(width,height),g=cut.getContext('2d',{willReadFrequently:true});
        g.drawImage(image,sx,sy,width,height,0,0,width,height);
        const rgba=g.getImageData(0,0,width,height),p=rgba.data;
        const alpha=index=>p[4*index+3]||0;
        // Remove isolated alpha debris and neon key-color fringe, then
        // retain the continuous cutout with a one-pixel antialias fringe.
        for(let i=0;i<width*height;i++){
          const j=i*4,r=p[j],g=p[j+1],b=p[j+2];
          if(g<72&&((r>175&&r-b>90)||(b>195&&b-r>95))&&
            [i-1,i+1,i-width,i+width].some(n=>alpha(n)<70))p[j+3]=0;
        }
        const seen=new Uint8Array(width*height);
        let largest=[];
        const neighbors=i=>[i%width?i-1:-1,i%width<width-1?i+1:-1,i-width,i+width];
        for(let i=0;i<seen.length;i++){
          if(seen[i]||alpha(i)<73)continue;
          const cluster=[i];seen[i]=1;
          for(const current of cluster)for(const next of neighbors(current)){
            if(!seen[next]&&alpha(next)>=73){seen[next]=1;cluster.push(next);}
          }
          if(cluster.length>largest.length)largest=cluster;
        }
        if(largest.length<1000)throw Error('No complete silhouette in crop');
        const keep=new Uint8Array(seen.length);
        let minX=width,minY=height,maxX=0,maxY=0;
        for(const i of largest){
          keep[i]=1;
          for(const n of neighbors(i))if(alpha(n)>0)keep[n]=1;
          const x=i%width,y=Math.floor(i/width);
          minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
        }
        for(let i=0;i<keep.length;i++)if(!keep[i])p[i*4+3]=0;
        g.putImageData(rgba,0,0);
        return [cut,minX,minY,maxX-minX+1,maxY-minY+1];
      }
      const result=[];
      for(const {key,regions,url} of inputs){
        const image=new Image();image.src=url;await image.decode();
        const standalone=key==='bolt',columns=standalone?1:4,rows=standalone?1:2;
        for(const [col,region] of regions.entries()){
          const tile=160,height=standalone?116:176,c=canvas(tile*rows,height),g=c.getContext('2d');
          g.imageSmoothingQuality='high';
          for(let row=0;row<rows;row++){
            const x=Math.floor(image.width*col/columns),y=Math.floor(image.height*row/rows);
            const crop=trim(image,x,y,Math.floor(image.width*(col+1)/columns)-x,
              Math.floor(image.height*(row+1)/rows)-y);
            const scale=Math.min(150/crop[3],(height-8)/crop[4]);
            const w=Math.round(crop[3]*scale),h=Math.round(crop[4]*scale);
            g.drawImage(...crop,row*tile+Math.floor((tile-w)/2),height-h-3,w,h);
          }
          result.push({
            part:region+(standalone?'-bolt':'-vault'),dimensions:[c.width,c.height],
            data:c.toDataURL('image/webp',.91).split(',')[1]
          });
        }
      }
      return result;
    },inputs);
    const manifestFile=path.join(__dirname,'packed_manifest.json');
    const manifest=JSON.parse(await fs.readFile(manifestFile,'utf8'));
    for(const {part,dimensions,data} of output){
      const file='art/dun/diagonal/'+part+'.webp',bytes=Buffer.from(data,'base64');
      await fs.writeFile(path.join(__dirname,'../game',file),bytes);
      const entry={path:file,size:bytes.length,sha256:hash(bytes),dimensions};
      const existing=manifest.findIndex(item=>item.path===file);
      const before=manifest.findIndex(item=>item.path==='art/dun/diagonal/'+part.split('-')[0]+'-wall.webp');
      manifest.splice(existing<0?before:existing,existing<0?0:1,entry);
    }
    await fs.writeFile(manifestFile,JSON.stringify(manifest,null,2)+'\n');
  } finally {await browser.close();}
}
pack(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
