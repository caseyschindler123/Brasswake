/* Run after game/npm ci with the directory containing the recorded original PNGs. */
const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('../game/node_modules/playwright');
const receipt=require('./roof_deposit_inputs.json');
const digest=data=>createHash('sha256').update(data).digest('hex');
const file='art/architecture/roof-deposits.webp';

async function pack(directory){
  const sources=await Promise.all(Object.entries(receipt.families).map(async ([family,record])=>{
    const bytes=await fs.readFile(path.join(directory,record.file));
    if(digest(bytes)!==record.sha256)throw Error('Unexpected generated source for '+family);
    return [family,'data:image/png;base64,'+bytes.toString('base64'),record.cells];
  }));
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    const {atlas,contact,dimensions}=await page.evaluate(async ({sources,size,columns})=>{
      const sheet=Object.assign(document.createElement('canvas'),{width:size*columns,height:size*sources.length});
      const result=sheet.getContext('2d');
      result.imageSmoothingQuality='high';
      const clamp=n=>Math.max(0,Math.min(1,n));
      const sourceFor=async data=>{
        const img=new Image();img.src=data;await img.decode();return img;
      };
      for(const [row,[family,data,cells]] of sources.entries()){
        const img=await sourceFor(data);
        for(const [column,index] of cells.entries()){
          const col=index%3,line=Math.floor(index/3);
          const x0=Math.round(col*img.width/3)+2,y0=Math.round(line*img.height/3)+2;
          const width=Math.round((col+1)*img.width/3)-x0-2,height=Math.round((line+1)*img.height/3)-y0-2;
          const cut=Object.assign(document.createElement('canvas'),{width,height});
          const ctx=cut.getContext('2d',{willReadFrequently:true});
          ctx.drawImage(img,x0,y0,width,height,0,0,width,height);
          const frame=ctx.getImageData(0,0,width,height),colors=frame.data;
          let left=width,top=height,right=0,bottom=0;
          for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i+=4){
            const [r,g,b,a]=colors.subarray(i,i+4);
            const tint=Math.max(r,g)-b;
            if(family==='moss'){
              // The generator retained a pale matte. Recover pigmented foliage
              // using its chroma, then remove white spill from the edge pixels.
              const leaf=clamp((tint-9)/67);
              const dark=clamp((212-Math.max(r,g,b))/94)*clamp((tint-9)/21);
              const cover=Math.max(leaf,dark);
              colors[i+3]=a*cover;
              if(cover>.06&&cover<.99)for(let n=0;n<3;n++){
                const value=(colors[i+n]-249*(1-cover))/cover;
                colors[i+n]=colors[i+n]*.54+value*.46;
              }
            }else{
              colors[i+3]=255*clamp((a-13)/234);
              if(family==='snow'&&a<174&&Math.max(r,g,b)-Math.min(r,g,b)>67)colors[i+3]*=.15;
              if(family==='reeds'&&y>height*.68&&b<107&&r>g*.97)
                colors[i+3]*=1-.76*clamp((y/height-.70)/.19);
            }
            if(colors[i+3]>=42){
              left=Math.min(left,x);right=Math.max(right,x+1);
              top=Math.min(top,y);bottom=Math.max(bottom,y+1);
            }
          }
          if(right-left<30||bottom-top<25)throw Error('Incomplete crop '+family+' '+index);
          left=Math.max(0,left-3);top=Math.max(0,top-3);
          right=Math.min(width,right+3);bottom=Math.min(height,bottom+3);
          ctx.putImageData(frame,0,0);
          const upright=family==='ivy'||family==='reeds';
          let anchor=(left+right)/2;
          if(upright){
            let sum=0,coverage=0;
            const band=Math.ceil((bottom-top)*.21),start=family==='ivy'?top:bottom-band;
            for(let y=start;y<start+band;y++)for(let x=left;x<right;x++){
              const weight=colors[(y*width+x)*4+3];
              coverage+=weight;sum+=x*weight;
            }
            if(coverage>0)anchor=sum/coverage;
          }
          const margin=4,w=right-left,h=bottom-top;
          const scale=Math.min((size/2-margin)/Math.max(anchor-left,right-anchor),(size-2*margin)/h);
          const dx=column*size+size/2-(anchor-left)*scale;
          const dy=row*size+(family==='ivy'?margin:family==='reeds'?size-margin-h*scale:(size-h*scale)/2);
          result.drawImage(cut,left,top,w,h,dx,dy,w*scale,h*scale);
        }
      }
      const contact=Object.assign(document.createElement('canvas'),{width:sheet.width*2,height:sheet.height*2});
      const preview=contact.getContext('2d');
      preview.fillStyle='#535450';preview.fillRect(0,0,contact.width,contact.height);
      preview.drawImage(sheet,0,0,contact.width,contact.height);
      return {atlas:sheet.toDataURL('image/webp',.91),contact:contact.toDataURL('image/png'),
        dimensions:[sheet.width,sheet.height]};
    },{sources,size:receipt.size,columns:receipt.columns});
    if(!atlas.startsWith('data:image/webp;'))throw Error('The browser did not encode WebP');
    const bytes=Buffer.from(atlas.split(',')[1],'base64');
    if(bytes.length>150*1024)throw Error('Roof deposit atlas exceeds 150 KiB');
    const manifestPath=path.join(__dirname,'packed_manifest.json');
    const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8')).filter(entry=>entry.path!==file);
    const after=manifest.findIndex(entry=>entry.path==='art/architecture/region-8.webp');
    if(after<0)throw Error('Regional architecture entries moved');
    manifest.splice(after+1,0,{path:file,size:bytes.length,sha256:digest(bytes),dimensions});
    await fs.writeFile(path.join(__dirname,'../game',file),bytes);
    await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
    if(process.argv[3])await fs.writeFile(process.argv[3],Buffer.from(contact.split(',')[1],'base64'));
    console.log(dimensions.join(' x ')+' roof deposits atlas: '+bytes.length+' bytes, '+digest(bytes));
  }finally{await browser.close();}
}

pack(process.argv[2]).catch(err=>{console.error(err);process.exitCode=1;});
