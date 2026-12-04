const {test}=require('node:test'),assert=require('node:assert/strict');
const Profiles=require('../src/character_profiles'),NPC=require('../src/npc_appearance'),View=require('../src/painted_character_view');
const TwoBody=require('../src/painted_two_body');

test('shirt dye fills mislabelled weave while protecting the exposed neck',()=>{
  const w=30,h=48,mask=new Uint8ClampedArray(w*h*4),base=new Uint8ClampedArray(w*h*4);
  for(let i=0;i<base.length;i+=4){base.set([157,134,110,255],i);mask.set([24,0,24,255],i);}
  const cloth=4*(30*w+15),neck=4*(12*w+15);
  for(const i of [cloth,neck])mask.set([96,0,96,255],i);
  const region={x:15,y:4,width:8,rowWidth:w,direction:0,collar:[15,17],torso:[15,22],palms:[[2,38],[28,38]]};
  const rgb=(pixels,i)=>Array.from(pixels.subarray(i,i+3));
  const dyed=View.tintPixels(base.slice(),mask,{combo:1,cloth:'#315c83',skinTone:'standard'},false,region);
  assert.deepEqual(rgb(dyed,cloth),rgb(dyed,cloth+4));
  assert.deepEqual(rgb(dyed,neck),rgb(base,neck));
});
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),read=name=>fs.readFileSync(path.join(root,name)),hash=b=>crypto.createHash('sha256').update(b).digest('hex');

test('coif keeps the full plate mantle and seats only the lower mail on lighter outfits', async () => {
  class ReadyImage { set src(value) { queueMicrotask(()=>this.onload()); } }
  const ctx=vm.createContext({ArtData:{},Image:ReadyImage});
  for(const name of ['artpaintedgear','artfittedidentities','painted_identity','painted_gear']){
    vm.runInContext(read('game/src/'+name+'.js').toString(),ctx);
  }
  const gear=vm.runInContext('PaintedGear',ctx);
  await gear.preload();
  for(const combo of [1,2,3,4,5,6,7,8,9,10]){
    const sex=combo>5?'woman':'man',key=sex+'-standard-doll';
    const source=ctx.ArtData.fittedIdentities.registration[key],calls=[];
    const canvas={globalCompositeOperation:'source-over',save(){this.saved=this.globalCompositeOperation;},
      restore(){this.globalCompositeOperation=this.saved;},translate(){},rotate(){},scale(){},
      drawImage(image,...rect){calls.push({mode:this.globalCompositeOperation,rect});}};
    const identity={key,source,x:0,top:0,image:{},scale:1};
    const frame={head:[1,2,3],identity,sockets:{}};
    assert.ok(gear.drawPaper(canvas,{combo,gear:{head:'head-1'}},frame));
    const plate=combo===5||combo===10;
    assert.deepEqual(calls.map(c=>c.mode),plate?['source-over']:['source-over','source-atop']);
    const [x,y,w,h]=ctx.ArtData.fittedIdentities.items[key+'-head-1'];
    assert.deepEqual(calls[0].rect.slice(0,3),[x,y,w]);
    if(plate){assert.equal(calls[0].rect[3],h);continue;}
    const upper=calls[0].rect,lower=calls[1].rect;
    assert.ok(upper[3]>h*.3 && lower[3]>h*.2);
    assert.equal(upper[1]+upper[3],lower[1]);
    assert.ok(Math.abs(upper[3]+lower[3]-h)<1e-8);
    assert.equal(canvas.globalCompositeOperation,'source-over');
  }
});

test('clearing the baked ponytail restores the painted collar inside its two shoulder edges',()=>{
  const context=vm.createContext({PaintedCharacterView:View});
  const identity=vm.runInContext(read('game/src/painted_identity.js').toString()+'\nPaintedIdentity',context);
  const width=24,height=32,mask=new Uint8ClampedArray(width*height*4),pixels=new Uint8ClampedArray(mask.length);
  const at=(x,y)=>(y*width+x)*4;
  for(let y=12;y<=24;y++)for(let x=6;x<=17;x++){
    const i=at(x,y),hair=x>=10&&x<=13;
    pixels.set(hair?[45,36,30,255]:[100+x*2,94+x*2,88+x*2,255],i);
    mask.set(hair?[240,0,168,255]:[72,0,72,255],i);
  }
  identity.clearBakedHead(pixels,mask,{rowWidth:width,x:12,y:2,width:9},
    {source:{neckTop:10,crown:[0,0]},scale:1,key:'woman-dark-northeast',gaitState:'walk'});
  assert.deepEqual([...pixels.slice(at(12,19),at(12,19)+4)],[124,118,112,255]);
  assert.equal(pixels[at(5,19)+3],0);
  assert.equal(pixels[at(18,19)+3],0);
});

