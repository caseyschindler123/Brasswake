const fs=require('node:fs/promises');
const {test,expect}=require('@playwright/test');
const {open}=require('./dev-helper');
const {observeErrors,screenshot}=require('./flow');
const {isRetiredArt}=require('../../retired-art');

test('painted release · hair fits the six bodies on dolls and directional poses', async ({page}, info) => {
  await open(page);
  const result = await page.evaluate(async () => {
    Scene.pause();
    await CharacterBank.wait();
    const view = Scene.debug();
    const canvas = (width, height) => Object.assign(document.createElement('canvas'), {width, height});
    const doll = canvas(300, 450);
    const sheet = canvas(1040, 42 * 118);
    const g = sheet.getContext('2d');
    g.fillStyle = '#e8e1d2';
    g.fillRect(0, 0, sheet.width, sheet.height);
    const states = [-1, 0, 5, 10, 13, 16, 19, 20, 22, 23];
    let dolls = 0, poses = 0;
    async function ready(read, label) {
      const end = performance.now() + 5000;
      do {
        const image = read();
        if (image) return image;
        await new Promise(requestAnimationFrame);
      } while (performance.now() < end);
      throw Error('Missing ' + label);
    }
    for (const body of [0, 1]) for (const tone of ['standard', 'dark', 'light']) {
      for (const [hairstyle, label] of PaintedTwoBody.hairstyles(body)) for (const covered of [false, true]) {
        const look = {...__bw.HOST.app(), combo:body*5+1, build:0, skinTone:tone,
          hairstyle, hc:['#2e1c10','#8f5e34'], hat:covered ? 2 : -1, wpn:-1,
          gear:PaintedGear.resolve(covered ? {hat:2,wpn:-1} : {wpn:-1}),
          armorGear:null, shield:-1};
        look.key = JSON.stringify(look);
        const top = dolls * 118;
        g.fillStyle = '#332b23';
        g.font = '16px sans-serif';
        g.fillText([body ? 'Woman' : 'Man', tone, label, covered ? 'helmet' : 'free'].join(' · '), 12, top+20);
        await ready(() => Scene.drawDoll(doll, look), look.key);
        const [y, x] = view.paintedDollFitting(look).head;
        g.drawImage(doll, x-44, y-24, 88, 84, 12, top+25, 88, 84);
        dolls++;
        for (let source = 0; source < 8; source++) {
          const rows = body === 0 && tone === 'dark' ? states : [-1];
          for (const row of rows) {
            const sprite = await ready(() => {
              const image = view.npcFrame(look, {row, frame:0, source});
              return image?.paintedTwoBody && image.integratedHair && !image.pendingParts ? image : null;
            }, [look.key, row, source].join('/'));
            poses++;
            if (row !== -1) continue;
            const [crown, center] = sprite.anchor;
            g.save();
            g.translate(130 + source*113, top+28);
            g.beginPath();
            g.rect(0, 0, 100, 78);
            g.clip();
            g.imageSmoothingEnabled = false;
            g.drawImage(sprite, 50-center*4, 25-crown*4, sprite.width*4, sprite.height*4);
            g.restore();
          }
        }
      }
    }
    return {dolls, poses, image:sheet.toDataURL()};
  });
  expect(result).toMatchObject({dolls:42, poses:912});
  const path = info.outputPath('hair-fits.png');
  await fs.writeFile(path, Buffer.from(result.image.split(',')[1], 'base64'));
  await info.attach('hair-fits', {path, contentType:'image/png'});
});

