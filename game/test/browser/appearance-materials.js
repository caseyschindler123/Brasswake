const fs=require('node:fs/promises');
const {test,expect}=require('@playwright/test');
const {open}=require('./dev-helper');
const {registeredPage}=require('./menu-helpers');
const {observeErrors,screenshot}=require('./flow');

test('diagonal headwear uses its fitted quarter in all four running directions',async({page},info)=>{
  const errors=observeErrors(page);
  await open(page);
  const result=await page.evaluate(async()=>{
    Scene.pause();
    const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
    const board=make(784,920), pen=board.getContext('2d');
    pen.fillStyle='#e6d9c5';
    pen.fillRect(0,0,board.width,board.height);
    pen.font='13px sans-serif';
    const current=__bw.HOST.app();
    const fixture=Scene.debug();
    const rows=['head-0','head-1','head-2','head-3','head-4','head-5','dojo-8'];
    const directions=[7,1,5,3];
    const original=CanvasRenderingContext2D.prototype.drawImage;
    const used=[];
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      if(source instanceof HTMLImageElement && source.src.includes('/characters/') && source.naturalWidth===768 && source.naturalHeight===640) {
        used.push({file:new URL(source.src).pathname.split('/').at(-1),rect:args.slice(0,4),mode:this.globalCompositeOperation});
      }
      return Reflect.apply(original,this,[source,...args]);
    };
    const checks=[];
    try {
      const hats=['leather','head-1','steel','head-3','head-4','head-5','dojo-8'];
      for(const [row,id] of rows.entries()) {
        for(const [body,combo] of [1,6].entries()) {
          for(const [column,direction] of directions.entries()) {
            const gear=id==='dojo-8'?{...PaintedGear.resolve(),relic:id}:{...PaintedGear.resolve(),head:id};
            const appearance={...current,combo,gear,hat:-1,wpn:-1,wkind:'',shield:-1,headMaterial:null,cloth:null,skinTone:'standard',
              armorMaterial:null,armorGear:null,hc:['#2e1c10','#8f5e34'],hairstyle:body?'ponytail':'short',key:['quarter',combo,id,direction].join('|')};
            const pose={row:5,source:direction,frame:3};
            const profile=body?'woman-standard':'man-standard';
            // W26 uses complete heads. Cell 2 is front quarter and cell 4 is rear quarter.
            const file=profile+'-'+(body?'gathered':'short')+'-'+hats[row]+'.webp';
            const rectangle=column<2?[512,0,256,320]:[256,320,256,320];
            const source=await CharacterBank.load('folio/people/'+file);
            if(!source||source.naturalWidth!==768||source.naturalHeight!==640)throw Error('Missing headwear '+file);
            const start=used.length, deadline=performance.now()+8000;
            let image;
            do{
              image=fixture.npcFrame(appearance,pose);
              if(image?.gait==='run'&&!image.pendingParts)break;
              await new Promise(requestAnimationFrame);
            }while(performance.now()<deadline);
            const draws=used.slice(start).filter(draw=>draw.file===new URL(source.src).pathname.split('/').at(-1));
            // One contiguous source-over draw includes both upper coif and lower drape.
            const match=draws.some(({rect,mode})=>mode==='source-over'&&rect.every((value,i)=>value===rectangle[i]));
            checks.push({id,body,direction,ready:image?.gait==='run'&&!image.pendingParts,match});
            if(!image)continue;
            const x=(body*4+column)*98+49,y=row*130+103, scale=1.4;
            pen.drawImage(image,x-image.originX*scale,y-image.originY*scale,image.width*scale,image.height*scale);
          }
        }
        pen.fillStyle='#332b23';
        pen.fillText(ArtData.paintedGear.entries[id].name,5,row*130+119);
      }
    } finally { CanvasRenderingContext2D.prototype.drawImage=original; }
    return {checks,board:board.toDataURL()};
  });
  expect(result.checks).toHaveLength(56);
  expect(result.checks.filter(check=>!check.ready||!check.match)).toEqual([]);
  const output=info.outputPath('fitted-quarter-headwear.png');
  await fs.writeFile(output,Buffer.from(result.board.split(',')[1],'base64'));
  await info.attach('fitted-quarter-headwear',{path:output,contentType:'image/png'});
  expect(errors).toEqual([]);
});