test('a diagonal running sleeve keeps its authored edge beneath the fitted head',()=>{
  const context=vm.createContext({ArtData:{},PaintedCharacterView:View});
  for(const name of ['artpaintedtwo','artbodymaterials'])vm.runInContext(read('game/src/'+name+'.js').toString(),context);
  const identity=vm.runInContext(read('game/src/painted_identity.js').toString()+'\nPaintedIdentity',context);
  const art=context.ArtData.twoBodyMovement, index=TwoBody.indexFor(art,'run',1/8);
  const [source]=art.frames['man/run/SE'][index],f=art.banks.tunic[source];
  const [x,y,w,h]=f.r,owned=View.decodeMaterials(context.ArtData.bodyMaterials[f.file][[x,y]],w*h);
  const mask=new Uint8ClampedArray(w*h*4),pixels=new Uint8ClampedArray(w*h*4);
  const shoulder=(12*w+25)*4,jaw=(12*w+22)*4;
  assert.equal(owned[shoulder/4],1);
  assert.notEqual(owned[jaw/4],1);
  // The legacy hair label occurs on the shirt at the raised shoulder's edge.
  mask.set([240,0,168,255],shoulder);mask.set([96,0,96,255],jaw);
  pixels.set([119,130,141,189],shoulder);pixels.set([162,113,89,255],jaw);
  identity.clearBakedHead(pixels,mask,{rowWidth:w,x:18.885,y:2.15,width:9.495},
    {key:'man-standard-southeast',gaitState:'run',source:{crown:[0,0],neckTop:10},scale:1},owned);
  assert.deepEqual([...pixels.slice(shoulder,shoulder+4)],[119,130,141,189]);
  assert.equal(pixels[jaw+3],0);
});

test('registered dye and complexion masks cover the whole outfit and protect the split hem',()=>{
  const ctx=vm.createContext({ArtData:{},atob});
  for(const name of ['artpaintedtwo','artbodymaterials'])vm.runInContext(read('game/src/'+name+'.js').toString(),ctx);
  const art=ctx.ArtData.twoBodyMovement, atlas=ctx.ArtData.bodyMaterials;
  let count=0;
  for(const family of ['tunic','robe','leather','mail']){
    const frames=[...Object.values(art.banks[family]),...Object.values(art.static[family]).flatMap(Object.values),...art.dolls[family]];
    for(const f of frames){
      const [x,y,w,h]=f.r;
      const matte=View.decodeMaterials(atlas[f.file][x+','+y],w*h);
      assert.ok(matte.includes(2),f.file+' needs exposed skin');
      if(family!=='mail')assert.ok(matte.includes(1),f.file+' needs fabric');
      count++;
    }
  }
  assert.equal(count,600);
  const f=art.dolls.tunic[1],m=View.decodeMaterials(atlas[f.file]['0,0'],300*450);
  for(const [x,y,id] of [[151,151,1],[151,212,1],[102,208,2],[200,202,2],[151,246,3],[130,185,3]]){
    assert.equal(m[y*300+x],id,'woman tunic at '+[x,y]);
  }
  const neutral=new Uint8ClampedArray([158,154,150,255,158,154,150,255,158,154,150,255]);
  const stale=new Uint8ClampedArray([96,0,96,255,24,0,24,255,24,0,24,255]);
  const recolor=(tone,cloth)=>View.tintPixels(neutral.slice(),stale,{combo:1,skinTone:tone,cloth},false,null,Uint8Array.of(1,2,3));
  const blue=recolor('dark','#315c83'),red=recolor('dark','#aa4336'),light=recolor('light','#315c83');
  assert.notDeepEqual(blue.slice(0,3),red.slice(0,3));
  assert.deepEqual(blue.slice(4,8),red.slice(4,8));
  assert.notDeepEqual(blue.slice(4,7),light.slice(4,7));
  assert.deepEqual(blue.slice(8),neutral.slice(8));
});

