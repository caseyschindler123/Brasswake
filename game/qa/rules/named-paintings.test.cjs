'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {murdererNames,describe} = require('../../src/adventurers');
const {characterAsset} = require('../../character-package.cjs');
const manifest = new Map(require('../../../arttools/packed_manifest.json').map(row=>[row.path,row]));

test('every named murderer has a distinct dialogue painting with the registered bytes and square crop',()=>{
  assert.equal(murdererNames.length,48);
  const hashes = new Set();
  for(const [i,name] of murdererNames.entries()){
    assert.equal(describe({id:160+i}).name,name);
    const url='art/p/named/'+name.toLowerCase().replaceAll(' ','-')+'.webp';
    assert.ok(characterAsset(url),url);
    const entry=manifest.get(url);
    assert.ok(entry,'Missing named painting '+name);
    const bytes=fs.readFileSync(path.join(__dirname,'../..',url));
    assert.equal(bytes.toString('ascii',8,12),'WEBP',name);
    const type=bytes.toString('ascii',12,16);
    assert.ok(['VP8X','VP8 '].includes(type),name);
    const size=type==='VP8X' ? [1+bytes.readUIntLE(24,3),1+bytes.readUIntLE(27,3)] :
      [bytes.readUInt16LE(26)&16383,bytes.readUInt16LE(28)&16383];
    assert.deepEqual(size,[352,352],name);
    assert.deepEqual(entry.dimensions,[352,352],name);
    assert.equal(bytes.length,entry.size,name);
    const digest=createHash('sha256').update(bytes).digest('hex');
    assert.equal(digest,entry.sha256,name);
    assert.ok(!hashes.has(digest),'Painting shared by '+name);
    hashes.add(digest);
  }
});