test('all haircuts retain their face and fitted headwear on the paper doll and side gaits',async({page},info)=>{
  const errors=observeErrors(page);
  await open(page);
  const result=await page.evaluate(async()=>{
    Scene.pause();
    const create=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
    const styleCounts=[0,1].map(body=>PaintedTwoBody.hairstyles(body).length);
    const cellWidth=152, rowHeight=172, board=create(cellWidth*8,rowHeight*(styleCounts[0]+styleCounts[1]));
    const frame=Scene.debug(), pen=board.getContext('2d'), doll=create(300,450);
    const ctx=doll.getContext('2d',{willReadFrequently:true});
    // The W26 head includes face and hair. Recover visible strands against the registered
    // bald cell, excluding the same codec deltas that the identity painter ignores.
    const frontMask=async(profile,style,mode)=>{
      const hat=mode==='free'?'none':'steel';
      const pixels=async cut=>{
        const key='folio/people/'+profile+'-'+cut+'-'+hat+'.webp';
        const image=await CharacterBank.load(key);
        if(!image||image.width!==768||image.height!==640)throw Error('Missing '+key);
        const g=create(256,320).getContext('2d');
        g.drawImage(image,0,0);
        return g.getImageData(0,0,256,320).data;
      };
      const [hair,base]=await Promise.all([pixels(style),pixels('bald')]);
      function strands(x,y,w,h){
        let count=0;
        for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
          const k=4*(j*256+i);
          if(hair[k+3]>100 && [0,1,2,3].some(q=>Math.abs(hair[k+q]-base[k+q])>=36))count++;
        }
        return count;
      }
      // Original paired 18×25 temple windows, projected from the W26 (128,88) crown at 2×.
      return {left:strands(58,128,36,50),right:strands(160,128,36,50),face:strands(120,150,16,26)};
    };
    for(const profile of ['woman-standard','woman-light'])for(const style of ['loose','braid']){
      const {left,right,face}=await frontMask(profile,style,'free');
      if(Math.min(left,right)<25||Math.min(left,right)<.65*Math.max(left,right)||face!==0)
        throw Error('The frontal hairline leaves a gap or crosses the face for '+profile+' '+style+' '+JSON.stringify({left,right,face}));
    }
    for(const profile of ['man-dark','woman-dark']){
      const free=await frontMask(profile,'loose','free'), covered=await frontMask(profile,'loose','compressed');
      if(covered.left+covered.right>.45*(free.left+free.right))
        throw Error('Frontal Afro protrudes past the enclosing headwear for '+profile);
    }
    const options=[['Bare',{}],['Leather Cap',{head:'head-0'}],['Mail Coif',{head:'head-1'}],['Steel Helm',{head:'head-2'}],
      ['Cloth Hood',{head:'head-3'}],['Wizard’s Hat',{head:'head-4'}],['Silver Circlet',{head:'head-5'}],['Gale’s Laurel',{relic:'dojo-8'}]];
    const hues=[
      ['#1a1412','#5c4a3e'],['#2e1c10','#8f5e34'],['#3c1608','#c4602c'],['#5c4418','#ecd08a'],
      ['#3e3e3e','#cfcfcf'],['#8c8c8c','#ffffff'],['#4a2c14','#bc8c56'],
    ];
    const initial={...__bw.HOST.app(),armorGear:null,wpn:-1,shield:-1,hat:-1,fx:null,cloth:null};
    document.body.append(doll);doll.hidden=true;
    pen.fillStyle='#e8e1d2';pen.fillRect(0,0,board.width,board.height);
    pen.font='14px sans-serif';pen.fillStyle='#332b23';
    const combinations=[];
    let views=0;
    for(const [body,combo]of [5,10].entries()){
      for(const [look,[hairstyle,styleLabel]]of PaintedTwoBody.hairstyles(body).entries()){
        const y=((body?styleCounts[0]:0)+look)*rowHeight;
        const base={...initial,combo,hairstyle,build:look%3,hc:hues[5],skinTone:body?'light':'dark'};
        for(const [item,[name,gear]]of options.entries()){
          const a={...base,gear,key:[combo,hairstyle,name].join('|')};
          const deadline=performance.now()+6500;
          let drawn=Scene.drawDoll(doll,a);
          while(!drawn&&performance.now()<deadline){
            await new Promise(requestAnimationFrame);
            drawn=Scene.drawDoll(doll,a);
          }
          if(!drawn)throw Error('Missing doll for '+a.key);
          const [top,x,width]=CharacterPortrait.fitting(a).head;
          const chin=ctx.getImageData(Math.round(x),Math.round(top+width*1.28),1,1).data;
          if(chin[3]<180)throw Error('Missing jaw for '+a.key);
          pen.fillText(name,item*cellWidth+8,y+19);
          pen.drawImage(doll,x-49,Math.max(0,top-26),98,118,item*cellWidth+35,y+19,82,98);
          for(const [index,[row,gait]]of [[0,'walk'],[5,'run']].entries()){
            const end=performance.now()+6500;
            let image;
            do {
              image=frame.npcFrame(a,{row,source:6,frame:3});
              if(image?.gait===gait&&!image.pendingParts)break;
              await new Promise(requestAnimationFrame);
            }while(performance.now()<end);
            if(image?.gait!==gait||!image.integratedHair||image.pendingParts)throw Error('Missing '+gait+' for '+a.key);
            const z=1.15, px=item*cellWidth+30+index*75;
            pen.drawImage(image,px-image.originX*z,y+151-image.originY*z,image.width*z,image.height*z);
            views++;
          }
          combinations.push(a.key);
        }
        pen.fillText(styleLabel,8,y+167);
        const dyes=[];
        for(const [tone]of PaintedCharacterView.skinTones){
          for(const hc of hues){
            const a={...base,gear:{},skinTone:tone,hc};
            const until=performance.now()+6500;
            let drawn=Scene.drawDoll(doll,a);
            while(!drawn&&performance.now()<until){
              await new Promise(requestAnimationFrame);
              drawn=Scene.drawDoll(doll,a);
            }
            if(!drawn)throw Error('Tinted doll did not draw for '+tone);
            const [top,x,width]=CharacterPortrait.fitting(a).head;
            dyes.push(Array.from(ctx.getImageData(Math.round(x-width*.4),Math.round(top+width*.2),Math.round(width*.8),Math.round(width*1.15)).data).join(','));
          }
        }
        if(new Set(dyes).size!==21)throw Error('Missing a distinct skin/hair palette for '+hairstyle);
      }
    }
    const fitted={...initial,combo:10,hairstyle:'braid',build:2,skinTone:'light',hc:hues[0]};
    const capture=async(item,extras={})=>{
      const a={...fitted,gear:PaintedGear.resolve({head:item,...extras}),headMaterial:EquipmentRules.materialOf(item)};
      const deadline=performance.now()+6500;
      while(!Scene.drawDoll(doll,a)&&performance.now()<deadline)await new Promise(requestAnimationFrame);
      if(!Scene.drawDoll(doll,a))throw Error('Named headwear doll did not draw');
      return [a.gear,doll.toDataURL()];
    };
    for(const [name,gilded,id]of [['Steel Helm','Gilded Helm','head-2'],['Silver Circlet','Gilded Circlet','head-5']]){
      const [,source]=await capture({name,slot:'head'});
      const [gear,gold]=await capture({name:gilded,slot:'head'});
      if(gear.head!==id||source===gold)throw Error('Missing gilded fitting for '+name);
    }
    const [,bare]=await capture(null);
    const [monocle,lens]=await capture(null,{charm:{id:'u_b1',name:"Examiner's Monocle",slot:'charm',unique:true}});
    if(monocle.charm!=='relic-u_b1'||lens===bare)throw Error('Examiner’s Monocle did not fit the face');
    const helm={name:'Steel Helm',slot:'head'};
    const [,uncovered]=await capture(helm);
    const [,covered]=await capture(helm,{relic:{ic:'dz8'}});
    if(uncovered!==covered)throw Error('The laurel drew through an equipped helmet');
    doll.remove();
    return {combinations,views,board:board.toDataURL()};
  });
  expect(new Set(result.combinations).size).toBe(56);
  expect(result.views).toBe(112);
  const output=info.outputPath('all-cuts-headwear-fit.png');
  await fs.writeFile(output,Buffer.from(result.board.split(',')[1],'base64'));
  await info.attach('all-cuts-headwear-fit',{path:output,contentType:'image/png'});
  expect(errors).toEqual([]);
});

