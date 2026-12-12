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
    const look={combo,gear:{weapon:id}};
    const f=fit(look,{bodyScale:width}),base=fit(look,{});
    assert.equal(f.side,data.reviewedArmory.entries[id].kind==='bow'?'leftPalm':'rightPalm');
    assert.equal(f.p[0],150+(base.p[0]-150)*width);
    assert.equal(f.p[1],base.p[1]);
    assert.equal(f.angle,0);
    const landmark=combo>5?[131.7,191.3]:[129.9,188.1];
    const mirrored=data.reviewedArmory.entries[id].kind==='bow';
    assert.equal(f.registered.mirror,mirrored);
    assert.equal(f.p[1],landmark[1]);
    if(!mirrored)assert.equal(base.p[0],landmark[0]);
    else assert.ok(base.p[0]>150 && base.p[0]<180);
  }
  assert.equal(fit({combo:1,wpn:1,gear:{weapon:null}},{}),null);
  assert.equal(fit({combo:1,gear:{weapon:'off-book'}},{}),null);
  assert.equal(fit({combo:1,gear:{weapon:'off-orb'}},{}),null);
  assert.equal(fit({combo:1,wpn:1},{}).side,'rightPalm');
  assert.equal(fit({combo:10,armorGear:'armor-knights-plate',wpn:1},{}).metal,true);
  assert.equal(fit({combo:1,gear:{weapon:'w1',hands:'hands-gilded'}},{}).metal,true);
});

test('plate orb uses the published frontal cradle once it decodes and keeps other carry choices',async()=>{
  const {runInNewContext}=require('node:vm');
  let decode;
  class Image {decode(){return new Promise(resolve=>{decode=resolve;});}}
  const read=name=>fs.readFileSync(path.join(root,name),'utf8');
  let finishMask;
  const PaintedCharacterView={tintPixels:(pixels,mask)=>{finishMask=mask;}};
  const {poses,tiles}=runInNewContext(read('artcharacterposes.js')+'\n'+read('character_poses.js')+
    '\n({poses:CharacterPoses,tiles:CharacterPoseRects});',
    {Image,PaintedCharacterView,PaintedTwoBody:require('../src/painted_two_body')});
  const orb={shield:'off-orb',weapon:'w28'};
  const man={combo:5,gear:orb}, woman={combo:10,gear:orb};
  const pending=poses.carryPose(man,true,0,'idle');
  assert.equal(pending.image,null);
  assert.equal(pending.rect,tiles['carry-plate'][15]);
  assert.equal(pending.platePaper,true);
  assert.equal(poses.carryPose(woman,true,0,'idle').rect,tiles['carry-plate'][10]);
  const ready=poses.whenReady('carry-plate');
  decode();
  await ready;
  const plate=poses.carryPose(man,true,0,'idle');
  assert.equal(plate.image.src,'art/character-poses/carry-plate.webp');
  const draw=[];
  const trace={save(){},restore(){},beginPath(){},closePath(){},moveTo(){},lineTo(){},fill(){},clip(){},
    translate:(...args)=>draw.push(args),scale:(...args)=>draw.push(args),drawImage:(...args)=>draw.push(args)};
  poses.drawCarry(trace,plate,{bodyScale:1.15});
  assert.ok(Math.abs(draw[0][0]-190.25)<1e-10);
  assert.equal(draw[0][1],177);
  assert.equal(draw[3][0],plate.image);
  const material={id:'steel',family:'metal'};
  const tinted=poses.carryPose({...man,armorMaterial:material},true,0,'idle');
  const [,,w,h]=tinted.rect;
  const pixels={data:new Uint8ClampedArray(w*h*4).fill(255)};
  const tile={getContext:()=>({drawImage(){},getImageData:()=>pixels,putImageData(){}})};
  trace.canvas={ownerDocument:{createElement:()=>tile}};
  poses.drawCarry(trace,tinted,{});
  assert.equal(finishMask[(70*w+69)*4+3],0,'Glass is kept out of the metal finish');
  assert.equal(finishMask[(57*w+76)*4],72,'The arm uses the armor finish');
  assert.equal(finishMask[(86*w+72)*4],192,'The supporting fingers use the glove finish');
  assert.equal(poses.carryPose({...man,gear:{shield:'off-book'}},true,0,'idle'),null);
  assert.equal(poses.carryPose({...man,gear:{...orb,weapon:'w25'}},true,0,'idle'),null);
  assert.equal(poses.carryPose({...man,armorGear:'armor-knights-plate'},true,0,'idle'),null);
  assert.equal(poses.carryPose({...man,combo:4},true,0,'idle'),null);
  assert.equal(poses.carryPose({...man,combo:2},true,0,'idle'),null);
  assert.equal(poses.carryPose({...man,combo:1},true,0,'idle').rect,tiles['carry-paper'][4]);
  assert.equal(poses.carryPose({...woman,combo:8},true,0,'idle').rect,tiles['carry-paper'][2]);
  assert.equal(poses.carryPose(man,false,3,'run').rect,tiles['carry-plate'][18]);
});