test('walk and run assign each exposed palm to skin through the authored cycle', () => {
  const ctx = vm.createContext({ArtData: {}});
  for (const file of ['artpaintedtwo','artbodymaterials']) {
    vm.runInContext(read('game/src/'+file+'.js').toString(),ctx);
  }
  const art = ctx.ArtData.twoBodyMovement, atlas = ctx.ArtData.bodyMaterials;
  function owners(frame) {
    const [x,y,w,h] = frame.r;
    return View.decodeMaterials(atlas[frame.file][[x,y]],w*h);
  }
  // In these rear views the robe sleeve completely covers the turned-away hand.
  // The grip socket still exists for equipment. Its presence cannot expose skin.
  const closedCuffs = new Set(['33/0','34/0','97/0','98/0','100/1']);
  for (const family of ['tunic','robe','leather','mail']) {
    for (const [pose,frame] of Object.entries(art.banks[family])) {
      const mask = owners(frame), [,,w,h] = frame.r;
      for (const [hand,[px,py,visible]] of frame.palms.entries()) {
        if (!visible) continue;
        const x = art.origin[0]+(px-art.cell/2)*art.scale-frame.offset[0];
        const y = art.origin[1]+(py-art.ground)*art.scale-frame.offset[1];
        let coverage = 0;
        for (let j=Math.max(0,Math.floor(y)-5);j<=Math.min(h-1,Math.ceil(y)+5);j++) {
          for (let i=Math.max(0,Math.floor(x)-5);i<=Math.min(w-1,Math.ceil(x)+5);i++) {
            if ((i-x)**2+(j-y)**2<25 && mask[j*w+i]===2) coverage++;
          }
        }
        const label = [family,pose,hand].join('/');
        if (family==='robe' && closedCuffs.has(pose+'/'+hand)) assert.equal(coverage,0,label);
        else assert.ok(coverage>=2,label+' requires painted skin at the visible hand');
      }
    }
  }
  // Native swatches in the reported southeast run pose. The robe covers the
  // forearm at (40,32), where the other three outfits expose it.
  for (const family of ['tunic','robe','leather','mail']) {
    for (const body of ['man','woman']) {
      const [index] = art.frames[body+'/run/SE'][2], frame = art.banks[family][index];
      const mask = owners(frame), at = (x,y)=>mask[y*frame.r[2]+x];
      assert.equal(at(24,23),family==='mail'?3:1,body+' '+family+' sleeve');
      assert.equal(at(40,32),family==='robe'?1:2,body+' '+family+' forearm');
      const [x,y] = body==='man' && family==='tunic' ? [47,31] : [43,29];
      assert.equal(at(x,y),2,body+' '+family+' reaching hand');
    }
  }
});

test('every saved appearance resolves its six head views, two hair states and fitted items', () => {
  const context=vm.createContext({ArtData:{},PaintedCharacterView:View});
  for (const file of ['artfittedidentities.js','artpaintedtwo.js','painted_identity.js']) {
    vm.runInContext(read('game/src/'+file).toString(),context);
  }
  const identities=context.ArtData.fittedIdentities;
  const runtime=vm.runInContext('PaintedIdentity',context);
  const items=['identity','head-0','head-1','head-2','head-3','head-4','head-5','dojo-8'];
  const styles=['shoulder','gathered','short','shaggy','long','ponytail','braid'];
  const direction=['south','southeast','east','northeast','north','northeast','east','southeast'];
  const head={head:[40,92,11],angle:0};
  let checked=0;
  for (const [tone] of View.skinTones) {
    for (const hairstyle of styles) {
      const woman=['ponytail','long','braid'].includes(hairstyle), combo=woman?6:1;
      const profile=(woman?'woman':'man')+'-'+tone;
      const a={combo,skinTone:tone,hairstyle};
      assert.equal(runtime.file(a),identities.pages[profile]);
      const page=read('game/art/'+runtime.file(a));
      assert(page.length>1000);
      for (let heading=0;heading<=8;heading++) {
        const paper=heading===8, fit=runtime.fit(a,head,heading,paper,{});
        assert.equal(fit.key,profile+'-'+(paper?'doll':direction[heading]));
        assert.equal(fit.mirror,!paper&&heading>=1&&heading<=3);
        assert(fit.scale>0);
        for (const layer of [...items,fit.style+'-free',fit.style+'-compressed']) {
          const part=runtime.layer(fit,layer);
          assert.ok(part?.rect.every(Number.isFinite),fit.key+' '+layer);
          assert.ok(part.size.every(v=>v>0));
        }
        assert.equal(Boolean(runtime.layer(fit,'monocle')),paper||[0,1,7].includes(heading));
        checked++;
      }
    }
  }
  assert.equal(checked,189);
  const gripLayers=Object.keys(identities.items).filter(id=>id.includes('-paper-'));
  assert.equal(gripLayers.length,12);
  assert.ok(identities.items['man-dark-doll-shaggy-cap'],'selected frontal cap underlayer');
  assert.equal(Object.keys(identities.items).length-gripLayers.length-1,564);
  for(const profile of Object.keys(identities.pages)){
    const lining=identities.items[profile+'-southeast-head-3-rear'];
    assert.ok(lining && lining[2]>0 && lining[3]>0,profile+' missing front-quarter hood lining');
  }
});

