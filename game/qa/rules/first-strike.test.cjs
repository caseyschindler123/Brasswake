'use strict';
const {sourcePath} = require('../source.cjs');
const test=require('node:test'), assert=require('node:assert/strict');
const story=require('../../src/pilgrimage_campaign');
const play=require('../../src/pilgrimage_play');
const ctx={characterId:'m',worldId:0,isMain:true,place:'practice',region:1,name:'Mae'};
const init=()=>({v:1,owner:'m',worldId:0,active:'M-06',incident:'pending',scenes:{'M-06':{cursor:'line:178'}}});
test('One small push commits the incident before motion, with no intervening save or automatic answer',()=>{
  const p=init(),view=story.view(p,{},ctx);
  assert.equal(view.label,'Push the dummy');
  const move=play.move(view,{action:view.action});
  assert.equal(story.advance(p,{},ctx,{...move,action:''}).ok,false);
  assert.equal(story.advance(p,{}, {...ctx,characterId:'else'},move).ok,false);
  const result=story.advance(p,{},ctx,move);
  assert.equal(result.ok,true);
  assert.deepEqual(p,init());
  assert.equal(result.personal.revision,view.revision+1);
  assert.deepEqual(result.effects,[{kind:'incident',id:'first-lesson:m'}]);
  const q=JSON.parse(JSON.stringify(result.personal));
  assert.equal(q.incident,'shown');
  assert.equal(story.advance(q,{},ctx,move).ok,false);
  const wake=story.view(q,{},ctx);
  assert.equal(wake.cursor,'line:184');
  assert.equal(wake.reading.text,'What happened?');
  assert.match(wake.text,/Are you hurt/);
});
test('Old midway positions remain readable and reach the same single result',()=>{
  for(const pos of ['line:179','line:180','line:181','action:182']){
    let p=init(),count=0;
    p.scenes['M-06'].cursor=pos;
    for(let i=0;i<4;i++){
      const b=story.view(p,{},ctx);
      if(b.cursor==='line:184')break;
      const next=story.advance(p,{},ctx,play.move(b,{action:b.action}));
      assert.ok(next.ok);
      count+=next.effects.filter(e=>e.kind==='incident').length;
      p=JSON.parse(JSON.stringify(next.personal));
    }
    assert.equal(count,1);
    assert.equal(story.view(p,{},ctx).cursor,'line:184');
  }
});

test('A hidden, skipped or interrupted strike releases the sound and reveals one waking conversation',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const source=fs.readFileSync(sourcePath('pilgrimage_stage'),'utf8');
  const performance=require(sourcePath('pilgrimage_performance'));
  const beat={sceneId:'M-06',cursor:'line:184',speaker:'Odalys Brine'};
  const plan=performance.plan(beat,'cinema');
  assert.equal(plan.cinema,true);
  assert.equal(performance.plan(beat).cinema,false);
  for(const mode of ['normal','skip','hidden','missing','close','reduce','change']){
    let shell,raf,visible,media,now=0,started=0,stopped=0,recaps=0,last=0,draws=0;
    const noop=()=>{};
    const panel={isConnected:true,focus:noop,append:noop,prepend(){recaps++;}};
    const dialog={open:true,prepend(item){shell=item;},querySelector(){return panel;}};
    const document={hidden:false,addEventListener(k,f){visible=f;},removeEventListener(){visible=null;},
      createElement(){return {isConnected:true,style:{},dataset:{},children:[],clientWidth:390,clientHeight:720,
        append(...a){this.children.push(...a);},focus:noop,remove(){this.isConnected=false;},
        setAttribute:noop,addEventListener(k,f){this[k]=f;},removeEventListener(k){delete this[k];},
        getContext:()=>({setTransform:noop})};}};
    const mount=vm.runInNewContext(source+'\nPilgrimageStage.mount',{
      document,window:{devicePixelRatio:1},PilgrimagePerformance:performance,
      PilgrimageCampaignText:require('../../src/pilgrimage_campaign_text'),
      PilgrimageCinema:{duration:20000,draw({t}){draws++;assert.ok(t>=last);last=t;return mode!=='missing';}},
      requestAnimationFrame(f){assert.ok(!raf);raf=f;return 1;},cancelAnimationFrame(){raf=null;},
      ResizeObserver:class{observe(){} disconnect(){}},
      matchMedia:()=>({matches:mode==='reduce',addEventListener(k,f){media=f;},removeEventListener(){media=null;}})
    });
    const view=mount(dialog,beat,{},noop,plan,()=>{started++;return {tick(t){assert.equal(last,t);},stop(){stopped++;}};});
    const tick=()=>{const cb=raf;raf=null;cb(now+=50);};
    if(mode!=='reduce'){
      tick();tick();
      assert.ok(panel.inert&&panel.hidden);
      const shot=shell;
      if(mode==='skip')shell.children.at(-1).click();
      if(mode==='change')media();
      if(mode==='close')view.dispose();
      if(mode==='hidden'){
        const before=draws;
        document.hidden=true;visible();tick();now+=10000;
        assert.equal(raf,null);assert.equal(draws,before);
        document.hidden=false;visible();tick();assert.ok(last<200);
      }
      while(shot.isConnected&&raf&&now<40000)tick();
      assert.equal(shot.isConnected,false);
      assert.equal(panel.inert,false);
    }
    if(mode==='normal'||mode==='hidden')assert.equal(last,20000);
    if(mode==='reduce')assert.equal(draws,0);
    assert.equal(recaps,mode==='close'?0:1);
    assert.equal(started,['reduce','missing'].includes(mode)?0:1);
    assert.equal(stopped,started);
    view.dispose();
    assert.ok(!raf&&!media&&!visible);
  }
});