test('appearance · facial attachments and five visibly distinct material finishes retain real equipped figures',async({page},info)=>{
 const errors=observeErrors(page);await open(page);
 const result=await page.evaluate(async()=>{
  const create=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const draw=async a=>{a={...a,gear:PaintedGear.resolve({wpn:a.wpn,hat:a.hat,shieldIndex:a.shield})};const c=create(300,450);c.style.display='none';document.body.append(c);for(let n=0;n<100;n++){if(Scene.drawDoll(c,a))return c;await new Promise(r=>setTimeout(r,40));}throw Error('Paperdoll art not ready');};
  const base={...__bw.HOST.app(),armorGear:null,gear:null,combo:1,hair:-1,hat:-1,beard:-1,wpn:-1,shield:-1,glow:null,fx:null};
  const hairColours=[
    ['Black',['#1a1412','#5c4a3e']],['Brown',['#2e1c10','#8f5e34']],['Auburn',['#3c1608','#c4602c']],
    ['Blond',['#5c4418','#ecd08a']],['Grey',['#3e3e3e','#cfcfcf']],['White',['#8c8c8c','#ffffff']],
  ];
  const head=create(1080,1100),g=head.getContext('2d');g.fillStyle='#eadbbd';g.fillRect(0,0,head.width,head.height);g.font='14px sans-serif';
  for(let combo=1;combo<=10;combo++)for(const [n,[name,hc]]of hairColours.entries()){
    const c=await draw({...base,combo,build:1,hc}),[top,hx]=CharacterPortrait.fitting({...base,combo}).head;
    const x=n*180,y=(combo-1)*110;g.fillStyle='#302a21';g.fillText('Figure '+combo+' · '+name,x+4,y+15);
    g.drawImage(c,hx-40,top-5,80,90,x+42,y+18,82,90);c.remove();
  }
  const sheets=[['face-fitting',head.toDataURL()]],unique={};
  for(const [family,combo,wpn,wkind]of [['metal',5,1,'sword'],['wood',1,26,'bow'],['leather',3,-1,''],['cloth',2,-1,'']]){
    const materials=EquipmentRules.eligibleMaterials({slot:family==='wood'?'weapon':'armor',w:'archery',name:family==='metal'?'Plate Cuirass':family==='wood'?'Short Bow':family==='leather'?'Leather Jerkin':'Travelling Robe'},8);
    const plate=create(1500,660),q=plate.getContext('2d');q.fillStyle='#eadbbd';q.fillRect(0,0,1500,660);q.font='17px sans-serif';unique[family]=[];
    for(let n=0;n<materials.length;n++){const m=materials[n],appearance={...base,combo,wpn,wkind,armorMaterial:family==='wood'?null:m,weaponMaterial:wpn>=0?m:null},c=await draw(appearance);q.fillStyle='#302a21';q.fillText(m.name,n*300+15,24);q.drawImage(c,n*300,28);unique[family].push(c.toDataURL());c.remove();let sprite;for(let t=0;t<100;t++){sprite=Scene.debug().humanSprite(appearance);if(sprite)break;await new Promise(r=>setTimeout(r,40));}if(!sprite)throw Error('Moving equipment not ready');for(const [j,direction]of [0,6,7].entries()){let im;for(let t=0;t<100;t++){im=sprite.r8[direction][16];if(im?.gait==='run'&&!im.pendingParts)break;await new Promise(r=>setTimeout(r,40));}if(im?.gait!=='run'||im.pendingParts)throw Error('Material run frame did not become ready');const scale=1.8;q.drawImage(im,n*300+30+j*90-im.originX*scale,635-im.originY*scale,im.width*scale,im.height*scale);}}
    sheets.push(['material-'+family,plate.toDataURL()]);
  }
  const hair=create(1200,400),h=hair.getContext('2d');h.fillStyle='#eadbbd';h.fillRect(0,0,1200,400);h.font='13px sans-serif';
  for(const [row,combo]of [1,6].entries())for(let item=0;item<12;item++){
    const [name,hc]=hairColours[item%6],hat=item<6?-1:item-6;
    const c=await draw({...base,combo,hc,hat}),[top,hx]=CharacterPortrait.fitting({...base,combo}).head;
    const x=item*100,y=row*200;h.fillStyle='#302a21';h.fillText(hat<0?name:'Hat '+hat,x+2,y+15);
    h.drawImage(c,hx-50,Math.max(0,top-30),100,150,x,y+18,100,150);c.remove();
  }
  sheets.push(['hair-headgear-fitting',hair.toDataURL()]);
  return {sheets,unique:Object.fromEntries(Object.entries(unique).map(([key,values])=>[key,new Set(values).size]))};
 });
 expect(result.unique).toEqual({metal:5,wood:5,leather:5,cloth:5});
 if(info.project.name!=='phone-webkit')for(const[name,data]of result.sheets){const path=info.outputPath(name+'.png');await fs.writeFile(path,Buffer.from(data.split(',')[1],'base64'));await info.attach(name,{path,contentType:'image/png'});}
 await page.getByRole('button',{name:'Bag',exact:true}).click();
 await expect(registeredPage(page,'bag.items').locator('#doll')).toBeVisible();
 await screenshot(page,info,'equipped-hero-material');expect(errors).toEqual([]);
});