test('body profiles are authored from identity and occupation, independently of random appearance seeds',()=>{
  for(const[name,[build,height,reason]]of Object.entries(Profiles.named)){
    assert.ok(Number.isInteger(build)&&build>=0&&build<3);assert.ok(height>=.95&&height<=1.05);assert.ok(reason.length>20);
    assert.deepEqual(Profiles.npc({name,kind:'folk',x:1,y:2,r:1}),Profiles.npc({name,kind:'folk',x:998,y:200,r:8,role:'miner'}));
  }
  assert.equal(NPC.describe({kind:'guide',name:'Tamsin'}).build,1);
  assert.equal(NPC.describe({kind:'npc',name:'Ysolt Karn'}).build,1);
  assert.equal(NPC.describe({kind:'npc',name:'Maud Tallow'}).build,2);
  assert.equal(Profiles.npc({kind:'folk',role:'miner'}).build,1);
  assert.equal(Profiles.npc({kind:'folk',sub:'Off-duty sailor'}).build,1);
  assert.equal(Profiles.npc({kind:'folk',name:'Ordinary resident'}).build,0);
});

test('sex, build and outfit map bijectively to the thirty fitted bodies',()=>{
  const indices=new Set();for(let combo=1;combo<=10;combo++)for(let build=0;build<3;build++)indices.add(Profiles.index({combo,build}));
  assert.equal(indices.size,30);assert.equal(Math.min(...indices),1);assert.equal(Math.max(...indices),30);
  assert.equal(Profiles.index({combo:6,build:999}),16);
});

test('dye and special materials affect only their semantic painted surfaces',()=>{
  const ids=[1,2,3,4,5,6,7],mask=new Uint8ClampedArray(ids.flatMap(id=>[id*24,0,0,255]));
  const original=new Uint8ClampedArray(ids.flatMap(()=>[160,132,104,211])),palette={shadow:'#103060',mid:'#356cac',light:'#b0cfff'};
  const dyed=View.tintPixels(original.slice(),mask,{cloth:'#9a2244',skin:1});
  assert.notDeepEqual(dyed.slice(0,4),original.slice(0,4));assert.deepEqual(dyed.slice(4),original.slice(4));
  for(const [family,id]of [['leather',2],['metal',3]]){
    const tinted=View.tintPixels(original.slice(),mask,{armorMaterial:{family,palette},skin:1});
    for(let i=0;i<ids.length;i++)if(ids[i]===id)assert.notDeepEqual(tinted.slice(i*4,i*4+3),original.slice(i*4,i*4+3));else assert.deepEqual(tinted.slice(i*4,i*4+4),original.slice(i*4,i*4+4));
    for(let i=3;i<tinted.length;i+=4)assert.equal(tinted[i],211);
  }
});

test('gray hair changes strands while the face follows only the selected skin palette', () => {
  const width=26,height=24,rendered=new Uint8ClampedArray(width*height*4),mask=new Uint8ClampedArray(rendered.length);
  const at=(x,y)=>(x+y*width)*4;
  rendered.set([123,89,62,255],at(13,3));
  rendered.set([178,122,89,255],at(13,11));
  mask.set([240,0,168,255],at(13,3));
  mask.set([240,0,168,255],at(13,11));
  const face={x:13,y:1,width:11,direction:0,rowWidth:width};
  const paint=hc=>View.tintPixels(rendered.slice(),mask,{combo:1,skin:4,hc},true,face);
  const gray=paint(['#8c8c8c','#ffffff']),brown=paint(['#2e1c10','#8f5e34']);
  assert.notDeepEqual(gray.slice(at(13,3),at(13,3)+4),brown.slice(at(13,3),at(13,3)+4));
  assert.deepEqual(gray.slice(at(13,11),at(13,11)+4),new Uint8ClampedArray([87,50,31,255]));
  assert.deepEqual(gray.slice(at(13,11),at(13,11)+4),brown.slice(at(13,11),at(13,11)+4));
});

test('three complexion ramps retain the default and isolate tint from clothing and neutral eye highlights', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(legacy => View.skinTone(null, legacy)),
    ['light', 'standard', 'standard', 'dark', 'dark']);
  assert.equal(View.skinTone('dark', 1), 'dark');
  assert.equal(View.skinTone('__proto__', null), 'standard');
  const color = new Uint8ClampedArray([178, 122, 89, 231, 215, 214, 207, 255, 178, 122, 89, 231]);
  const mask = new Uint8ClampedArray([96, 0, 0, 255, 96, 0, 0, 255, 24, 0, 0, 255]);
  const painted = tone => View.tintPixels(color.slice(), mask, {combo: 1, skin: 4, skinTone: tone});
  assert.deepEqual(painted('standard'), color);
  const dark = painted('dark'), light = painted('light');
  assert.ok(dark[0] < color[0] && light[0] > color[0]);
  for (const result of [dark, light]) assert.deepEqual(result.slice(3), color.slice(3));
});