test('painted release · idle rear-quarter women retain both shirt and leather shoulders',async({page})=>{
 await open(page);
 await page.waitForFunction(()=>window.__bw?.HOST?.app && Scene.debug().world?.ents?.length);
 const checked=await page.evaluate(async()=>{
  Scene.pause();
  const out=document.createElement('canvas');
  out.width=300;out.height=220;
  const g=out.getContext('2d',{willReadFrequently:true});
  let coverage=0;
  for(const combo of [6,8])for(const skinTone of ['standard','dark','light'])for(const source of [3,5]){
   const a={...__bw.HOST.app(),combo,skinTone,skin:1,build:0,height:1,hairstyle:'bald',wpn:-1,hat:-1,
    shield:-1,gear:PaintedGear.resolve({wpn:-1}),armorGear:null};
   a.key=JSON.stringify(a);
   let sprite;
   const end=performance.now()+5000;
   do{
    sprite=Scene.debug().npcFrame(a,{source,frame:0,progress:.00625,row:-1});
    if(sprite?.paintedTwoBody&&!sprite.pendingParts)break;
    await new Promise(requestAnimationFrame);
   }while(performance.now()<end);
   if(!sprite?.paintedTwoBody||sprite.pendingParts)throw Error('Missing rear-quarter idle');
   g.clearRect(0,0,300,220);
   g.drawImage(sprite,150-Math.round(sprite.originX),200-Math.round(sprite.originY));
   // At this native foot origin the five rows cross the two real shoulder seams.
   const d=g.getImageData(128,141,47,5).data;
   for(let y=0;y<5;y++){
    const filled=[];
    for(let x=0;x<47;x++)if(d[(y*47+x)*4+3]>128)filled.push(x);
    if(filled.length<8 || filled.at(-1)-filled[0]+1!==filled.length){
     throw Error('Missing shoulder coverage '+[combo,skinTone,source,y].join('/'));
    }
   }
   coverage++;
  }
  return coverage;
 });
 expect(checked).toBe(12);
});

