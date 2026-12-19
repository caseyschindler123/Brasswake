const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function createRenderer(){
  const source=name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8');
  const bank=vm.runInNewContext(source('character_data')+';CharacterData.data');
  // This fixture isolates timing and projected coordinates. The independent
  // browser comparison exercises real image bytes, masks and clothing.
  const noop=()=>{};
  const document={createElement(){
    const g={save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,drawImage:noop,
      clearRect:noop,beginPath:noop,clip:noop,rect:noop,getTransform:()=>({a:1,d:1,e:0,f:0}),
      getImageData:(x,y,width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4).fill(255)})};
    return {getContext:()=>g};
  }};
  const CharacterBank={data:k=>bank[k==='bearing'?'bearing.json':k],image:()=>({})};
  const api=vm.runInNewContext(source('character_armed')+';CharacterArmed',{document,CharacterBank});
  return {api,bank};
}

test('reviewed equipped weapon aliases retain W30 rows and W10 step timing',()=>{
  const {api}=createRenderer();
  for(const [v,key] of [[28,'arming'],[29,'rapier'],[30,'falchion'],[31,'halberd']]){
    for(const sex of ['m','w'])for(const [action,count] of [['hold',1],['walk',12],['run',14],['attack',12]]){
      const r=api.lookup({sex,right:'gear/w'+v},action);
      assert.equal(r.key,key);
      assert.equal(r.frames,count);
      if(action==='walk'||action==='run'){
        assert.equal(r.ms,action==='walk'?86.11111111111111:50);
        for(let i=0;i<count;i++)assert.equal(api.keyAt(r,(i+.5)/count),i);
      }
    }
  }
});

test('equipped attack projects both original W30 boots, measured floor and hand to the actual draw rectangle',()=>{
  const {api,bank}=createRenderer();
  for(const sex of ['m','w'])for(const key of ['w0','w2']){
    const look={sex,suit:'tunic',right:'gear/'+key};
    const row=api.lookup(look,'attack');
    assert.equal(api.keyAt(row,1),row.frames-1);
    assert.equal(api.keyAt(row,0),0);
    const frames=key==='w0'?bank['folio/edge28/keys.json']['cut-'+sex].E:
      bank['folio/edge29/poses.json'][sex+'E'];
    const duration=row.ms.reduce((a,b)=>a+b,0);
    let t=0;
    for(const [i,f] of frames.entries()){
      for(const height of [72,137]){
        let rect;
        const g={drawImage:(_,x,y,w,h)=>{rect=[x,y,w,h]}};
        assert.equal(api.draw(g,look,'attack','E',(t+row.ms[i]/2)/duration,136,177,height),true);
        const {audit,key:k,x,y,scale}=g.characterAudit;
        assert.equal(k,i);
        assert.equal(scale,height/174);
        assert.deepEqual(rect,[x,y,row.width*scale,row.height*scale]);
        assert.equal(audit.floor,f.floor);
        for(const p of ['foot','front','near','far','grip']){
          const [a,b]=p==='grip'?[audit.x,audit.y]:audit[p];
          const [u,v]=p==='grip'?[f.x,f.y]:f[p];
          assert.ok(Math.abs(x+scale*a-(136+(u-row.width/2)*height/174))<1e-8,p+' x');
          assert.ok(Math.abs(y+scale*b-(177+(v-f.floor)*height/174))<1e-8,p+' y');
        }
      }
      t+=row.ms[i];
    }
  }
});
