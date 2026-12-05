/* Replay measured crops from the archived built-in source sheets.
   Usage: node arttools/dungeon_diagonal_art.cjs <source directory> */
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('../game/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

async function pack(sourceDirectory) {
  const receiptPath=path.join(__dirname,'dungeon_diagonal_inputs.json');
  const input=JSON.parse(await fs.readFile(receiptPath,'utf8'));
  const manifestPath=path.join(__dirname,'packed_manifest.json');
  const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8')).filter(entry=>!entry.path.startsWith('art/dun/diagonal/'));
  await fs.mkdir(path.join(root,'game/art/dun/diagonal'),{recursive:true});
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    for(const [region,record] of Object.entries(input)){
      const source=await fs.readFile(path.join(sourceDirectory,record.source));
      if(record.sha256&&record.sha256!==hash(source))throw Error('Source changed: '+record.source);
      record.sha256=hash(source);
      const entries=await page.evaluate(async ({src,cuts})=>{
        const sheet=new Image();sheet.src=src;await sheet.decode();
        return Object.entries(cuts).map(([part,cut])=>{
          const [x,y,w,h]=cut,limit=part==='landmark'?352:part==='fixture'?144:320;
          const scale=limit/Math.max(w,h), c=document.createElement('canvas');
          c.width=Math.round(w*scale);c.height=Math.round(h*scale);
          const g=c.getContext('2d');g.imageSmoothingQuality='high';
          g.drawImage(sheet,x,y,w,h,0,0,c.width,c.height);
          return {part,dims:[c.width,c.height],data:c.toDataURL('image/webp',.89).split(',')[1]};
        });
      },{src:'data:image/png;base64,'+source.toString('base64'),cuts:record.cuts});
      for(const {part,dims,data} of entries){
        const file='art/dun/diagonal/'+(record.region||region)+'-'+part+'.webp',buffer=Buffer.from(data,'base64');
        await fs.writeFile(path.join(root,'game',file),buffer);
        manifest.push({path:file,size:buffer.length,sha256:hash(buffer),dimensions:dims});
      }
    }
  } finally { await browser.close(); }
  manifest.sort((a,b)=>a.path.localeCompare(b.path,'en',{caseFirst:'upper'}));
  const previous=JSON.parse(await fs.readFile(manifestPath,'utf8'));
  const newEntries=manifest.filter(entry=>entry.path.startsWith('art/dun/diagonal/'));
  const unchanged=previous.filter(entry=>!entry.path.startsWith('art/dun/diagonal/'));
  const first=unchanged.findIndex(entry=>entry.path.startsWith('art/dun/'));
  unchanged.splice(first,0,...newEntries);
  await fs.writeFile(manifestPath,JSON.stringify(unchanged,null,2)+'\n');
  await fs.writeFile(receiptPath,JSON.stringify(input,null,2)+'\n');
}

pack(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
