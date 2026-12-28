'use strict';
const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls}=require('./player.cjs');

// The market roof is a patterned fill, not a sprite. Move its measured
// box over the actor for one synchronous paint, leaving the map intact.
async function characterLayers(page){
  const check=await page.evaluate(async()=>{
    const d=Scene.debug(),{P,world}=d;
    // A faded bay spans the hero and another person beyond the radius.
    const context=(scale)=>{
      const c=document.createElement('canvas');
      c.width=Math.ceil(120*scale);c.height=Math.ceil(90*scale);
      const g=c.getContext('2d');g.scale(scale,scale);return g;
    };
    const z=d.zoom*Math.min(3,devicePixelRatio);
    const ground=context(3),people=context(z);
    const pencil=d.depthPainter(ground,people,[{left:105,right:303,top:90,bottom:195}]);
    const samples=[];
    for(const transparency of [0,.01,.5,.8,.95]){
      people.globalCompositeOperation='source-over';
      people.fillStyle='red';
      for(const x of [40,96])people.fillRect(x-5,30,10,35);
      people.globalCompositeOperation='destination-out';
      d.reveal(pencil,g=>{g.fillStyle='blue';g.fillRect(30,20,80,50);},
        {x:40,y:40,r:24,transparency},[30,20,110,70]);
      const pixel=(x,y)=>Array.from(people.getImageData(Math.round(x*z),Math.round(y*z),1,1).data);
      samples.push([pixel(40,40),pixel(40,62),pixel(96,40)]);
    }
    const cast=Scene.storyCast(1);
    const resolve=()=>[0,-1].map(row=>cast.frame({name:'You',face:0,row,p:0}));
    let frames=resolve();
    while(frames.includes(null)&&CharacterBank.status().pending){
      await CharacterBank.wait();
      frames=resolve();
    }
    const stall=world.props.find(o=>o.kind==='stall'&&o.measuredBox&&o.r===1);
    const original=stall.measuredBox;
    const overlay=document.querySelector('#stage canvas.over');
    const ratio=overlay.width/overlay.getBoundingClientRect().width;
    const sample=()=>{
      d.draw();
      const [x,y]=Scene.projectGround(P.fx+.5,P.fy+.5);
      const z=d.zoom*ratio;
      const data=overlay.getContext('2d').getImageData(Math.round(x*ratio-3*z),
        Math.round(y*ratio-16*z),Math.ceil(6*z),Math.ceil(12*z)).data;
      return data.filter((_,i)=>i%4===3);
    };
    const before=sample();
    let covered;
    try{
      stall.measuredBox=[P.fx+1.4,P.fy+1.4,1,1];
      covered=sample();
    }finally{stall.measuredBox=original}
    const after=sample(),hero=d.heroPaintImage();
    const changed=before.filter((a,i)=>a>220&&covered[i]<160&&after[i]>220).length;
    return {samples,changed,field:hero.density,detail:hero.detail?.height,base:hero.height,
      cinema:frames.map(f=>f&&Math.round(f.density*72)),budget:d.npcCache()};
  });
  for(const [i,[face,feet,bystander]] of check.samples.entries()){
    const expected=Math.round([0,.01,.5,.8,.95][i]*255);
    assert.ok(Math.abs(face[0]-expected)<=2&&Math.abs(face[2]+expected-255)<=2,
      'Foreground must blend with the actor '+JSON.stringify(check.samples));
    for(const solid of [feet,bystander])assert.deepEqual(solid,[0,0,255,255]);
  }
  assert.equal(check.field,1.5);
  assert.equal(check.detail,Math.ceil(check.base*1.5));
  assert.deepEqual(check.cinema,[182,330]);
  assert.ok(check.budget.bytes<=check.budget.budgetBytes);
  assert.ok(check.changed>12,'Striped awning must cover and reveal the actor '+JSON.stringify(check));
}

