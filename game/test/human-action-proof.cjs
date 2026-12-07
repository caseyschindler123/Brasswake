/* Run against the local game server. Captures the gameplay canvas and composed cels. */
require('./browser-path');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const assert = require('node:assert/strict');

const output = path.resolve(process.argv[2] || '../work/human-combat-proof/captures');
const url = process.env.BW_PROOF_URL || 'http://localhost:8781';
function png(file, data) {
  fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
}

async function capture(browser, viewport) {
  const page = await browser.newPage({viewport, hasTouch: viewport.width === 390, deviceScaleFactor:1});
  const folder = path.join(output, String(viewport.width));
  fs.mkdirSync(folder, {recursive:true});
  await page.goto(url+'/__visual?scene=tallyport');
  await page.locator('body[data-ready=tallyport]').waitFor({timeout:45000});
  const game = page.frames().find(frame=>frame.url().includes('visual_test=1'));
  await game.evaluate(() => {
    const {S} = __bw;
    const weapon = {id:'proof-w28',name:'Watchman’s Arming Sword',v:28,slot:'weapon',w:'swords',
      rarity:'common',tier:1,stats:{}};
    const armor = {id:'proof-plate',name:'Plate Cuirass',slot:'armor',rarity:'common',tier:1,stats:{}};
    const shield = {id:'proof-shield',name:'Fluted Iron Shield',slot:'shield',off:22,rarity:'common',tier:1,stats:{}};
    const bows=[25,26].map(v=>({id:'proof-bow-'+v,name:v===25?'Reedbank Short Bow':'Northwind Longbow',
      v,slot:'weapon',w:'archery',rarity:'common',tier:1,stats:{}}));
    S.inv.push(weapon,armor,shield,...bows);
    S.eq.weapon=weapon.id;
    S.eq.shield=null;
    S.app.build=0;
    S.app.wear=0;
    S.gd=99;
    __bw.render();
  });
  for (const [name,body,plate,shield,bow] of [
    ['watchman-east',0,false,false],['watchman-east-shield',0,false,true],
    ['watchman-east-plate',0,true,false],['watchman-southeast',1,false,false],
    ['watchman-southeast-plate',1,true,false],
    ['short-bow-east',0,false,false,25],['longbow-east',1,false,false,26],
  ]) {
    const samples = await game.evaluate(async ({body,plate,shield,bow})=>{
      const {S}=__bw;
      S.app.body=body;
      S.eq.armor=plate?'proof-plate':null;
      S.eq.shield=shield?'proof-shield':null;
      S.eq.weapon=bow?'proof-bow-'+bow:'proof-w28';
      const scene=Scene.debug(), P=scene.P;
      const target={fx:P.fx+.65,fy:P.fy-.65};
      Scene.FX.swing('me',target,bow?'archery':'hit');
      const bearing=body&&!bow?7:6;
      let physical;
      const stop=performance.now()+6000;
      do {
        for(let d=0;d<8;d++){
          P.d8=d;P.atkDuration=.5;P.atk=.48;scene.draw();
          if(scene.heroPaintImage()?.illustratedAction){physical=d;break;}
        }
        if(physical!==undefined)break;
        await new Promise(resolve=>requestAnimationFrame(resolve));
      } while(performance.now()<stop);
      if(physical===undefined)throw Error('No equipped illustrated player frame for bearing '+bearing);
      const canvas=document.querySelector('#stage canvas.game');
      const render=(frame)=>{
        P.d8=physical;P.atk=.5*(1-(frame+.5)/12);scene.draw();
        const sprite=scene.heroPaintImage();
        if(!sprite?.illustratedAction||sprite.gaitFrame!==frame)throw Error('Missing illustrated action slot '+frame);
        return {sprite:sprite.toDataURL(),scene:canvas.toDataURL(),origin:[sprite.originX,sprite.originY]};
      };
      const samples=Array.from({length:12},(_,frame)=>render(frame));
      Scene.pause();
      render(bow?0:4);
      return samples;
    },{body,plate,shield,bow});
    for (const [index,sample] of samples.entries()) {
      png(path.join(folder,name+'-sprite-'+index+'.png'),sample.sprite);
      png(path.join(folder,name+'-scene-'+index+'.png'),sample.scene);
    }
    fs.writeFileSync(path.join(folder,name+'-origins.json'), JSON.stringify(samples.map(s=>s.origin)));
    await page.screenshot({path:path.join(folder,name+'-viewport.png')});
    await game.evaluate(()=>Scene.resume());
  }
  const east = await game.evaluate(async()=>{
    const inputs=[
      ['swing',28,'sword',10],['thrust',29,'sword',13],
      ['swingtwo',2,'long',10],['thrusttwo',31,'long',13],
      ['bow',26,'bow',13],['crossbow',27,'bow',13],
      ['cast',13,'dagger',16],['book',24,'book',16],
      ['unarmed',-1,'',10],['block',28,'sword',22],['hit',28,'sword',20],['fall',28,'sword',19],
    ];
    const debug=Scene.debug(), coverage=[];
    for(const [action,wpn,wkind,row] of inputs)for(const body of [0,1]){
      const combo=body? (action==='crossbow'?10:6):1;
      const look={key:'proof:'+action+':'+combo,combo,build:0,skinTone:'dark',
        hairstyle:body?'ponytail':'short',wpn,wkind,shield:-1,hat:-1};
      const end=performance.now()+5000;
      let images;
      do {
        images=Array.from({length:12},(_,frame)=>debug.npcFrame(look,{row,frame,source:6}));
        if(images.every((im,frame)=>im?.illustratedAction&&!im.pendingParts&&im.gaitFrame===frame))break;
        if(performance.now()>=end)throw Error('Missing east '+action+' cels for combo '+combo);
        await new Promise(resolve=>requestAnimationFrame(resolve));
      } while(true);
      coverage.push({action,combo,frames:12,sprites:images.map(im=>({
        png:im.toDataURL(),origin:[im.originX,im.originY]}))});
    }
    return coverage;
  });
  const eastCoverage=[];
  for(const {action,combo,frames,sprites} of east){
    sprites.forEach((image,frame)=>png(path.join(folder,`east-${action}-${combo}-cel-${frame}.png`),image.png));
    eastCoverage.push({action,combo,frames,origins:sprites.map(image=>image.origin)});
  }
  fs.writeFileSync(path.join(folder,'east-action-coverage.json'),JSON.stringify(eastCoverage,null,2));
  const swords=await game.evaluate(async()=>{
    const debug=Scene.debug(), complete=[];
    for(const wpn of [0,1,3,5,15,28,30])for(const combo of [1,6])for(let source=0;source<8;source++){
      const a={key:'proof-swing:'+wpn+':'+combo,combo,build:0,skinTone:'dark',
        hairstyle:combo>5?'ponytail':'short',wpn,wkind:'sword',shield:22,hat:-1};
      const limit=performance.now()+5000;
      let images;
      do {
        images=Array.from({length:12},(_,frame)=>debug.npcFrame(a,{row:10,frame,source}));
        if(images.every(im=>im?.illustratedAction&&!im.pendingParts))break;
        if(performance.now()>limit)throw Error('Incomplete equipped slash '+[wpn,combo,source].join('/'));
        await new Promise(resolve=>requestAnimationFrame(resolve));
      } while(true);
      complete.push({wpn,combo,source,frames:images.length});
    }
    return complete;
  });
  fs.writeFileSync(path.join(folder,'eight-bearing-swing-coverage.json'),JSON.stringify(swords,null,2));
  const wardrobes=await game.evaluate(async()=>{
    const debug=Scene.debug(),complete=[];
    const outfits=[['tunic',1],['robe',2],['leather',3],['mail',4],['plate',5],['knight',5]];
    for(const [outfit,family] of outfits) for(const body of [0,1]){
      const combo=body*5+family,source=body&&outfit==='plate'?7:6;
      const look={key:'proof-wardrobe:'+outfit+':'+body,combo,build:0,skinTone:'dark',
        cloth:'#637f65',hairstyle:body?'ponytail':'short',wpn:28,wkind:'sword',shield:22,hat:-1,
        armorGear:outfit==='knight'?'armor-knights-plate':null};
      const limit=performance.now()+5000;
      let images;
      do {
        images=Array.from({length:12},(_,frame)=>debug.npcFrame(look,{row:10,frame,source}));
        if(images.every(im=>im?.illustratedAction&&!im.pendingParts))break;
        if(performance.now()>limit)throw Error('Missing fitted swing for '+look.key);
        await new Promise(resolve=>requestAnimationFrame(resolve));
      } while(true);
      complete.push({outfit,body,source,frames:images.length,images:[0,2,4,8].map(i=>({
        i,png:images[i].toDataURL(),origin:[images[i].originX,images[i].originY]}))});
    }
    return complete;
  });
  const outfitCoverage=[];
  for(const {outfit,body,source,frames,images} of wardrobes){
    for(const image of images)png(path.join(folder,`swing-${outfit}-${body}-${image.i}.png`),image.png);
    outfitCoverage.push({outfit,body,source,frames,origins:images.map(im=>im.origin)});
  }
  fs.writeFileSync(path.join(folder,'swing-outfit-coverage.json'),JSON.stringify(outfitCoverage,null,2));
  await game.evaluate(async ()=>{
    __bw.pauseSparring(true);
    Scene.enterHall(3);
    const scene=Scene.debug(), pair=Scene.ents().filter(actor=>actor.spar);
    window.testDrill={scene,pair};
  });
  await game.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:15000});
  for (const attacker of [0,1]) {
    const samples=await game.evaluate(async (attacker)=>{
      const {scene,pair}=window.testDrill;
      const actor=pair[attacker], cancel=Scene.playDojoDrill(actor,pair[1-attacker]);
      try {
        const ready=performance.now()+6000,drill=actor.dojoDrill;
        while(!Number.isFinite(drill.start)){
          if(performance.now()>ready)throw Error('Haverly drill art did not load');
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        const canvas=document.querySelector('#stage canvas.game');
        const render=(frame)=>{
          const clock=performance.now,time=drill.start+75*frame+12;
          performance.now=()=>time;
          try {
            scene.draw();
            const poses=pair.map(person=>scene.npcPose(person,true,time));
            const people=pair.map((person,i)=>{
              const motion=scene.npcFrame(person.npcLook,poses[i]);
              return {name:person.name,illustrated:motion?.illustratedAction,pose:poses[i]};
            });
            if(!people[attacker].illustrated||frame===3&&!people[1-attacker].illustrated)
              throw Error('Missing drawn drill slot '+JSON.stringify(people));
            return {scene:canvas.toDataURL(),people};
          } finally {performance.now=clock;}
        };
        const samples=Array.from({length:12},(_,frame)=>render(frame));
        Scene.pause();
        render(3);
        return samples;
      } finally {cancel();}
    },attacker);
    assert.deepEqual(samples[3].people.map(p=>p.name),['Clara Penn','Ambrose Tull']);
    assert.equal(samples[3].people[attacker].pose.frame,3);
    assert.equal(samples[3].people[1-attacker].pose.frame,0);
    for (const [index,sample] of samples.entries()) png(path.join(folder,'dojo-'+attacker+'-scene-'+index+'.png'),sample.scene);
    fs.writeFileSync(path.join(folder,'dojo-'+attacker+'.json'), JSON.stringify(samples.map(s=>s.people)));
    await page.screenshot({path:path.join(folder,'dojo-'+attacker+'-viewport.png')});
    await game.evaluate(()=>Scene.resume());
  }
  const live = await game.evaluate(async () => {
    const {scene,pair}=window.testDrill;
    const cancel=Scene.playDojoDrill(pair[0],pair[1]);
    const drill=pair[0].dojoDrill, limit=performance.now()+5000, samples=[];
    try {
      while(performance.now() < limit) {
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const elapsed=performance.now()-drill.start;
        if(elapsed>=900)break;
        if(elapsed<0)continue;
        const poses=pair.map(actor=>scene.npcPose(actor,true));
        const sample={elapsed,attack:poses[0].frame,defense:poses[1].frame,defenseRow:poses[1].row};
        if(samples.at(-1)?.attack!==sample.attack)samples.push(sample);
      }
      return samples;
    } finally {cancel();}
  });
  fs.writeFileSync(path.join(folder,'dojo-free-running.json'),JSON.stringify(live,null,2));
  assert(live.some(s=>s.attack===3 && s.defenseRow===20 && s.defense===0), 'Free-running contact frame');
  assert(live.some(s=>s.attack>=9), 'Free-running recovery');
  const cache=await game.evaluate(()=>Scene.debug().npcCache());
  assert(cache.assetBytes<=cache.assetLimit);
  assert(cache.bytes<=cache.budgetBytes);
  assert(cache.materials<=cache.materialLimit);
  fs.writeFileSync(path.join(folder,'human-caches.json'),JSON.stringify(cache,null,2));
  await page.close();
}

(async()=>{
  const browser=await chromium.launch();
  try {
    await capture(browser,{width:390,height:720});
    await capture(browser,{width:1280,height:800});
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