test('equipment selects complete coordinated action poses',()=>{
  assert.equal(View.state({wkind:'crossbow',wpn:27},13),'crossbow');assert.equal(View.state({wkind:'bow'},13),'bow');assert.equal(View.state({wkind:'book'},16),'book');
  assert.equal(View.state({wkind:'long'},10),'swingtwo');assert.equal(View.state({wkind:'staff'},13),'thrusttwo');
  assert.equal(View.state({},23),'sit');assert.equal(View.state({},22),'block');assert.equal(View.state({},20),'hit');assert.equal(View.state({},19),'fall');
});

test('human encounter art follows species rather than the borrowed combat template',()=>{
  const surface=NPC.describe({kind:'mon',r:4,name:'Road Bandit',inst:{tpl:'b401'}});
  assert.equal(surface.wkind,'dagger');
  const dungeon=NPC.describe({kind:'mon',name:'Crystal Seer',inst:{tpl:'b602',art:'d62'}});
  assert.equal(dungeon.wpn,10);
  assert.equal(NPC.describe({kind:'mon',name:'Pale Cave Hunter',inst:{tpl:'b401',art:'b601'}}),null);
  const body=NPC.describe({kind:'corpse',inst:{art:'l06'}});
  assert.equal(body.wkind,'crossbow');
  assert.ok(NPC.describe({kind:'stablekeep',name:'Stable keeper'}));
  assert.ok(NPC.describe({kind:'venuefolk',name:'Patron'}));
});

test('the two approved fittings cover every outfit, gait and heading at the approved phase and grip',()=>{
  const {painted,twoBodyMovement:art}=vm.runInNewContext(
    read('game/src/artpainted.js').toString()+read('game/src/artpaintedtwo.js').toString()+';ArtData;',
    {ArtData:{},atob}
  );
  for(const gait of ['walk','run']){
    const delays=art.delays[gait],duration=delays.reduce((sum,ms)=>sum+ms,0);
    let elapsed=0;
    for(const [phase,ms]of delays.entries()){
      assert.equal(TwoBody.indexFor(art,gait,(elapsed+.01)/duration),phase);
      assert.equal(TwoBody.indexFor(art,gait,(elapsed+ms-.01)/duration),phase);
      elapsed+=ms;
    }
  }
  const families=['tunic','robe','leather','mail','plate','knight'];
  for(const [outfit,family]of families.entries()){
    assert.equal(Object.keys(art.banks[family]).length,128);
    assert.equal(Object.keys(art.static[family].sit).length,10);
    assert.equal(art.dolls[family].length,2);
    for(const [sex,actor]of ['man','woman'].entries()){
      const combo=sex*5+Math.min(5,outfit+1);
      const look={combo,headStyle:TwoBody.headStyle(sex),armorGear:family==='knight'?'armor-knights-plate':null};
      assert.ok(TwoBody.supports(look));
      const fit=painted.combos[Profiles.index(look)];
      for(const gait of ['walk','run'])for(const [direction,heading]of art.heading.entries()){
        const legacy=fit.states[gait].frames[View.sourceDirection(direction,painted)][0];
        for(let phase=0;phase<8;phase++){
          const [index,mirror]=art.frames[actor+'/'+gait+'/'+heading][phase];
          const original=art.banks[family][index],frame=TwoBody.motion(art,look,gait,direction,phase,legacy);
          const [x,y]=original.palms[Number(mirror)];
          const sign=mirror?-1:1;
          assert.equal(frame.file,original.file);
          assert.equal(frame.mirror,mirror);
          assert.equal(frame.sockets.rightPalm.p[0],art.origin[0]+(x-art.cell/2)*art.scale*sign);
          assert.equal(frame.sockets.rightPalm.p[1],art.origin[1]+(y-art.ground)*art.scale);
          assert.ok(Number.isFinite(frame.carry.angle)&&frame.carry.length>0);
          assert.equal(frame.supports.length,legacy.supports.length);
          assert.equal(frame.flight,legacy.flight);
          const visibleSoles=mirror?original.soles.toReversed():original.soles;
          for(const [foot,[soleX,soleY]]of visibleSoles.entries()){
            const point=frame.feet[foot];
            assert.equal(point[0],art.origin[0]+(soleX-art.cell/2)*art.scale*sign);
            assert.equal(point[1],art.origin[1]+(soleY-art.ground)*art.scale);
            assert.ok(Math.abs((point[2]-point[1])-(legacy.feet[foot][2]-legacy.feet[foot][1]))<1e-9);
            assert.equal(point[3],legacy.feet[foot][3]);
          }
        }
      }
      const alternate={...look,headStyle:sex?'f-bun':'m-long-beard',build:2,hat:3};
      assert.ok(TwoBody.supports(alternate));
      for(let direction=0;direction<8;direction++)for(const state of ['idle','sit']){
        const legacy=fit.states[state].frames[View.sourceDirection(direction,painted)][0];
        const pose=TwoBody.motion(art,alternate,state,direction,0,legacy);
        const wider=TwoBody.widen(pose,alternate.build,art.origin[0]);
        assert.ok(pose.fittedBody&&pose.file.startsWith('painted-two-body/'));
        assert.equal(wider.bodyScale,1.15);
        assert.equal(wider.head[2],pose.head[2]);
      }
      assert.ok(TwoBody.doll(art,alternate,fit.doll).fittedBody);
    }
  }
});

