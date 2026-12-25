// Offline atlas packing only. Pass the read-only folder of original sheets.
// Requires sharp 0.34.5 on NODE_PATH. Keep raw inputs outside the repository.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const sharp = require('sharp');
const sources = require('./creature_sketches.json');
// Sketches also cover species whose encounters are not enabled yet.
const ids = new Set(Object.keys(require('../game/src/wilderness_species').species));
const dst = path.resolve(__dirname, '../game/art/creature-sketches');
async function pack(root) {
  const outputs = new Map();
  for (const sheet of sources.sheets) {
    const bytes = fs.readFileSync(path.join(root,sheet.file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),sheet.sha256,sheet.file);
    const {width,height} = await sharp(bytes).metadata();
    for (const [id,box] of Object.entries(sheet.cells)) {
      assert.ok(ids.has(id)&&!outputs.has(id),id);
      const [left,top,right,bottom] = box;
      assert.ok(left>=0&&top>=0&&right<=width&&bottom<=height&&right>left&&bottom>top,id);
      const plate = await sharp(bytes).extract({left,top,width:right-left,height:bottom-top})
        .resize(432,432,{fit:'contain',background:'#fff'}).webp({quality:93,effort:5}).toBuffer();
      outputs.set(id,plate);
    }
  }
  assert.deepEqual(new Set(outputs.keys()),ids);
  // Extend the packed manifest only for new, independently hashed studies.
  // An existing baseline may never silently change on a fresh machine.
  const file=path.join(__dirname,'packed_manifest.json');
  const manifest=JSON.parse(fs.readFileSync(file,'utf8'));
  const existing=new Map(manifest.map(entry=>[entry.path,entry]));
  const unique=new Set();
  for(const [id,plate] of [...outputs].sort(([a],[b])=>a<b?-1:a>b?1:0)){
    const entry={path:'art/creature-sketches/'+id+'.webp',size:plate.length,
      sha256:createHash('sha256').update(plate).digest('hex'),dimensions:[432,432]};
    const old=existing.get(entry.path);
    assert.ok(!unique.has(entry.sha256),'Repeated study '+id);
    unique.add(entry.sha256);
    if(old)assert.deepEqual(entry,old,'Changed study '+id);
    else manifest.push(entry);
    const output=path.join(dst,id+'.webp');
    if(fs.existsSync(output))assert.ok(plate.equals(fs.readFileSync(output)),'Mismatched study '+id);
  }
  fs.mkdirSync(dst,{recursive:true});
  for(const [id,plate] of outputs) {
    const output=path.join(dst,id+'.webp');
    if(!fs.existsSync(output))fs.writeFileSync(output,plate,{flag:'wx'});
  }
  if(manifest.length!==existing.size)fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
  console.log('Packed',outputs.size,'unique creature sketches');
}
pack(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1;});
