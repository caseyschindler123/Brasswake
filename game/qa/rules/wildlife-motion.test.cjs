'use strict';
const {sourcePath} = require('../source.cjs');
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const catalog=require('../../src/wilderness_species');
const art=require('../../src/artwildernessmotion');
const paintings=require('../../../arttools/wilderness_paintings.json');
const manifest=new Map(require('../../../arttools/packed_manifest.json').map(f=>[f.path,f]));
const view=new Function(fs.readFileSync(sourcePath('native_creature_view'),'utf8')+';return NativeCreatureView;')();

function registered(file,w,h){
  const f=manifest.get('art/'+file);
  if(!f||f.dimensions[0]!==w||f.dimensions[1]!==h)return false;
  const bytes=fs.readFileSync(path.join(__dirname,'../../art',file));
  return bytes.length===f.size&&crypto.createHash('sha256').update(bytes).digest('hex')===f.sha256;
}
test('Directional wildlife sheets use the registered painted body, grounded bearings and a bounded motion page',()=>{
  const bodies=Object.keys(art);
  assert.equal(bodies.length,137);
  assert.equal(bodies.filter(id=>catalog.get(id)?.surface).length,107);
  assert.deepEqual(bodies.sort(),Object.keys(paintings).sort());
  const proofs=new Set();
  for(const [id,a] of Object.entries(art)){
    assert.equal(catalog.get(id)?.sprite,id);
    assert.equal(a.painted,true);
    const [w,h]=a.cell;
    assert.ok(w*h*48*4<=20*1024*1024);
    assert.ok(a.anchor[0]>0&&a.anchor[0]<w&&a.anchor[1]>0&&a.anchor[1]<h);
    assert.ok(a.stride>0&&a.scale>0);
    assert.equal(a.columns,5);
    assert.ok(registered(a.still,w,h*8),id);
    assert.ok(registered(a.motion,w*5,h*8),id);
    assert.equal(registered(a.still,w+1,h*8),false);
    proofs.add(paintings[id].sha256);
  }
  assert.equal(proofs.size,bodies.length);
});
test('Painted movement depends on distance and stops on the neutral rather than freezing a strike',()=>{
  const a=art.bison;
  const frame=(moving,t,combat)=>view.frameIndex(a,moving,a.stride*t,combat);
  assert.equal(frame(false,.4),-1);
  assert.deepEqual([.01,.26,.51,.76,1.01].map(t=>frame(true,t)),[0,1,2,3,0]);
  assert.equal(frame(false,.5,{windup:.2}),2);
  assert.equal(frame(false,.5,{striking:.31}),4);
  assert.equal(frame(false,.5,{striking:.04}),0);
});
