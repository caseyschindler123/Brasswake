'use strict';
// Regenerate only the marked block. Inputs are the existing W23, W26 and W32 private study exports.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const study=process.argv[2];
assert(study,'Pass the local player-study directory.');
const read=name=>fs.readFileSync(path.join(study,name),'utf8');
const json=name=>JSON.parse(read(name));
const dist='w32/site/.sites-checkout/dist/';
const rows=json(dist+'folio.json').rows, storage=rows.filter(row=>row.icon);
const byKey=json('w26/storage/index.json').lookup;
assert.equal(storage.length,808);
const ids=new Set();
const cells=storage.map(({file,left,top,width,height,id,ids:aliases},index)=>{
  assert.deepEqual([file,left,top,width,height],['items-'+Math.floor(index/144)+'.webp',index%12*128,Math.floor(index%144/12)*128,128,128]);
  for(const key of [id,...aliases]){
    assert.equal(byKey[key].id,id);
    assert(!ids.has(key)&&!/[ ,]/.test(key));ids.add(key);
  }
  return [id,...aliases].join(',');
});
assert.equal(ids.size,Object.keys(byKey).length);
const library=vm.runInNewContext(read('w23/doll-site/dist/assets.js')+';library',{},{timeout:500});
const masks=library.bodies.map(({offset,R,L})=>[offset,R,L]);
assert.equal(masks.length,6);
const offsets={};
for(const {id,s,R,L} of json('w26/review/cloth/grip.json')){
  assert(rows.some(r=>r.layout==='doll'&&r.key===id));
  const family=['gothic','milanese','plate','knight','sunburst'].includes(id)?2:['robe','hood','death'].includes(id)?1:0;
  (offsets[id]??=[])[s]=[2*family+s,R.dx,R.dy,L.dx,L.dy];
}
assert.equal(Object.keys(offsets).length,24);
for(const pair of Object.values(offsets))assert(pair[0]&&pair[1]);
const items=JSON.parse(read(dist+'folio/people/fit.js').match(/items=list\((\[.*?\])\);/)[1]);
const accessories=Object.fromEntries(items.flatMap(([id,,kind,len],index)=>{
  const row=rows.find(r=>r.wear===id&&r.action==='Portrait');
  return row?[[id,[index,kind,len,row.ring]]]:[];
}));
assert.equal(Object.keys(accessories).length,27);
const src=path.join(__dirname,'../../src/character_portrait.js');
const text=fs.readFileSync(src,'utf8');
const data=['  // BEGIN W26',...Object.entries({cells:cells.join(' '),masks,offsets,accessories}).map(([k,v])=>'  const '+k+' = '+JSON.stringify(v)+';'),'  // END W26'].join('\n');
const output=text.replace(/  \/\/ BEGIN W26[\s\S]*?  \/\/ END W26/,()=>data);
assert(output.includes(data));
if(process.argv.includes('--check'))assert.equal(output,text);
else fs.writeFileSync(src,output);
console.log('Checked',ids.size,'keys,',storage.length,'cells,',masks.length,'masks, 48 grip registrations and 27 accessories.');