// Keep the complete wardrobe audit bounded on slower browser runners.
const wardrobeBatches=[
 {label:'tunic, robe and leather',start:0,count:3},
 {label:'mail and plate',start:3,count:2},
];
for(let sex=0;sex<2;sex++)for(let build=0;build<3;build++)for(const batch of wardrobeBatches)test(`painted fit · ${sex?'woman':'man'} · ${['average','muscular','heavy'][build]} · ${batch.label} and actions`,async({page},info)=>{
 const errors=observeErrors(page);await open(page);
 // Audit offscreen character frames without the unrelated world animation competing for rendering work.
 await page.evaluate(()=>Scene.pause());
 const capture=info.project.name!=='phone-webkit';
 const result=await page.evaluate(async({sex,build,capture,batch})=>{
  const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const plate=capture?make(batch.count*160,1800):null, g=plate?.getContext('2d'), failures=[];
  const {npcFrame}=Scene.debug();
  if(g){g.fillStyle='#eadbbd';g.fillRect(0,0,plate.width,plate.height);g.font='13px sans-serif';}
  const base={...__bw.HOST.app(),armorGear:null,gear:null,build,hair:sex?9:5,beard:-1,hat:-1,wpn:-1,shield:-1,glow:null,fx:null,cloth:null,metal:null,armorMaterial:null,handMaterial:null,footMaterial:null,weaponMaterial:null,shieldMaterial:null};
  const cases=[['idle',-1],['walk',0],['run',5],['sit',23],['swing',10,0,'sword'],['swingtwo',10,2,'long'],['thrust',13,14,'dagger'],['thrusttwo',13,7,'long'],['bow',13,25,'bow'],['crossbow',13,27,'crossbow'],['cast',16,9,'staff'],['book',16,24,'book'],['block',22,0,'sword',20],['hit',20,0,'sword'],['fall',19,0,'sword']];
  let checked=0;
  for(let column=0;column<batch.count;column++){
   const outfit=batch.start+column;
   const appearance={...base,combo:sex*5+outfit+1},c=make(300,450);c.style.display='none';document.body.append(c);const end=performance.now()+5000;let ready=false;
   while(!(ready=Scene.drawDoll(c,appearance))&&performance.now()<end)await new Promise(requestAnimationFrame);
   if(!ready)throw Error('Doll failed to load');
   if(g){g.fillStyle='#302a21';g.fillText(['Tunic','Robe','Leather','Mail','Plate'][outfit],column*160+5,16);g.drawImage(c,column*160+5,20,150,225);}
   c.remove();
   for(const [j,[state,row,wpn=-1,wkind='',shield=-1]]of cases.entries()){
    const a={...appearance,wpn,wkind,shield,style:row===16?'cast':row===13?'thrust':'swing',gear:PaintedGear.resolve({wpn,shieldIndex:shield})};a.key=JSON.stringify(a);
    const illustrated=row>=10&&row<23;
    const n=['walk','run'].includes(state)?24:['idle','sit'].includes(state)?1:ArtData.painted.actions;
    const isReady=(image,frame)=>image&&image.gait===state&&image.gaitFrame===frame&&
      !image.pendingParts&&(!illustrated||image.illustratedAction);
    for(let source=0;source<ArtData.painted.directions;source++){
     // The active action can use different paintings per bearing. Wait for this
     // bearing's real first cel before inspecting the rest of its playback slots.
     const pose={row,source,frame:0},deadline=performance.now()+5000;
     if(state==='walk'||state==='run'){
       const suit=['tunic','robe','leather','chain','plate'][outfit];
       const sheet=CharacterBank.data('cloth').find(r=>r.key===suit&&r.body===(sex?'Woman':'Man')&&r.action.toLowerCase()===state);
       if(!sheet||sheet.frames!==(state==='walk'?12:14))throw Error('Invalid source cadence for '+suit+' '+state);
     }
     let first=npcFrame(a,pose);
     while(!isReady(first,0)&&performance.now()<deadline){
      await new Promise(requestAnimationFrame);
      first=npcFrame(a,pose);
     }
     if(!isReady(first,0))throw Error(`Painted frame did not load: outfit ${outfit}, ${state}, bearing ${source}`);
     for(let k=0;k<n;k++){
      let image=k===0?first:npcFrame(a,{source,row,frame:k});
      if(!image||image.pendingParts){
       await CharacterBank.wait();
       image=npcFrame(a,{source,row,frame:k});
      }
      checked++;
      if(!isReady(image,k)||image.width<=0||image.width>=256||image.height<=0||image.height>=256||!image.anchor.every(Number.isFinite)||(['walk','run'].includes(state)&&image.feet?.length!==2))failures.push({outfit,state,source,k});
      if(g&&[0,2,4].includes(source)&&k===Math.floor((n-1)/2)&&image?.width>0&&image.height>0){const x=column*160+[0,2,4].indexOf(source)*53+26,y=250+j*100+90;g.drawImage(image,x-image.originX,y-image.originY);}
     }
    }
    if(g){g.fillStyle='#302a21';g.fillText(state,column*160+3,262+j*100);}
   }
  }
  return{failures,checked,image:plate?.toDataURL()};
 },{sex,build,capture,batch});
 expect(result.failures).toEqual([]);expect(result.checked).toBe(1456*batch.count);
 if(capture){const file=info.outputPath('painted-fit.png');await fs.writeFile(file,Buffer.from(result.image.split(',')[1],'base64'));await info.attach('painted-fit',{path:file,contentType:'image/png'});}
 expect(errors).toEqual([]);
});
