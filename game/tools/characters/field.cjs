'use strict';
// Reproduce the reviewed bytes from the private studio export. Never select
// a newer local file by age or import a mismatched palette or registration.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const game = path.resolve(__dirname, '../..');
const manifest = require('../../../arttools/packed_manifest.json');
const root = 'art/characters/field/';
const directions = ['N','NE','E','SE','S','SW','W','NW'];
const folders = {base:'Plate72', low:'Low72', high:'High72'};
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function checkPage(sheet, name, dims) {
  const {action, sex, clock, records, look} = sheet;
  assert.equal(name, sex+'-'+action);
  assert.match(name, /^[mw]-[a-z][a-zA-Z]*$/);
  assert.equal(action, look.action);
  assert.equal(sex, look.sex);
  assert.deepEqual(sheet.dims, dims);
  assert(dims.length===2 && dims.every(n=>Number.isInteger(n)&&n>0&&n<=4096));
  assert.deepEqual(records.map(r=>r.code), directions);
  assert.equal(clock.times.length, 14);
  assert.equal(clock.times[0], 0);
  assert(clock.times.every((t,i)=>Number.isFinite(t)&&t<clock.duration&&(!i||t>clock.times[i-1])));
  for (const [d, row] of records.entries()) {
    assert.equal(row.d, d);
    assert.equal(row.frames.length, 14);
    for (const frame of row.frames) {
      const [x,y,w,h] = frame.rect;
      assert([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=dims[0]&&y+h<=dims[1], 'Source rectangle');
      for (const key of ['head','belt','pivot','left','right','lead','rear']) {
        const pair=frame[key];
        assert(Array.isArray(pair)&&pair.length===2&&pair.every(Number.isFinite), key+' pair');
      }
      assert(frame.seen.length===2&&frame.seen.every(v=>typeof v==='boolean'), 'Visibility');
    }
  }
}

// A restore is explicit. Validate the entire batch before writing the first
// page. The versioned packed-art baseline is an input, never a side effect.
function check(source, restore=false) {
  assert(!restore||source, 'Provide the studio assets directory');
  const files = manifest.filter(row=>row.path.startsWith(root));
  assert.equal(files.length, 120);
  const expected = new Map(files.map(row=>[row.path, row]));
  assert.equal(expected.size, 120);
  const jobs = [];
  let pages=0, bytes=0;
  for(const entry of files){
    const [,folder,file] = entry.path.match(/^art\/characters\/field\/(base|high|low)\/([mw]-[a-zA-Z]+\.(?:json|webp))$/);
    const dest = path.join(game, entry.path);
    const origin = source ? path.join(source, folders[folder], file) : dest;
    const data=fs.readFileSync(origin);
    assert.equal(data.length, entry.size, entry.path);
    assert.equal(digest(data), entry.sha256, entry.path);
    if(file.endsWith('.json')){
      const image = expected.get(entry.path.slice(0,-5)+'.webp');
      assert(image, 'Unpaired field coordinates');
      checkPage(JSON.parse(data), file.slice(0,-5), image.dimensions);
      pages++;
    }
    bytes+=data.length;
    if(restore) jobs.push({dest,data});
  }
  assert.equal(pages,60);
  for(const {dest,data} of jobs){
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,data);
  }
  return {pages,frames:pages*8*14,bytes};
}
module.exports={check,checkPage};
if(require.main===module){
  const [source,flag,...other]=process.argv.slice(2);
  assert((flag===undefined||flag==='--restore')&&!other.length, 'Use [studio-assets [--restore]]');
  console.log(check(source,flag==='--restore'));
}
