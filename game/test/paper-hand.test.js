const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../src');
function fitted(){
  const data={};
  for(const file of ['artpaperhand','artreviewedarmory'])new Function('ArtData',fs.readFileSync(path.join(root,file+'.js'),'utf8'))(data);
  const fit=new Function('ArtData','PaintedTwoBody',fs.readFileSync(path.join(root,'paper_hand.js'),'utf8')+';return PaperHand.fit')(data,require('../src/painted_two_body'));
  return {data,fit};
}
test('every primary item uses the painted wrist and its own sampled handle at every body width',()=>{
  const {data,fit}=fitted(),ids=Object.keys(data.reviewedArmory.entries).filter(id=>/^w\d+$/.test(id));
  assert.equal(ids.length,24);
  for(const id of ids)for(let combo=1;combo<=10;combo++)for(const width of [1,1.075,1.15]){
    const item=data.paperHand.weapons[id],look={combo,gear:{weapon:id}};
    const f=fit(look,{bodyScale:width}),base=fit(look,{});
    assert.equal(f.side,data.reviewedArmory.entries[id].kind==='bow'?'leftPalm':'rightPalm');
    assert.equal(f.p[0],150+(base.p[0]-150)*width);
    assert.equal(f.p[1],base.p[1]);
    assert.ok(Math.abs(Math.tan(f.angle-item.sourceAngle)-f.model.lean*f.mirror*width)<1e-8);
  }
  assert.equal(fit({combo:1,wpn:1,gear:{weapon:null}},{}),null);
  assert.equal(fit({combo:1,gear:{weapon:'off-book'}},{}),null);
  assert.equal(fit({combo:1,gear:{weapon:'off-orb'}},{}),null);
  assert.equal(fit({combo:1,wpn:1},{}).side,'rightPalm');
});
