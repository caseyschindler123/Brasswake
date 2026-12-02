const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function runtime(){
  const context=vm.createContext({ArtData:{twoBodyMovement:{}},atob,
    PaintedTwoBody:require('../src/painted_two_body')});
  for(const file of ['artpaintedshoulders','artfittedidentities','artreviewedarmory','painted_identity']){
    const script=fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8');
    vm.runInContext(script,context);
  }
  return {data:context.ArtData,identity:vm.runInContext('PaintedIdentity',context)};
}

test('standing plate grips resolve every reviewed weapon study through its equipped ID on each body',()=>{
  const {data,identity}=runtime();
  const registry=data.fittedIdentities.paperGrips, seen=new Set();
  for(const [id,entry] of Object.entries(data.reviewedArmory.entries)){
    if(!/^w\d+$/.test(id))continue;
    for(const [sex,combo] of [['man',5],['woman',10]]){
      const fit={key:sex+'-standard-doll',image:{}},look={combo,gear:{weapon:id}};
      const grip=identity.paperGrip(look,fit), expected=registry.weapons[entry.study];
      if(!expected){assert.ok(['w2','w4','w6','w27'].includes(entry.study));assert.equal(grip,null);continue;}
      const author=expected.registered[sex];
      seen.add(entry.study);
      assert.deepEqual([...grip.pivot],[...author.pivot]);
      assert.equal(grip.angle,author.angle);
      assert.equal(grip.height,author.cm*2.25);
      assert.equal(grip.side,expected.side+'Palm');
      assert.equal(grip.pieces.length,3);
      assert.equal(identity.paperGrip(look,{key:sex+'-dark-doll',image:{}}),null);
    }
  }
  assert.equal(seen.size,20);
  assert.deepEqual(['w28','w29','w30','w31'].map(id=>data.reviewedArmory.entries[id].study),['arming','rapier','falchion','halberd']);
});

test('foreground shoulder and removable-head bits stay distinct in every authored gait frame',()=>{
  const {data,identity}=runtime();
  let count=0;
  for(const entries of Object.values(data.twoBodyMovement.shoulders)){
    for(const [front,removable] of entries){
      assert.notDeepEqual(front,removable);
      for(const entry of [front,removable]){
        const [left,top,w,h]=entry;
        const width=left+w,mask=identity.shoulderMask(entry,width,top+h);
        assert.ok(mask.includes(1));
        assert.equal(mask,identity.shoulderMask(entry,width,top+h));
      }
      count++;
    }
  }
  assert.equal(count,768);
  assert.equal(Object.keys(data.twoBodyMovement.strandJoins).length,8);
});