test('painted body and equipment banks match logical world headings',()=>{
  const {painted}=vm.runInNewContext(read('game/src/artpainted.js').toString()+';ArtData;',{ArtData:{},atob});
  const moves=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
  const body=painted.combos[1], cloak=painted.slots[0].cloak['cloak-wool'];
  for(const [heading,[dx,dy]] of moves.entries()){
    assert.equal(NPC.direction(dx,dy),heading);
    const source=View.sourceDirection(heading,painted);
    assert.equal(painted.sourceDirections[source],heading,'atlas heading '+heading);
    for(const [state,bank] of Object.entries(body.states)){
      const frame=bank.frames[source][0], layer=cloak.states[state].frames[source][0];
      assert.deepEqual(layer.head,frame.head,state+' cloak alignment at heading '+heading);
    }
    for(const state of ['walk','run']){
      const cycle=body.states[state].frames[source];
      // Summing both feet across the cycle separates the facing from individual foot turns.
      const toes=cycle.reduce(([x,y],{sockets:{leftFoot,rightFoot}})=>[
        x+leftFoot.axis[0]+rightFoot.axis[0],y+leftFoot.axis[1]+rightFoot.axis[1],
      ],[0,0]).map(sum=>sum/cycle.length);
      if(dx)assert.ok(toes[0]*dx>.45,state+' toes must point along horizontal heading '+heading);
      if(dy)assert.ok(toes[1]*dy>.45,state+' toes must point along vertical heading '+heading);
    }
  }
});

test('independent gloves and boots select the matching fitted profile and keep cloth dye separate',()=>{
  const palette={shadow:'#263c51',mid:'#6885a0',light:'#d3e4f0'},a={combo:7,build:2,skin:1,cloth:'#cc2255',handMaterial:{family:'metal',palette},footMaterial:{family:'leather',palette}};
  assert.deepEqual(View.slotSources(a),[{id:8,index:30,outfit:4},{id:9,index:28,outfit:2}]);
  const pixels=new Uint8ClampedArray([180,145,110,255,160,140,120,255,185,140,105,255]),mask=new Uint8ClampedArray([8*24,0,0,255,9*24,0,0,255,4*24,0,0,255]);
  const result=View.tintPixels(pixels.slice(),mask,a);assert.notDeepEqual(result.slice(0,8),pixels.slice(0,8));assert.deepEqual(result.slice(8),pixels.slice(8));
});

test('named fitted slot banks retain identity and leather boot dyes do not recolor fixed trim',()=>{
  const bank={},art={slots:{5:{hands:{'hands-thief':bank},feet:{'feet-riding':bank},cloak:{'cloak-royal':bank}}}},
    a={combo:7,build:2,gear:{hands:'hands-thief',feet:'feet-riding',cloak:'cloak-royal'}};
  assert.deepEqual(View.slotSources(a,art).map(s=>[s.id,s.slot,s.bank]),[[8,'hands',bank],[9,'feet',bank],[10,'cloak',bank]]);
  const pixels=new Uint8ClampedArray([150,110,75,255,180,145,90,255]),mask=new Uint8ClampedArray([6*24,0,9*24,255,7*24,0,9*24,255]);
  const result=View.tintPixels(pixels.slice(),mask,{combo:1,footMaterial:{palette:{shadow:'#19374b',mid:'#386f99',light:'#b4d8ed'}}});
  assert.notDeepEqual(result.slice(0,4),pixels.slice(0,4));assert.deepEqual(result.slice(4),pixels.slice(4));
});

test('profile width changes preserve anatomical arm lengths and shared hand sizes',()=>{
  const {make}=require('../../arttools/painted_profiles'),mesh=require('./fixtures/character-fit-landmarks.json');
  const length=b=>Math.hypot(...b.end.map((n,i)=>n-b.start[i]));
  for(let sex=0;sex<2;sex++)for(let build=0;build<3;build++){
    const profile=make(mesh,sex,build);
    for(let i=0;i<mesh.bones.length;i++)if(/^(upperArm|foreArm|hand|finger)/.test(mesh.bones[i].name))assert.ok(Math.abs(length(profile.bones[i])-length(mesh.bones[i]))<1e-10,mesh.bones[i].name);
  }
});