test('painted release · townspeople, ship crew and human encounters use fitted art including the arrival portrait',async({page},info)=>{
 const errors=observeErrors(page),retired=new Set(),speakerArt=new Set();
 page.on('request',request=>{
  const path=new URL(request.url()).pathname;
  if(/\/art\/p\//.test(path))speakerArt.add(path);
  const at=path.indexOf('/art/');
  if(at>=0&&isRetiredArt(path.slice(at+1)))retired.add(path);
 });
 await open(page);
 const result=await page.evaluate(async()=>{
  Scene.pause();
  const view=Scene.debug();
  const town=view.world.ents.filter(e=>['npc','stablekeep','venuefolk','ferry','banker','rival'].includes(e.kind));
  const roster=view.world.ents.filter(entity=>NpcAppearance.isHuman(entity));
  const unresolved=roster.filter(entity=>!entity.npcLook||!PaintedIdentity.file(entity.npcLook)).map(entity=>entity.name);
  const names=['Ilse Fenn','Tam Osk','Road Bandit','Smuggler'];
  const actors=names.map(name=>view.world.ents.find(e=>e.name===name));
  if(view.world.ents.some(e=>e.kind==='boss'))throw Error('Unexpected examiner in the current world');
  const historical={name:'Varrick Stone',kind:'boss',r:1};
  historical.npcLook=NpcAppearance.describe(historical);
  actors.push(historical);
  const check=async(e)=>{
   if(!e?.npcLook)throw Error('Missing human appearance');
   const look=e.npcLook,row=e.venueSeated?23:-1,gait=row===23?'sit':'idle';
   let frame;
   const deadline=performance.now()+5000;
   do {
    frame=view.npcFrame(look,{row,source:6,frame:0},e);
    if(frame?.paintedTwoBody&&frame.gait===gait&&!frame.pendingParts)break;
    await new Promise(requestAnimationFrame);
   } while(performance.now()<deadline);
   if(!frame?.paintedTwoBody||frame.pendingParts||frame.gait!==gait)throw Error('Missing fitted '+e.name);
   const portrait=new Image();
   portrait.src=await Scene.humanPortrait(look,e);
   await portrait.decode();
   return portrait.src;
  };
  const seated=town.find(e=>e.venueSeated);
  const portraits=await Promise.all(actors.concat(seated).map(check));
  Scene.enterShip('character-audit','walk');
  const crew=Scene.ents().filter(e=>e.shipPerson);
  for(const member of crew)await check(member);
  return {town:town.length,missing:town.filter(e=>!e.npcLook).map(e=>e.name),
   roster:roster.length,unresolved,crew:crew.length,portraits:new Set(portraits).size};
 });
 expect(result.town).toBeGreaterThan(100);
 expect(result.roster).toBeGreaterThan(500);
 expect(result).toMatchObject({missing:[],unresolved:[],crew:3,portraits:6});
 // The arrival can preload Tamsin's approved painting before the ship draws.
 for(const path of speakerArt)expect(path).toMatch(/\/art\/p\/named\/tamsin\.webp$/);
 expect([...retired]).toEqual([]);
 expect(errors).toEqual([]);
 await page.evaluate(()=>Scene.resume());
 await page.waitForFunction(()=>Scene.debug().map.ship.time>.9&&Scene.ents().some(e=>e.shipPerson&&e.rendered));
 await screenshot(page,info,'painted-ship-crew');
});

async function captureSwordSwing(){
  await CharacterBank.wait();
  const view=Scene.debug(),actor=view.P,appearance=__bw.HOST.app();
  const nextFrame=()=>new Promise(requestAnimationFrame);
  async function waitForFit(read,label){
    const deadline=performance.now()+6000;
    while(performance.now()<deadline){
      const value=read();
      if(value!=null)return value;
      await nextFrame();
    }
    throw Error('Fitted sword check did not load '+label);
  }
  const direction=await waitForFit(()=>{
    const image=view.heroPaintImage();
    if(image?.gait!=='idle'||image.pendingParts||!actor.spr?.attack8)return null;
    const heading=actor.spr.idle8.findIndex(frames=>frames[0]===image);
    return heading>=0?heading:null;
  },'the standing hero');
  const attack=actor.spr.attack8[direction];
  await waitForFit(()=>attack.every((image,phase)=>image?.gait==='swing'&&image.gaitFrame===phase&&!image.pendingParts)||null,'the sword frames');
  // Derive both supports directly from W30's original, unscaled pose bank.
  // Scene directions count through west. Western cuts are independent keys.
  const heading=['S','SW','W','NW','N','NE','E','SE'][direction];
  const weapon=appearance.gear?.weapon;
  const key=({w28:'arming',w29:'rapier',w30:'falchion',w31:'halberd'})[weapon]||weapon;
  const sex=Number(appearance.combo>5);
  const row=CharacterBank.data('bearing').rows.find(r=>r.sex===sex&&r.key===key&&r.act==='action');
  if(row?.part!=='edge29'||attack.length!==12||row.frames!==12)throw Error('Missing W30 sword slots');
  const poseId=(row.family==='cut'?'c':'')+(sex?'w':'m')+heading;
  const newer=CharacterBank.data('folio/edge29/poses.json')[poseId];
  const keys=newer||CharacterBank.data('folio/edge28/keys.json')[row.bank][heading];
  const total=row.ms.reduce((sum,n)=>sum+n,0);
  function verifySword(image,phase,progress=phase/12){
    let elapsed=0;
    // A positive sub-frame remainder can round 1 - remaining / duration
    // to exactly 1. The last painted hold includes that single endpoint.
    if(!Number.isFinite(progress)||progress<0||progress>1)throw Error('Invalid attack progress '+progress);
    const slot=progress===1?row.frames-1:row.ms.findIndex(ms=>(elapsed+=ms)>progress*total);
    const source=keys[slot],tag=image.weaponPose;
    if(!source||!image.characterStudy||tag?.n!==row.n||tag.cell!==slot)
      throw Error('Wrong W30 sword key at phase '+phase+' expected '+row.n+'/'+slot+' got '+JSON.stringify(tag));
    const expected=[source.foot,source.front].map(([x,y])=>[(x-row.width/2)*72/174,(y-source.floor)*72/174]);
    const supports=image.supports.map(([x,y])=>[x-image.originX,y-image.originY]);
    if(supports.length!==2||supports.some(([x,y],index)=>!Number.isFinite(x+y)||
      Math.hypot(x-expected[index][0],y-expected[index][1])>1e-9))
      throw Error('Sword swing changed the packed foot contact at phase '+phase);
    return {phase,source:source.file||source.id,view:row.n,slot,supports};
  }
  const slots=attack.map((image,phase)=>verifySword(image,phase));
  verifySword(actor.spr.attackFrame(direction,1),11,1);
  const start=[actor.fx,actor.fy],samples=new Map();
  const deadline=performance.now()+6000;
  let contactImage;
  Scene.FX.swing('me',{fx:start[0]+1,fy:start[1]},'swords');
  if(!(actor.atk>0))throw Error('The equipped hero did not start a sword swing');
  // Capture the scene loop's actual draw phases. A wall-clock timer can run
  // after a cold render has already advanced the entire attack.
  while(actor.atk>0&&performance.now()<deadline){
    await nextFrame();
    if(!(actor.atk>0))break;
    const image=view.heroPaintImage(),phase=image?.gaitFrame;
    const drift=Math.hypot(actor.fx-start[0],actor.fy-start[1],actor.ax||0,actor.ay||0);
    if(drift>1e-9)throw Error('Sword swing added a second whole-body lunge at phase '+phase);
    if(image?.gait!=='swing'||image.pendingParts||image.fishingAuthored)throw Error('Expected a fitted sword swing at phase '+phase);
    const progress=1-actor.atk/actor.atkDuration;
    samples.set(phase,{...verifySword(image,phase,progress),drift});
    if(!contactImage&&phase>=4&&phase<=8)contactImage=image.toDataURL();
  }
  if(actor.atk>0||samples.size<2||!contactImage)throw Error('The fitted sword swing did not reach contact and finish');
  return {direction,weapon,slots,phases:[...samples.values()],contactImage};
}

test('painted release · representative equipment and battle attachments survive play',async({page},info)=>{
 const errors=observeErrors(page);await open(page);
 const {contactImage,...attack}=await page.evaluate(captureSwordSwing);
 expect(attack.slots).toHaveLength(12);
 expect(attack.weapon).toMatch(/^w\d+$/);
 await info.attach('painted-sword-contact',{body:Buffer.from(contactImage.split(',')[1],'base64'),contentType:'image/png'});
 await info.attach('painted-sword-phases',{body:JSON.stringify(attack),contentType:'application/json'});
 const result=await page.evaluate(async()=>{
  const base={...__bw.HOST.app(),combo:5,build:1,hat:2,wpn:27,wkind:'crossbow',style:'thrust',shield:-1,gear:null,cloth:'#4d6684'},
   gear=PaintedGear.resolve({wpn:27,hat:2,hands:{name:'Plated Gauntlets'},feet:{name:'Riding Boots'},cloak:{name:'Travelling Cloak'}}),a={...base,gear};a.key=JSON.stringify(a);
  const canvas=Object.assign(document.createElement('canvas'),{width:900,height:620}),g=canvas.getContext('2d');g.fillStyle='#eadbbd';g.fillRect(0,0,900,620);document.body.append(canvas);canvas.style.display='none';
  let ready=false;const doll=Object.assign(document.createElement('canvas'),{width:300,height:450});document.body.append(doll);doll.style.display='none';
  for(let n=0;n<200&&!ready;n++){ready=Scene.drawDoll(doll,a);if(!ready)await new Promise(r=>setTimeout(r,25));}
  if(!ready)throw Error('Equipped doll did not load');g.drawImage(doll,0,0);
  const states=[['walk',0,16],['run',5,16],['sit',23,0],['crossbow',13,6],['block',22,6],['hit',20,6]];let frames=0;
  for(let i=0;i<states.length;i++)for(const [j,source]of [0,2,4,6].entries()){
   const [state,row,frame]=states[i],pose={row,source,frame},end=performance.now()+6000;let im;
   while(((im=Scene.debug().npcFrame(a,pose))?.gait!==state||im?.pendingParts)&&performance.now()<end)await new Promise(requestAnimationFrame);
   if(!im||im.gait!==state||!im.anchor.every(Number.isFinite)||im.width>=256||im.height>=256)throw Error('Invalid fitted action '+state+'/'+source);
   if(!im.characterStudy||!im.integratedHair)throw Error('Missing integrated fitted art '+state+'/'+source);
   if(['walk','run','crossbow'].includes(state)){
    const expected=CharacterBank.data('bearing').rows.find(r=>r.key==='w27'&&!r.sex&&r.act===(state==='crossbow'?'action':state));
    if(!expected||im.weaponPose?.n!==expected.n)throw Error('Expected W30 crossbow in '+state+'/'+source);
    if(state==='crossbow'&&source===4){
     // At rear full draw both grips are behind the skull. The closed
     // helmet and collar must remain connected through the neck.
     const p=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
     const x=Math.round(im.originX),floor=Math.round(im.originY);
     for(let y=floor-65;y<floor-42;y++){
      let filled=0;
      for(let u=x-9;u<=x+9;u++)if(p[(y*im.width+u)*4+3]>128)filled++;
      if(filled<3)throw Error('Interrupted rear crossbow neck at '+(floor-y));
     }
    }
   }
   g.drawImage(im,350+i*85-im.originX,115+j*125-im.originY);frames++;
  }
  const catalog=Object.entries({...ArtData.paintedGear.entries,...ArtData.reviewedArmory.entries})
    .filter(([id])=>!id.endsWith('-side')&&!id.endsWith('-back'))
    .map(([id,e])=>[id,{name:e.name,slot:id.startsWith('w')?'weapon':undefined,v:/^w[0-9]+$/.test(id)?Number(id.slice(1)):undefined}]);
  for(const [,item] of catalog)CharacterPortrait.equipmentIcon(item);
  await CharacterBank.wait();
  const missing=catalog.filter(([,item])=>!CharacterPortrait.equipmentIcon(item)).map(([id])=>id);
  const gloves=ArtData.painted.slots[1].hands,feet=ArtData.painted.slots[1].feet;
  for(const id of ['hands-leather','hands-thief','hands-plated','hands-gilded','dojo-5'])if(!gloves[id])throw Error('Missing fitted gloves '+id);
  for(const id of ['feet-leather','feet-riding','feet-steel','feet-gilded'])if(!feet[id])throw Error('Missing fitted boots '+id);
  doll.remove();canvas.remove();return{frames,missing,gear,image:canvas.toDataURL(),directions:ArtData.painted.directions,actions:ArtData.painted.actions};
 });
 expect(result).toMatchObject({frames:24,missing:[],directions:8,actions:12,gear:{weapon:'w27',head:'head-2',hands:'hands-plated',feet:'feet-riding',cloak:'cloak-travelling'}});
 const file=info.outputPath('painted-release-fit.png');await fs.writeFile(file,Buffer.from(result.image.split(',')[1],'base64'));await info.attach('painted-release-fit',{path:file,contentType:'image/png'});
 const equipped=await page.evaluate(()=>{
  Dev.skills({archery:80});
  const slots=['weapon','armor','head','hands','feet','cloak'];
  const items=slots.map(slot=>Dev.grant(slot==='weapon'
    ? {slot,weapon:'archery',rarity:'legendary',tier:8,variant:27,equip:false}
    : {slot,rarity:'epic',tier:8,equip:false}));
  const {S,ACT,HOST}=__bw;
  const requirement=Math.max(...items.map(item=>AdvancementRewards.equipLevel(item,EquipmentRules.materialOf(item))));
  const current=CharacterLevels.view(S);
  if(!current.ok)throw Error('Invalid equipment fixture character');
  if(current.level<requirement)S.progression.xp=CharacterLevels.table[requirement-1].totalXp;
  const advanced=CharacterLevels.view(S);
  if(!advanced.ok||advanced.level<requirement)throw Error('Equipment fixture does not meet the granted items’ level requirement');
  for(const item of items)ACT.equip({id:item.id});
  return {gear:HOST.app().gear,missing:items.filter(item=>S.eq[item.slot]!==item.id).map(item=>item.slot)};
 });
 expect(equipped.missing).toEqual([]);
 expect(equipped.gear.weapon).toBe('w27');
 for(const slot of ['head','hands','feet','cloak'])expect(equipped.gear[slot]).toBeTruthy();
 await page.locator('#nav [data-t=bag]').click();await page.locator('#doll').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('#doll')?.getContext('2d').getImageData(150,100,1,1).data[3]>0);await screenshot(page,info,'painted-release-hero');
 await page.locator('[data-menu-page="bag.items"]:visible').getByRole('button',{name:'Close',exact:true}).click();await screenshot(page,info,'painted-release-world');expect(errors).toEqual([]);
});

