const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');

const root=path.resolve(__dirname,'../..');
const receipt=require('../../arttools/roof_material_inputs.json');
const manifest=require('../../arttools/packed_manifest.json');

test('eight credited roof atlases each carry four packed condition columns',()=>{
  assert.equal(receipt.generator,'OpenAI built-in ImageGen');
  assert.deepEqual(receipt.conditions,['new','maintained','weathered','repaired']);
  assert.equal(receipt.sheets.length,4);
  const families=receipt.sheets.flatMap(sheet=>{
    assert.match(sheet.sha256,/^[a-f0-9]{64}$/);
    assert.equal(sheet.families.length,2);
    return sheet.families;
  });
  assert.equal(new Set(families).size,8);
  const roofs=manifest.filter(asset=>families.some(family=>asset.path==='art/roofs/'+family+'.webp'));
  assert.equal(roofs.length,8);
  for(const asset of roofs){
    const bytes=fs.readFileSync(path.join(root,'game',asset.path));
    assert.equal(bytes.length,asset.size,asset.path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256,asset.path);
    assert.deepEqual(asset.dimensions,[1024,256],asset.path);
  }
  assert.equal(new Set(roofs.map(roof=>roof.sha256)).size,8);
});