test('committed painted art and coordinates retain their reviewed sources and encoder inputs',()=>{
  for(const file of ['arttools/painted_release_manifest.json','arttools/painted_heads_manifest.json']){
    const manifest=JSON.parse(read(file));
    for(const f of manifest.inputs)assert.equal(hash(read(f.path).toString().replaceAll('\r\n','\n')),f.sha256,f.path+' requires reviewed replay');
    for(const f of manifest.files){const b=read('game/'+f.path);assert.equal(b.length,f.size,f.path);assert.equal(hash(b),f.sha256,f.path);}
    for(const f of [manifest.metadata,manifest.gaits].filter(Boolean))assert.equal(hash(read(f.path).toString().replaceAll('\r\n','\n')),f.sha256,f.path);
  }
});

test('all thirty painted fittings have complete unclipped states, contact and attachment metadata',()=>{
  const {painted}=vm.runInNewContext(read('game/src/artpainted.js').toString()+';ArtData;',{ArtData:{},atob}),gaits=require('../src/painted_gaits'),states=['idle','walk','run','swing','swingtwo','thrust','thrusttwo','bow','cast','book','crossbow','block','hit','fall','sit'];
  const manifest=JSON.parse(read('arttools/painted_release_manifest.json')),files=new Map(manifest.files.map(f=>[f.path.slice(4),f]));
  assert.equal(Object.keys(painted.combos).length,30);assert.equal(painted.frames,24);
  assert.equal(painted.directions,8);assert.equal(painted.actions,12);assert.equal(painted.profileGaits.length,6);
  for(const kind of ['walk','run']){assert.equal(painted.gaits[kind].stride,gaits[kind].stride);assert.equal(painted.gaits[kind].cadence,gaits[kind].cadence);}
  for(const [id,body]of Object.entries(painted.combos)){
    assert.equal(Profiles.index({combo:body.sex*5+body.outfit+1,build:body.build}),+id);
    assert.deepEqual(Object.keys(body.states).sort(),states.slice().sort());
    for(const [state,bank]of Object.entries(body.states)){
      const file=files.get(bank.file);assert.ok(file,bank.file);assert.equal(bank.frames.length,8);
      for(const row of bank.frames){assert.equal(row.length,['idle','sit'].includes(state)?1:['walk','run'].includes(state)?24:12);
        for(const f of row){assert.ok([...f.r,...f.m,...f.offset,...f.origin,...f.head,...f.hands].every(Number.isFinite));assert.equal(f.hands.length,4);assert.ok(f.head[2]>(state==='fall'?5:8)&&f.head[2]<12,'Measured skull width, including foreshortened fallen heads, must fit 48px/m');assert.equal(Object.keys(f.sockets).length,10);
          for(const [x,y,w,h]of [f.r,f.m])assert.ok(x>=1&&y>=1&&w>1&&h>1&&x+w<file.dimensions[0]&&y+h<file.dimensions[1]);
          assert.ok(f.offset[0]>0&&f.offset[1]>0&&f.offset[0]+f.r[2]<256&&f.offset[1]+f.r[3]<256);
          if(['walk','run'].includes(state)){assert.equal(f.feet.length,2);assert.equal(f.flight,f.supports.length===0);for(const foot of f.feet)assert.ok(foot.length===4&&foot.every(Number.isFinite));}
        }
      }
    }
    assert.ok(body.doll.head[2]>30&&body.doll.head[2]<65,'Measured frontal skull width');assert.ok(body.doll.hands.every(([x,y])=>x>20&&x<280&&y>200&&y<320));
  }
  for(let profile=0;profile<6;profile++){
    const catalog=painted.slots[profile];
    for(const [slot,ids]of Object.entries({hands:['hands-leather','hands-thief','hands-plated','hands-gilded','dojo-5'],feet:['feet-leather','feet-riding','feet-steel','feet-gilded'],cloak:['cloak-wool','cloak-travelling','cloak-silk','cloak-royal','relic-u_b4','relic-u_r4','relic-u_r8','relic-u_w7'],armor:['armor-knights-plate']})){
      assert.deepEqual(Object.keys(catalog[slot]).sort(),ids.slice().sort());
      for(const id of ids){const item=catalog[slot][id];assert.ok(files.has(item.doll.file));
        assert.deepEqual(Object.keys(item.states).sort(),states.slice().sort());
        for(const [state,bank]of Object.entries(item.states)){assert.ok(files.has(bank.file),bank.file);assert.equal(bank.frames.length,8);
          for(const row of bank.frames){assert.equal(row.length,['idle','sit'].includes(state)?1:['walk','run'].includes(state)?24:12);for(const frame of row)assert.ok([...frame.r,...frame.m,...frame.offset,...frame.head].every(Number.isFinite));}
        }
      }
    }
  }
  const heads=require('../src/artpaintedheads');assert.deepEqual(heads.map(s=>s.styles.length),[12,12]);
  for(const atlas of heads)for(const style of atlas.styles){assert.equal(style.directions.length,6);for(const [direction,f]of style.directions.entries()){assert.equal(f.direction,direction);assert.ok(f.anchor.every(Number.isFinite));const[x,y,w,h]=f.rect;assert.ok(x>0&&y>0&&x+w<atlas.size[0]&&y+h<atlas.size[1]);}}
});