test('painted release · all hairstyles render the six outfits and equipped actions',async({page},info)=>{
 const errors=observeErrors(page);await open(page);
 const result=await page.evaluate(async()=>{
  Scene.pause();await CharacterBank.wait();
  const view=Scene.debug(),create=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
  const styleCounts=[0,1].map(body=>PaintedTwoBody.hairstyles(body).length);
  const board=create(1080,(styleCounts[0]+styleCounts[1])*490),g=board.getContext('2d');
  g.fillStyle='#e8e1d2';g.fillRect(0,0,board.width,board.height);
  const base={...__bw.HOST.app(),build:0,skin:1,hc:['#2e1c10','#8f5e34'],glow:null,hat:-1,shield:-1,fx:null};
  const item={wpn:1,hands:{name:'Leather Gloves'},feet:{name:'Riding Boots'},cloak:{name:'Travelling Cloak'}};
  const outfits=['Tunic','Dyed robe','Leather and cloak','Mail','Tempered Steel','Knight’s Plate'];
  const samples=[[-1,'idle',6,0],[23,'sit',6,0],[0,'walk',6,6],[5,'run',5,16],[10,'swing',2,6]];
  const stool=new Image();stool.src='art/kit/k1.webp';await stool.decode();
  const stoolRect=ArtData.kit.k1.f_stool;
  let checked=0,dyedLeather=0;
  for(let actor=0;actor<2;actor++)for(const [look,[hairstyle,styleLabel]]of PaintedTwoBody.hairstyles(actor).entries())for(const [col,label]of outfits.entries()){
    const appearance={...base,combo:actor*5+Math.min(col+1,5),hairstyle,
      gear:PaintedGear.resolve(col===2?item:{wpn:1}),wpn:1,wkind:'sword',cloth:col===1?'#384369':null,
      armorMaterial:col===4?EquipmentRules.MATERIALS.tempered:null,armorGear:col===5?'armor-knights-plate':null};
    appearance.key=JSON.stringify(appearance);
    const x=col*180,y=((actor?styleCounts[0]:0)+look)*490;
    const doll=create(300,450);doll.hidden=true;document.body.append(doll);
    const deadline=performance.now()+6000;
    while(!Scene.drawDoll(doll,appearance)&&performance.now()<deadline)await new Promise(requestAnimationFrame);
    const fit=view.paintedDollFitting(appearance),[headY,headX]=fit.head;
    if(!Scene.drawDoll(doll,appearance)||fit.source!==CharacterIdentity.paths(CharacterIdentity.resolve(appearance))[0]||
       !CharacterBank.image(fit.source)||!doll.getContext('2d').getImageData(headX,headY+12,1,1).data[3]||
       !doll.getContext('2d').getImageData(150,110,1,1).data[3])throw Error('Missing doll for '+label+' '+hairstyle);
    if(col===2&&(hairstyle==='shoulder'||hairstyle==='long')){
      const silver={...appearance,hc:['#676767','#e5e5e5']},context=doll.getContext('2d');
      // The W26 clasp sits above the leather shoulder. Both former crops
      // fell outside the fitted 300 x 450 W23 body, with no opaque pixels.
      const leather=[actor?106:100,actor?180:165,16,13];
      const uncolored=context.getImageData(...leather).data;
      const crown=view.paintedDollFitting(appearance).head[0];
      const chestnut=context.getImageData(139,crown+3,22,10).data;
      await Promise.all(CharacterIdentity.paths(CharacterIdentity.resolve(silver)).map(CharacterBank.load));
      if(!Scene.drawDoll(doll,silver))throw Error('Missing tinted leather doll for '+hairstyle);
      const colored=context.getImageData(...leather).data;
      if(!uncolored.some((value,i)=>i%4===3&&value>230)||uncolored.some((value,i)=>value!==colored[i]))
        throw Error('Hair dye changed the leather shoulder for '+hairstyle);
      if(!context.getImageData(139,crown+3,22,10).data.some((value,i)=>Math.abs(value-chestnut[i])>12))
        throw Error('Hair dye did not reach the crown for '+hairstyle);
      Scene.drawDoll(doll,appearance);dyedLeather++;
    }
    g.fillStyle='#332b23';g.font='14px sans-serif';g.fillText(label+(col===0?' · '+styleLabel:''),x+8,y+19);g.drawImage(doll,x+81,y+30,99,149);doll.remove();checked++;
    for(const [j,[row,state,source,frame]]of samples.entries()){
      const deadline=performance.now()+6000;let image;
      do {
        image=view.npcFrame(appearance,{row,source,frame});
        if(image?.gait===state&&image.paintedTwoBody&&!image.pendingParts)break;
        await new Promise(requestAnimationFrame);
      } while(performance.now()<deadline);
      if(image?.gait!==state||!image.paintedTwoBody||!image.integratedHair||image.pendingParts)throw Error('Missing '+hairstyle+' '+label+' '+state);
      if(hairstyle==='braid'&&col===2&&state==='run'){
        const control={...appearance,hairstyle:'ponytail',key:appearance.key+'-cloak-control'};
        await Promise.all(CharacterIdentity.paths(CharacterIdentity.resolve(control)).map(CharacterBank.load));
        const ponytail=view.npcFrame(control,{row,source,frame});
        if(!ponytail?.paintedTwoBody||ponytail.pendingParts)throw Error('Missing ponytail cloak control');
        const nape=sprite=>{
          const cell=create(48,48),ctx=cell.getContext('2d');
          const [top,center,span]=sprite.anchor;
          ctx.drawImage(sprite,24-center,4-top);
          return ctx.getImageData(18,4+Math.floor(span*1.15),12,Math.ceil(span*.77)).data;
        };
        const braided=nape(image),tied=nape(ponytail);
        if(!braided.some((channel,i)=>Math.abs(channel-tied[i])>14))
          throw Error('The rear cloak hid the low braid');
      }
      const anchorX=x+40+(j>2?86:0),anchorY=y+100+(j>2?190+(j-3)*96:j*96);
      if(row===23)g.drawImage(stool,...stoolRect,anchorX-17,anchorY-31,33,39);
      g.drawImage(image,anchorX-image.originX,anchorY-image.originY);checked++;
    }
  }
  const limits=view.npcCache();
  return {checked,dyedLeather,limits,image:board.toDataURL()};
 });
 expect(result.checked).toBe(252);
 expect(result.dyedLeather).toBe(2);
 expect(result.limits.assetBytes).toBeLessThanOrEqual(result.limits.assetLimit);
 expect(result.limits.frames).toBeLessThanOrEqual(result.limits.limit);
 const path=info.outputPath('two-body-wardrobe.png');
 await fs.writeFile(path,Buffer.from(result.image.split(',')[1],'base64'));
 await info.attach('two-body-wardrobe',{path,contentType:'image/png'});
 expect(errors).toEqual([]);
});