async function run(ctx,continuous=false){
  const {page,url,capture}=ctx;
  assert.equal(new URL(url).hostname,'localhost');
  const seed=account();
  const {use}=controls(ctx);
  await page.addInitScript(({seed,key,origin})=>{
    if(window!==top||location.origin!==origin||sessionStorage.stageSeed)return;
    if(localStorage.length)throw Error('Expected disposable origin');
    localStorage.setItem('brasswake.visibility',JSON.stringify({zoom:100,radius:32,transparency:80}));
    sessionStorage.stageSeed='1';
    localStorage.setItem(key,JSON.stringify(seed));
  },{seed,key,origin:new URL(url).origin});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  if(!continuous){
    const scales=await page.evaluate(()=>{
      const canvas=document.querySelector('#stage canvas.over'),rect=canvas.getBoundingClientRect();
      const read=()=>Math.round(Scene.debug().zoom*100/(canvas.parentElement.clientWidth>=1100?3:2));
      const levels=[read()];
      for(const deltaY of [600,-600,600]){
        canvas.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY,
          clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2}));
        levels.push(read());
      }
      const touch=(type,pointerId,x)=>canvas.dispatchEvent(new PointerEvent(type,{pointerType:'touch',
        bubbles:true,pointerId,clientX:rect.x+x,clientY:rect.y+rect.height/2}));
      touch('pointerdown',10,80);touch('pointerdown',11,140);
      for(const x of [250,110]){touch('pointermove',11,x);levels.push(read());}
      touch('pointerup',11,110);touch('pointerup',10,80);
      return [...levels,JSON.parse(localStorage.getItem('brasswake.visibility')).zoom];
    });
    assert.deepEqual(scales,[115,115,200,115,200,115,100],'Gestures clamp without rewriting a legacy preference');
    await characterLayers(page);
  }
  // Isolate one already earned lesson at the moment before the reveal.
  // The contact, every subsequent choice, commit and resume use the game.
  await page.evaluate(continuous=>{
    if(!Scene.enterHall(1))throw Error('Missing training hall');
    const e=Scene.find(a=>a.kind==='odalys');
    if(!e)throw Error('Missing teacher');
    for(const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]]){
      Scene.hop(e.x+dx,e.y+dy);
      if(Scene.farmReach(e))break;
    }
    if(!Scene.farmReach(e))throw Error('No reachable teacher');
    const p=__bw.S.pilgrimage.campaign;
    Object.assign(p,{v:1,owner:__bw.S.uid,worldId:0,incident:'pending',active:'M-06',
      completed:{'M-05':true},scenes:{'M-06':{cursor:continuous?'line:178':'action:182',answers:{},variant:{}}}});
  },continuous);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const visit=async()=>{
    await page.evaluate(()=>{__bw.HOST.interact(Scene.find(e=>e.kind==='odalys'));});
    const talk=page.getByRole('button',{name:'Talk to Odalys',exact:true});
    await talk.waitFor();
    await use(talk);
    await dialog.waitFor();
    assert.equal(await page.locator('#registered-menu').isVisible(),false);
    assert.doesNotMatch(await page.locator('#toast').innerText(),/This menu is no longer available/);
  };
  const dialog=page.locator('dialog[data-story-scene][open]');
  const view=cursor=>dialog.locator('canvas[data-cursor="'+cursor+'"]');
  const snapshot=()=>page.evaluate(()=>[__bw.S.uid,__bw.S.gold,Scene.pos(),JSON.stringify(__bw.A.worlds[0].calendar)]);
  const cursor=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).worlds[0].slots[0].pilgrimage.campaign,key);
  await visit();
  if(continuous){
    const stage=dialog.locator('.strike-stage canvas');
    const before=await snapshot();
    await use(dialog.getByRole('button',{name:'Push the dummy',exact:true}));
    const phase=async name=>dialog.locator('.strike-stage canvas[data-phase="'+name+'"]').waitFor();
    await phase('inscription');
    assert.equal(await dialog.locator('.conversation-replies:visible').count(),0);
    const committed=await cursor();
    assert.equal(committed.incident,'shown');
    assert.equal(committed.scenes['M-06'].cursor,'line:184');
    for(const actor of ['You','Odalys Brine','Hesper Coyle'])assert.ok((await stage.getAttribute('data-cast')).includes(actor));
    const sound=()=>page.evaluate(()=>({state:Sound.state(),...Sound.status().incident}));
    const writing=await sound();
    if(writing.state==='running')assert.ok(writing.cut&&writing.voice);
    assert.ok(await page.evaluate(()=>__bw.HOST.lessonWreck()));
    await capture('inscription');
    await phase('warning');
    assert.match(await dialog.innerText(),/What are you doing/);
    await phase('suspended');
    assert.equal(await dialog.locator('.strike-caption').innerText(),'');
    const silence=await sound();
    assert.equal(silence.voice,false);
    if(silence.state==='running')assert.equal(silence.cut,true);
    await phase('impact');
    const strike=await sound();
    if(strike.state==='running')assert.ok(strike.cut&&strike.voice);
    await capture('strike');
    await phase('fall');
    await capture('splinters');
    await dialog.locator('[data-cursor="line:184"][data-phase="settled"]').waitFor();
    assert.equal(await stage.count(),0);
    assert.equal(await page.evaluate(()=>Sound.status().incident),null);
    assert.deepEqual(await cursor(),committed);
    assert.deepEqual(await snapshot(),before);
    assert.match(await dialog.innerText(),/Are you hurt/);
    await use(dialog.locator('summary'));
    assert.match(await dialog.locator('details pre').innerText(),/WITH RECURSIVE[\s\S]*ORDER BY alone, depth, point$/);
    await use(dialog.locator('summary'));
    await capture('waking');
    await use(dialog.getByRole('button',{name:'Return later'}));
    await visit();
    await dialog.locator('[data-cursor="line:184"][data-phase="settled"]').waitFor();
    assert.equal(await stage.count(),0);
    assert.equal(await dialog.locator('[data-dialogue-you]').innerText(),'What happened?');
    assert.equal(await dialog.getByRole('button',{name:'What happened?',exact:true}).count(),0);
    await use(dialog.locator('summary'));
    const resume=dialog.getByRole('button',{name:'Continue conversation',exact:true});
    assert.ok(await resume.evaluate(el=>el.getBoundingClientRect().height>=44));
    assert.equal(await dialog.locator('details[open] pre').count(),1);
    assert.ok(await dialog.locator('details[open] pre').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await capture('review-query');
    await use(resume);
    assert.match(await dialog.innerText(),/Did you hit your head/);
    assert.equal(await dialog.locator('[data-dialogue-you]').textContent(),'I don’t think so.\nDid I do that to the dummy?');
    await use(dialog.getByRole('button',{name:'Return later'}));
    return;
  }
  const start=view('action:182');
  await start.waitFor();
  const before=await snapshot();
  await dialog.locator('[data-cursor="action:182"][data-phase="settled"]').waitFor();
  assert.ok((await start.getAttribute('data-cast')).includes('Hesper Coyle'));
  assert.match(await dialog.innerText(),/Your hand is still pointing at the dummy/);
  await capture('warning');
  await use(dialog.locator('summary'));
  assert.match(await dialog.locator('details pre').innerText(),/SELECT/i);
  await use(dialog.locator('summary'));
  await use(dialog.getByRole('button',{name:'Continue',exact:true}));
  await dialog.locator('[data-cursor="line:184"][data-phase="impact"]').waitFor();
  await capture('impact');
  const saved=await cursor();
  assert.equal(saved.incident,'shown');
  assert.equal(saved.scenes['M-06'].cursor,'line:184');
  await dialog.locator('[data-cursor="line:184"][data-phase="settled"]').waitFor();
  assert.deepEqual(await snapshot(),before);
  await capture('after');
  await use(dialog.getByRole('button',{name:'Return later'}));
  await dialog.waitFor({state:'hidden'});
  await page.emulateMedia({reducedMotion:'reduce'});
  await visit();
  await dialog.locator('[data-cursor="line:184"][data-phase="settled"]').waitFor();
  assert.equal((await cursor()).incident,'shown');
  assert.equal((await snapshot())[1],before[1]);
  await use(dialog.getByRole('button',{name:'Return later'}));
  assert.equal(await page.locator('.pilgrimage-stage').count(),0);
}
module.exports=[{name:'monastery-performance',localOnly:true,run},
  {name:'first-strike',localOnly:true,run:ctx=>run(ctx,true)}];
