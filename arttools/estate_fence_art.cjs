/* Pack the upright side bay and its terminal post from the selected painting. */
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const source=require('./estate_fence_source.json');
const [archive,sharpPath]=process.argv.slice(2);
if(!archive||!sharpPath)throw Error('Usage: node arttools/estate_fence_art.cjs <image archive> <sharp@0.34.5 module directory>');
const sharp=require(path.resolve(sharpPath));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifestPath=path.join(__dirname,'packed_manifest.json');

async function pack(){
  const input=fs.readFileSync(path.join(archive,source.file));
  if(hash(input)!==source.sha256)throw Error('Selected fence source hash differs');
  const assets=[];
  for(const [id,{crop,size:[width,height]}] of Object.entries(source.cuts)){
    const {data,info}=await sharp(input).extract(crop).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    for(let i=3;i<data.length;i+=4)if(data[i]<source.alphaFloor)data[i]=0;
    const sprite=sharp(data,{raw:info}).modulate(source.finish).resize(width,height,{fit:'fill'});
    const output=await sprite.webp({lossless:true}).toBuffer();
    const asset='art/estates/'+id+'.webp';
    fs.writeFileSync(path.join(__dirname,'../game',asset),output);
    assets.push({path:asset,sha256:hash(output),size:output.length,dimensions:[width,height]});
  }
  const replaced=new Set(assets.map(a=>a.path));
  const entries=JSON.parse(fs.readFileSync(manifestPath,'utf8')).filter(a=>!replaced.has(a.path)).concat(assets);
  entries.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  fs.writeFileSync(manifestPath,JSON.stringify(entries,null,2)+'\n');
}
pack().catch(error=>{console.error(error);process.exitCode=1;});
