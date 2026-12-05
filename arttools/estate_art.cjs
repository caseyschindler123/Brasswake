/* Regenerate the packed estate yard fixtures from the recorded ImageGen sources. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname,'..');
const [sourceDir,sharpDir] = process.argv.slice(2);
if (!sourceDir || !sharpDir) throw new Error('Usage: node arttools/estate_art.cjs <source dir> <sharp@0.34.5 module dir>');
const sharp = require(path.resolve(sharpDir));
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const output = path.join(root,'game/art/estates');
const manifestPath = path.join(__dirname,'packed_manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath,'utf8'));
const sources = require('./estate_art_inputs.json');
const fixtures = ['fence-kit','stable-kit','tilled-soil'];
const assets = [];
fs.mkdirSync(output,{recursive:true});

async function pack(id, source) {
  const input=fs.readFileSync(path.join(sourceDir,source.file));
  if(hash(input)!==source.sha256)throw Error('Recorded fixture source changed: '+id);
  let sprite=sharp(input);
  const size=await sprite.metadata();
  if(source.crop)sprite=sprite.extract(source.crop);
  else if(size.hasAlpha) {
    const alpha=await sharp(input).extractChannel(3).raw().toBuffer();
    let left=size.width,top=size.height,right=-1,bottom=-1;
    for(let y=0;y<size.height;y++)for(let x=0;x<size.width;x++){
      if(alpha[y*size.width+x]<56)continue;
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
    if(right<left||bottom<top)throw new Error('Empty sprite '+id);
    sprite=sprite.extract({left,top,width:right-left+1,height:bottom-top+1});
  }
  const options={width:source.width||512,withoutEnlargement:true};
  const {data,info}=await sprite.resize(options).webp({quality:88,alphaQuality:100}).toBuffer({resolveWithObject:true});
  fs.writeFileSync(path.join(output,id+'.webp'),data);
  assets.push({path:'art/estates/'+id+'.webp',sha256:hash(data),size:data.length,dimensions:[info.width,info.height]});
}

(async ()=>{
  for(const id of fixtures)await pack(id,sources[id]);
  const replaced = new Set(assets.map(asset=>asset.path));
  const all=manifest.filter(entry=>!replaced.has(entry.path)).concat(assets);
  all.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  fs.writeFileSync(manifestPath,JSON.stringify(all,null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