test('each current hairstyle has full wardrobe, fitted action and paper-doll sources', () => {
  const context=vm.createContext({ArtData:{}});
  vm.runInContext(read('game/src/artpaintedtwo.js').toString(),context);
  vm.runInContext(read('game/src/artpaintedcuts.js').toString(),context);
  const art=context.ArtData.twoBodyMovement, actions=['swing','swingtwo','thrust','thrusttwo','bow',
    'crossbow','cast','book','block','hit','fall'];
  assert.deepEqual(Object.keys(art.cuts).sort(),['long','ponytail','short','shoulder']);
  assert.equal(TwoBody.hairstyle(0,'m-moustache'),'shoulder');
  assert.equal(TwoBody.hairstyle(1,'f-bun'),'ponytail');
  assert.equal(TwoBody.hairstyle(0,'long'),'shoulder');
  assert.equal(TwoBody.hairstyle(1,'short'),'ponytail');
  assert.equal(TwoBody.hairstyle(0,'short'),'short');
  assert.equal(TwoBody.hairstyle(1,'long'),'long');
  assert.equal(TwoBody.hairstyle(0,'gathered'),'gathered');
  assert.equal(TwoBody.hairstyle(1,'gathered'),'ponytail');
  const files=new Set();
  for(const [style,bank] of Object.entries(art.cuts)){
    const body=['ponytail','long'].includes(style)?1:0;
    const long=style==='shoulder'||style==='long';
    for(let outfit=0;outfit<6;outfit++){
      const appearance={combo:body*5+Math.min(outfit+1,5),hairstyle:style,
        armorGear:outfit===5?'armor-knights-plate':null};
      const name=TwoBody.outfit(appearance),sources=TwoBody.sourceFiles(art,appearance,['walk','run','idle','sit']);
      for(const part of [name+'-'+body+'-',name+'-idle-'+body+'-',name+'-sit-'+body+'-','doll-'+name+'-'+body+'.webp'])
        assert.ok(sources.some(file=>file.split('/').at(-1).startsWith(part)),style+'/'+part);
      for(const file of sources){
        assert.equal(file.startsWith('painted-cuts/'+style+'/'),long,style+'/'+name);
        files.add(file);
      }
      if(long){
        assert.equal(Object.keys(bank.banks[name]).length,64,style+'/'+name);
        assert.equal(Object.keys(bank.static[name].idle).length,5,style+'/'+name);
        assert.equal(Object.keys(bank.static[name].sit).length,5,style+'/'+name);
        assert.ok(bank.dolls[name].palms.every(p=>p.every(n=>typeof n==='boolean'||Number.isFinite(n))));
      }
    }
    assert.deepEqual(Object.keys(bank.actions).sort(),actions.slice().sort());
    for(const action of actions)for(let direction=0;direction<8;direction++)for(let phase=0;phase<12;phase++){
      const frame=TwoBody.actionSource(art,{combo:body*5+1,hairstyle:style},action,direction,phase);
      assert.ok(frame?.file.startsWith('painted-cuts/'+style+'/'),[style,action,direction,phase].join('/'));
      assert.ok(frame.r[2]>0&&frame.r[3]>0&&frame.offset.every(Number.isFinite));
      files.add(frame.file);
    }
  }
  for(const file of files)assert.ok(fs.existsSync(path.join(root,'game/art',file)),file);
});

test('retired character mesh and generator stay out of character source',()=>{
  const paths=['game/src/human_mesh_data.js','arttools/human_mesh.py','arttools/human_mesh_sources.json',
    'arttools/human_sprites.js','arttools/painted_sprites.cjs','arttools/painted_heads.py'];
  for(const item of paths)assert.equal(fs.existsSync(path.join(root,item)),false,item);
  const landmarks=require('./fixtures/character-fit-landmarks.json');
  assert.equal(landmarks.triangles.length,0);
  assert.ok(landmarks.materials.length<180);
  const files=['painted_release_manifest','human_sprites_manifest','painted_sprites_manifest','painted_heads_manifest'];
  const historical=new Set(files.flatMap(file=>JSON.parse(read('arttools/'+file+'.json')).retiredInputs.map(input=>input.path)));
  assert.deepEqual([...historical].sort(),paths.sort());
});
