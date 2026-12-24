const { sessionAction } = require('./session-ui');
const { waitForSavedCharacter } = require('./intro-helper');
const { registeredPage, closeRegisteredPage } = require('./menu-helpers');
const { fixtureAccount, fixtureCharacter } = require('./progression-fixture');
const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot, waitForWorldRequests } = require('./flow');
const { drivePath } = require('./movement');
const {installEstateSiteFixture, estatePreview, confirmEstatePreview, openOwnedDeed, closeDeedBag, cancelEstatePreview}=require('./estate-site-fixture');

async function surface(page) {
  await installEstateSiteFixture(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  const frame = page.frames().find(f => f.url().includes('visual_test=1'));
  const coach = frame.locator('[data-a=coachok]');
  if (await coach.isVisible()) await coach.click();
  return frame;
}

async function withObstructionSlider(frame, measure, args) {
  await frame.getByRole('button', {name:'Settings',exact:true}).click();
  const settings=registeredPage(frame,'settings');
  const slider=settings.getByRole('slider',{name:'Obstruction transparency',exact:true});
  try {
    return await slider.evaluate(measure,args);
  } finally {
    await closeRegisteredPage(settings);
    await frame.evaluate(() => Scene.resume());
  }
}

const at = frame => frame.evaluate(() => Scene.pos());
const estatePage = (frame,id) => frame.locator('[data-menu-page="estate.'+id+'"]:visible');
const blueprint = (frame,id) => estatePage(frame,'architect').locator('[data-menu-action="quoteestate"]'+
  (id ? '[data-menu-target="'+id+'"]' : ''));
const buyBlueprint = frame => estatePage(frame,'quote').locator('[data-menu-action="confirmestate"]');


test('Haverly gallery movement clears the painted rear wall and bookcase faces',async({page})=>{
  const frame=await surface(page);
  const origin=await frame.evaluate(()=>{
    const venue=Scene.venues().find(v=>v.id==='dojo-3'&&v.floor===1);
    if(!Scene.restoreVenue({v:1,id:venue.id,r:3,f:1,x:6,y:1}))throw Error('Gallery unavailable');
    return [venue.building.x,venue.building.y];
  });
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  const feet=()=>frame.evaluate(([x,y])=>{
    const {P}=Scene.debug();
    return [P.fx-x+.5,P.fy-y+.5];
  },origin);
  async function hold(dx,dy,axis,limit){
    const [sx,sy]=await frame.evaluate(([dx,dy])=>Scene.projectHeading(dx,dy),[dx,dy]);
    const box=await frame.locator('.movement-joystick').boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    try{
      await page.mouse.move(x+sx*box.width*.4,y+sy*box.width*.4);
      await expect.poll(async()=>(await feet())[axis]).toBeLessThan(limit);
      return await frame.evaluate(axis=>new Promise(resolve=>{
        let previous,stable=0;
        function sample(){
          const {P}=Scene.debug(),b=P.venueFloor.building;
          const point=[P.fx-b.x+.5,P.fy-b.y+.5];
          stable=point[axis]===previous?stable+1:0;
          previous=point[axis];
          if(stable===3)resolve(point);
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }),axis);
    }finally{
      await page.mouse.up();
    }
  }
  const front=await hold(0,-1,1,.97);
  expect(front[1]).toBeGreaterThanOrEqual(.913);
  await frame.evaluate(()=>Scene.restoreVenue({v:1,id:'dojo-3',r:3,f:1,x:8,y:1}));
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  const wall=await hold(0,-1,1,.68);
  expect(wall[1]).toBeGreaterThanOrEqual(.623);
  const side=await hold(-1,0,0,7);
  expect(side[0]).toBeGreaterThanOrEqual(6.945);
});

async function estateScreenshot(frame,page,info,name){
  // Warps legitimately trigger a region title and a fade. Wait for the world
  // camera and placement receipts to clear before capturing the property.
  await frame.waitForFunction(()=>Scene.debug().viewSettled&&!document.querySelector('#toast > *'),null,{timeout:45000});
  await screenshot(page,info,name);
}

async function atArchitect(frame, style) {
  const close=estatePage(frame,'architect').getByRole('button',{name:'Close',exact:true});
  if(await close.isVisible())await close.click();
  return frame.evaluate(style=>{
    const architect=Scene.find(e=>e.kind==='architect'&&e.r===style),{world:m}=Scene.debug();
    if(!architect)throw Error('No architect in town '+style);
    const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>[architect.x+x,architect.y+y])
      .find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));
    if(!at)throw Error('No architect approach in town '+style);
    Scene.warp(...at);
    __bw.HOST.interact(architect);
  },style);
}

test('a stale tab cannot confirm its own blueprint quote',async({page,context})=>{
  const original=await surface(page);
  const opening=await original.evaluate(()=>{
    __bw.S.gold=0;
    __bw.S.bank.gold=10000;
    __bw.S.deeds=[];
    __bw.save();
    return __bw.A.cur;
  });
  async function quote(frame){
    await atArchitect(frame,1);
    await blueprint(frame,'1-cottage').click();
    return buyBlueprint(frame);
  }
  const stale=await (await quote(original)).elementHandle();
  await original.evaluate(()=>Scene.pause());
  const newest=await context.newPage();
  await newest.bringToFront();
  await newest.goto('/index.html?visual_test=1');
  await expect(newest.locator('#artload')).toBeHidden({timeout:45000});
  const persisted=await newest.evaluate(slotIndex=>{
    const key='brasswake.acct.v10', save=JSON.parse(localStorage.getItem(key));
    const slot=save.worlds[save.world].slots[slotIndex];
    slot.bank.gold-=4000;
    slot.deeds.push({blueprint:'1-cottage'});
    slot.rev++;save.rev++;
    const data=JSON.stringify(save);
    localStorage.setItem(key,data);
    return data;
  },opening);
  await page.bringToFront();
  // The quote must be stale in this tab before its original button is pressed.
  await original.waitForFunction(data=>localStorage.getItem('brasswake.acct.v10')===data,persisted);
  expect(await original.evaluate(()=>__bw.S.bank.gold)).toBe(10000);
  await stale.dispatchEvent('click');
  await expect(original.getByText(/Reload to use the newer save|This (?:estate option|menu) is no longer available|Review a new quote/i).first()).toBeVisible();
  const saved=await original.evaluate(()=>{
    const account=JSON.parse(localStorage.getItem('brasswake.acct.v10')), world=account.worlds[account.world];
    const slot=world.slots[world.cur];
    return {gold:slot.bank.gold,deeds:slot.deeds};
  });
  expect(saved).toEqual({gold:6000,deeds:[{blueprint:'1-cottage'}]});
});

test('eight architects sell only their 33 local blueprints and debit once per purchase',async({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page),frame=await surface(page);
  await atArchitect(frame,1);
  await expect(blueprint(frame,'1-cottage')).toBeDisabled();
  await frame.evaluate(()=>{__bw.S.gold=200;__bw.S.bank.gold=4_000_000;__bw.S.deeds=[];});
  const ids=['cottage','homestead','great-house','manor','castle'];
  const prices=[4000,14000,32000,60000,150000];
  let count=0;
  const deedIds=new Set();
  const startingGear=await frame.evaluate(()=>{
    const gear=structuredClone(__bw.S.inv);
    __bw.S.inv=Array.from({length:100},(_,i)=>({id:'full-bag-'+i,name:'Test ring',slot:'ring',
      rarity:'common',tier:1,stats:{}}));
    return gear;
  });
  for(let town=1;town<=8;town++){
    await atArchitect(frame,town);
    await expect(blueprint(frame)).toHaveCount(town===8?5:4);
    await frame.waitForFunction(total=>{
      const previews=[...document.querySelectorAll('[data-menu-page="estate.architect"]:not([hidden]) canvas')];
      return previews.length>=total&&previews.every(canvas=>
        canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some((value,index)=>index%4===3&&value>0));
    },town===8?5:4);
    if(town===1)await screenshot(page,info,'architect-painted-models');
    if(process.env.BW_HOUSEHOLD_EVIDENCE==='1'&&[2,7,8].includes(town))
      await screenshot(page,info,'architect-window-stock-'+town);
    for(let i=0;i<(town===8?5:4);i++){
      const id=town+'-'+ids[i],cost=prices[i];
      const row=blueprint(frame,id);
      await expect(row).toContainText(cost.toLocaleString('en-US'));
      const before=await frame.evaluate(()=>__bw.S.gold+__bw.S.bank.gold);
      await row.click();
      const button=buyBlueprint(frame);
      await expect(button).toHaveAccessibleName(/^Buy blueprint/);
      await expect(estatePage(frame,'quote')).toContainText(cost.toLocaleString('en-US'));
      const token=await button.getAttribute('data-menu-target');
      const quoteControl=await button.elementHandle();
      if(town===1&&i===0){
        await screenshot(page,info,'architect-split-confirmation');
        if(info.project.name.startsWith('phone-')){
          const landscape=page.viewportSize();
          await page.setViewportSize({width:390,height:720});
          await expect(button).toHaveAttribute('data-menu-target',token);
          await screenshot(page,info,'architect-portrait-390x720');
          await page.setViewportSize(landscape);
        }
      }
      await button.click();
      await quoteControl.dispatchEvent('click');
      const after=await frame.evaluate(()=>({
        purse:__bw.S.gold,bank:__bw.S.bank.gold,deed:__bw.S.deeds.at(-1),count:__bw.S.deeds.length
      }));
      expect(after).toEqual({purse:0,bank:before-cost,deed:{blueprint:id,uid:expect.any(String)},count:++count});
      expect(deedIds.has(after.deed.uid)).toBe(false);
      deedIds.add(after.deed.uid);
      if(town===1&&i===0){
        const bag=await frame.evaluate(gear=>{
          const count=__bw.S.inv.length;
          __bw.S.inv=gear;
          return count;
        },startingGear);
        expect(bag).toBe(100);
      }
    }
  }
  expect(errors).toEqual([]);
});


test('an estate blueprint builds once and saves a physical stall and tilled ground',async({page},info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page),frame=await surface(page);
  if(info.project.name.startsWith('phone-'))await page.setViewportSize({width:390,height:720});
  await frame.evaluate(()=>{__bw.S.gold=5000;__bw.S.bank.gold=0;});
  await atArchitect(frame,1);
  await blueprint(frame,'1-cottage').click();
  await buyBlueprint(frame).click();
  const deedUid = await frame.evaluate(() => __bw.S.deeds.at(-1)?.uid);
  expect(deedUid).toEqual(expect.any(String));
  await estatePage(frame,'architect').getByRole('button',{name:'Close',exact:true}).click();
  const site=await frame.evaluate(()=>{
    const [cx,cy]=Scene.towns()[1],blueprint=Estates.plan('1-cottage'), {world}=Scene.debug();
    const roaming=world.ents.filter(e=>e.wander||e.adventurer||e.agg);
    for(let radius=24;radius<125;radius++)for(let dy=-radius;dy<=radius;dy+=2)for(const dx of [-radius,radius]){
      const x=cx+dx,y=cy+dy;
      if(roaming.some(e=>Math.abs(e.x-x)+Math.abs(e.y-y)<12))continue;
      const quote=Scene.estateFits({kind:'house',blueprint,x,y});
      if(quote.why||quote.price)continue;
      const home={id:'fixture-quote',blueprint:blueprint.id,w:blueprint.w,h:blueprint.h,x,y};
      const stalls=[[x-4,y+2],[x-2,y+2]];
      if(stalls.some(([x,y])=>{
        const q=Scene.estateFits({kind:'stall',home,x,y});
        return q.why||q.objects.length;
      }))continue;
      const plot=[x+6,y+4],q=Scene.estateFits({kind:'plot',home,x:plot[0],y:plot[1]});
      if(q.why)continue;
      const entrance=Estates.xy(quote.entrance),at=[entrance[0],entrance[1]+1];
      if(world.solid[at[1]*world.w+at[0]]||world.occ.has(at[1]*world.w+at[0]))continue;
      return {x,y,at,entrance,stalls,plot};
    }
    throw Error('No clear estate fixture site.');
  });
  await frame.evaluate(site=>Scene.warp(...site.at),site);
  await frame.locator('#nav [data-t=bag]').click();
  const coach=frame.locator('#coach [data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  await openOwnedDeed(frame,deedUid);
  async function choose([x,y]){
    await frame.evaluate(([x,y])=>{
      Scene.ghost({...Scene.ghostNow(),x,y});__bw.HOST.ghostMoved();
    },[x,y]);
  }
  await choose([site.x,site.y]);
  const confirm=confirmEstatePreview(frame);
  await expect(confirm).toBeEnabled();
  await screenshot(page,info,'estate-cottage-preview');
  const beforeWrite=await frame.evaluate(()=>{
    const snapshot=()=>JSON.stringify([__bw.S.homes,__bw.S.deeds,__bw.S.gold,__bw.S.bank.gold]);
    const before=snapshot();
    const homeCount=__bw.S.homes.length;
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='brasswake.acct.v10'){
        const account=JSON.parse(value);
        if(account.worlds[account.world].homes.length>homeCount){
          Storage.prototype.setItem=write;
          throw new DOMException('Fixture could not write save','QuotaExceededError');
        }
      }
      return write.call(this,key,value);
    };
    return before;
  });
  await confirm.click();
  await expect(frame.locator('#toast')).toContainText('The save could not be written');
  expect(await frame.evaluate(()=>JSON.stringify([__bw.S.homes,__bw.S.deeds,__bw.S.gold,__bw.S.bank.gold]))).toBe(beforeWrite);
  await expect(confirm).toBeEnabled();
  await confirm.click();
  const id=await frame.evaluate(()=>__bw.S.homes.at(-1).id);
  await closeDeedBag(frame);
  await frame.evaluate(at=>Scene.warp(...at),site.at);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await expect(frame.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
  await drivePath(frame,[site.entrance]);
  expect(await at(frame)).toEqual(site.entrance);
  const manage = estatePage(frame,'manage');
  async function atHome(){
    if (await manage.isVisible()) return;
    await frame.evaluate(id=>{
      const e=Scene.find(e=>e.kind==='myhome'&&e.hid===id);
      Scene.warp(e.x,e.y+1);__bw.setCE(e);__bw.HOST.interact(e);
    },id);
  }
  await frame.evaluate(()=>{
    __bw.A.worlds[0].farm.gold=2500;
    const hoe=FarmField.tools.hoe;
    __bw.S.inv.push({...hoe});
    __bw.S.eq.weapon=hoe.id;
    __bw.save();
  });
  await atHome();
  await expect(manage.getByRole('button',{name:/^Expand/})).toHaveCount(0);
  for(const [index,action] of ['stall','stall','plot'].entries()){
    await atHome();
    await manage.locator('[data-menu-action='+JSON.stringify(action)+']').click();
    const position=site.stalls[index]||site.plot;
    await choose(position);
    const price=action==='plot'?100:400;
    await expect(estatePreview(frame)).toContainText(price+' gold');
    await expect(confirm).toBeEnabled();
    await confirm.click();
  }
  await atHome();
  await estatePage(frame,'manage').locator('[data-menu-action=plot]').click();
  await choose(site.plot);
  await expect(confirm).toBeDisabled();
  await expect(estatePreview(frame)).toContainText('already in use');
  await cancelEstatePreview(frame);
  if (await manage.isVisible()) await manage.getByRole('button',{name:'Close',exact:true}).click();
  await frame.evaluate(id=>{
    const stable=__bw.A.worlds[0].farm.stable;
    const [first,second]=Object.keys(stable.stalls);
    stable.animals.test={species:'pony',name:'Hazel',cargo:{},rider:null,stall:first};
    stable.animals.hart={species:'hart',name:'Willow',cargo:{},rider:null,stall:second};
    __bw.save();Scene.farmRefresh();
    const home=__bw.S.homes.find(h=>h.id===id);
    Scene.warp(home.x,home.y+home.h);
  },id);
  await expect.poll(()=>frame.evaluate(()=>Scene.debug().world.ents.filter(e=>e.kind==='estateanimal')
    .map(e=>e.name).sort())).toEqual(['Hazel','Willow']);
  await estateScreenshot(frame,page,info,'estate-pony-and-tilled-field');
  const entrance=await frame.evaluate(id=>{
    const b=Scene.debug().world.blds.find(o=>o.home?.id===id);
    const d=b.plan.doors[0], outside=[b.x+d.outside.x,b.y+d.outside.y];
    Scene.warp(...outside);
    return [d,d.inside].map(cell=>[b.x+cell.x,b.y+cell.y]);
  },id);
  await drivePath(frame,entrance);
  await expect.poll(()=>frame.evaluate(()=>Scene.estateFloor())).toBe(0);
  expect(await frame.evaluate(()=>Scene.debug().map===Scene.debug().world)).toBe(true);
  await drivePath(frame,[[site.x+2,site.y+2],[site.x+1,site.y+2]]);
  await frame.evaluate(()=>__bw.save());
  await estateScreenshot(frame,page,info,'estate-cottage-interior');
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').first().click();
  await expect.poll(()=>page.evaluate(()=>Scene.estateFloor()),{timeout:45000}).toBe(0);
  expect(await page.evaluate(()=>({
    purse:__bw.S.gold,wallet:__bw.A.worlds[0].farm.gold,
    animals:Object.values(__bw.A.worlds[0].farm.stable.animals).map(a=>a.name).sort(),
    occupied:new Set(Object.values(__bw.A.worlds[0].farm.stable.animals).map(a=>a.stall)).size,
    plots:Farm.tileCount(__bw.A.worlds[0].farm)
  }))).toEqual({purse:1000,wallet:2500-800-100,animals:['Hazel','Willow'],occupied:2,plots:1});
  expect(errors).toEqual([]);
});

test('a coastal cottage requires a dry perimeter and can be walked around',async({page},info)=>{
  test.setTimeout(90000);
  // The cottage is built after the world loads. Keep late resource entries
  // observable even when startup art and sound have filled the default buffer.
  await page.addInitScript(()=>performance.setResourceTimingBufferSize(4096));
  const materials=[];
  page.on('response',response=>{
    if(response.url().endsWith('/art/estates/household-materials.png')&&response.ok())
      materials.push(response.url());
  });
  const errors=observeErrors(page),frame=await surface(page);
  if(info.project.name.startsWith('phone-'))await page.setViewportSize({width:390,height:720});
  const sites=await frame.evaluate(()=>{
    const blueprint=Estates.plan('1-cottage'),{world}=Scene.debug();
    let accepted,blocked;
    const nearWater=(x,y)=>Estates.rect(x-3,y-3,blueprint.w+6,blueprint.h+6).some(key=>{
      const [a,b]=Estates.xy(key);return world.t[b*world.w+a]===4;
    });
    for(const [x,y] of estateFixtureSites(1,360,2)){
      if(accepted&&blocked)break;
      if(!nearWater(x,y))continue;
        const q=Scene.estateFits({kind:'house',blueprint,x,y});
        if(!accepted&&!q.why&&Estates.rect(x-3,y-3,blueprint.w+6,blueprint.h+6).some(key=>{
          const [a,b]=Estates.xy(key);return world.t[b*world.w+a]===4;
        })){
          const [a,b]=Estates.xy(q.entrance);
          accepted={x,y,price:q.price,approach:[a,b+1]};
        }
        if(!blocked&&q.why==='setback'&&q.errors.some(({key})=>{
          const [xx,yy]=Estates.xy(key);
          return world.t[yy*world.w+xx]===4;
        }))blocked={x,y};
    }
    if(!accepted||!blocked)throw Error('Need one accepted coastal lot and one with water in its setback');
    __bw.S.gold=2000;
    __bw.S.bank.gold=0;
    __bw.S.deeds=[{blueprint:blueprint.id,uid:'coastal-cottage'}];
    Scene.warp(...accepted.approach);
    const coastBlocked=({x,y})=>{
      const q=Scene.estateFits({kind:'house',blueprint,x,y});
      return q.why==='setback'&&q.errors.some(({key})=>{
        const [a,b]=Estates.xy(key);return world.t[b*world.w+a]===4;
      });
    };
    if(!coastBlocked(blocked)){
      for(const [x,y] of estateFixtureSites(1,360,2)){
        if(!nearWater(x,y))continue;
        if(coastBlocked({x,y})){blocked={x,y};break;}
      }
    }
    if(!coastBlocked(blocked))throw Error('Missing a separate coastal setback fixture');
    return {accepted,blocked,before:__bw.S.homes.length};
  });
  await frame.locator('#nav [data-t=bag]').click();
  await openOwnedDeed(frame,'coastal-cottage');
  const choose=site=>frame.evaluate(({x,y})=>{
    Scene.ghost({...Scene.ghostNow(),x,y});__bw.HOST.ghostMoved();
  },site);
  const confirm=confirmEstatePreview(frame);
  await choose(sites.blocked);
  await expect(confirm).toBeDisabled();
  await expect(estatePreview(frame)).toContainText('Leave one buildable square');
  expect(await frame.evaluate(()=>[__bw.S.homes.length,__bw.S.gold])).toEqual([sites.before,2000]);
  await choose(sites.accepted);
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect.poll(()=>frame.evaluate(()=>__bw.S.homes.length)).toBe(sites.before+1);
  const corners=await frame.evaluate(price=>{
    const h=__bw.S.homes.at(-1),{world}=Scene.debug();
    const ring=Estates.setback(h.x,h.y,h.w,h.h);
    if(__bw.S.gold!==2000-price||h.land||h.gate||
       !ring.every(key=>{
         const [x,y]=Estates.xy(key),i=y*world.w+x;
         return world.t[i]<=1&&!world.solid[i];
       }))throw Error('The complete dry walking ring must be open and unclaimed');
    const [left,top,right,bottom]=[h.x-1,h.y-1,h.x+h.w,h.y+h.h];
    // The feet sit toward the bottom of each tile. Offset into the dry strip
    // along the back wall while keeping the entire route in the same tiles.
    const north=top-.18;
    const corners=[[left,north],[right,north],[right,bottom],[left,bottom],[left,north]];
    Scene.hop(left,top);
    return corners;
  },sites.accepted.price);
  await closeDeedBag(frame);
  await frame.waitForFunction(()=>!Scene.debug().map.pending);
  await expect(frame.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
  for(const [i,corner] of corners.entries()){
    const axis=i%2===0?1:0;
    const route=await frame.evaluate(({axis,corner})=>{
      const {P}=Scene.debug(), point=[P.fx,P.fy];
      const from=point[axis], to=corner[axis], sign=Math.sign(to-from), points=[];
      for(let cell=Math.round(from)+sign;(to-cell)*sign>0;cell+=sign){
        const tile=point.slice();
        tile[axis]=cell;
        points.push(tile);
      }
      point[axis]=to;
      return points.concat([point]);
    },{axis,corner});
    await drivePath(frame,route,axis===0);
    const actual=await frame.evaluate(()=>({cell:Scene.pos(),feet:[Scene.debug().P.fx,Scene.debug().P.fy]}));
    expect(actual.cell,'perimeter position with feet at '+JSON.stringify(actual.feet)).toEqual(corner.map(Math.round));
  }
  expect(await frame.evaluate(()=>{
    const {world}=Scene.debug(),home=__bw.S.homes.at(-1);
    return {fences:!!world.estates.fences,gate:!!home.gate,land:!!home.land};
  })).toEqual({fences:false,gate:false,land:false});
  await frame.waitForFunction(()=>performance.getEntriesByType('resource')
    .some(e=>e.name.endsWith('/art/estates/household-materials.png')));
  const atlas=await frame.evaluate(()=>{
    const resources=performance.getEntriesByType('resource');
    const index=resources.findIndex(e=>e.name.endsWith('/art/estates/household-materials.png'));
    return {url:resources[index].name,position:index+1,total:resources.length};
  });
  expect(materials,'successful cottage atlas response').toContain(atlas.url);
  info.annotations.push({type:'cottage-atlas',description:atlas.position+' of '+atlas.total});
  await estateScreenshot(frame,page,info,'estate-open-coastal-setback');
  expect(errors).toEqual([]);
});

test('a coastal castle keeps its physical footprint and stairs on the surface',async({page},info)=>{
  const waitForRequests=waitForWorldRequests(page);
  test.setTimeout(150000);
  const errors=observeErrors(page),frame=await surface(page);
  if(info.project.name.startsWith('phone-'))await page.setViewportSize({width:390,height:720});
  const site=await frame.evaluate(()=>{
    const blueprint=Estates.plan('8-castle'),{world}=Scene.debug();
    for(const [x,y] of estateFixtureSites(1,380,4)){
      const shore=Estates.rect(x-5,y-5,blueprint.w+10,blueprint.h+10).filter(key=>{
        const [a,b]=Estates.xy(key);return world.t[b*world.w+a]===4;
      });
      if(!shore.length)continue;
      const q=Scene.estateFits({kind:'house',blueprint,x,y});
      if(q.why)continue;
      const h={id:'castle-test',name:'Aldermoot Castle',layout:2,blueprint:blueprint.id,
        x,y,w:blueprint.w,h:blueprint.h,shape:blueprint.shape,r:Scene.estateRegion(x,y),
        land:q.cells,gate:q.gate,chest:[],cleared:Object.fromEntries(q.objects.map(o=>[o.id,o]))};
      __bw.S.homes.push(h);
      Scene.addHome(h);
      const b=world.blds.find(o=>o.home?.id===h.id),d=b.plan.doors[0],building=b;
      Scene.warp(b.x+d.outside.x,b.y+d.outside.y+1);
      const installed=q.cells.filter(key=>{
        const [a,b]=Estates.xy(key);return world.estates.building.get(b*world.w+a)===building;
      });
      return {owned:installed.length,expected:blueprint.w*blueprint.h,shore:shore.length,
        enclosed:b.plan.tiles.every(tile=>tile!==Buildings.COURT),
        hall:b.plan.tiles[Math.floor(b.h/2)*b.w+Math.floor(b.w/2)]===Buildings.FLOOR,
        fences:!!world.estates.fences,
        doorway:[d.outside,d,d.inside].map(p=>[b.x+p.x,b.y+p.y]),
        stairs:b.estateStairs.map(v=>({street:v.street,landing:v.landing,stair:[v.stair.x,v.stair.y],
          westAisle:Math.floor((v.stairEdges?.[0]??v.stair.x-.5)-Movement.radius)}))};
    }
    throw Error('No qualified coastal castle fixture site');
  });
  expect(site.enclosed).toBe(true);
  expect(site.hall).toBe(true);
  expect(site.owned).toBe(site.expected);
  expect(site.shore).toBeGreaterThan(0);
  expect(site.fences).toBe(false);
  // The thumb driver budgets movement per tile. Supply every tile between
  // turns on these long castle aisles, including the return after reloading.
  async function walkCastle(view, turns) {
    const path = [];
    let [x, y] = await at(view);
    for (const [nextX, nextY] of turns) {
      const dx = nextX - x, dy = nextY - y;
      if (!dx || !dy) {
        for (let step = 1; step < Math.abs(dx || dy); step++) {
          path.push([x + step * Math.sign(dx), y + step * Math.sign(dy)]);
        }
      }
      path.push([nextX, nextY]);
      x = nextX;
      y = nextY;
    }
    await drivePath(view, path);
  }
  await estateScreenshot(frame,page,info,'castle-coast-exterior');
  await walkCastle(frame,site.doorway.slice(0,2));
  expect(await at(frame)).toEqual(site.doorway[1]);
  await estateScreenshot(frame,page,info,'castle-coast-threshold');
  expect(await frame.evaluate(()=>Scene.debug().labels.some(({e})=>e.kind==='myhome'&&e.hid==='castle-test'))).toBe(false);
  await walkCastle(frame,site.doorway.slice(2));
  await expect.poll(()=>frame.evaluate(()=>Scene.estateFloor())).toBe(0);
  await estateScreenshot(frame,page,info,'castle-coast-interior');
  const first=site.stairs[0],second=site.stairs[1];
  await walkCastle(frame,[[first.street[0],site.doorway[2][1]],first.street,first.stair,first.landing]);
  await expect.poll(()=>frame.evaluate(()=>Scene.estateFloor())).toBe(1);
  const aisle=second.street[0]-1;
  await walkCastle(frame,[[aisle,first.landing[1]],[aisle,second.street[1]],second.street]);
  expect(await at(frame)).toEqual(second.street);
  await walkCastle(frame,[second.stair,second.landing]);
  await expect.poll(()=>frame.evaluate(()=>Scene.estateFloor())).toBe(2);
  expect(await frame.evaluate(()=>Scene.debug().map===Scene.debug().world)).toBe(true);
  await frame.evaluate(()=>__bw.save());
  await estateScreenshot(frame,page,info,'castle-coast-upper-floor');
  await frame.evaluate(()=>Scene.pause());
  await waitForRequests();
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').first().click();
  // The floor is restored before controls are enabled on a cold load.
  await waitForSavedCharacter(page);
  await expect.poll(()=>page.evaluate(()=>Scene.estateFloor()),{timeout:45000}).toBe(2);
  expect(await page.evaluate(()=>Scene.debug().map===Scene.debug().world)).toBe(true);
  await walkCastle(page,[second.stair,second.street]);
  await expect.poll(()=>page.evaluate(()=>Scene.estateFloor())).toBe(1);
  // Walk around the tread and enter at the upper mouth.
  const homeAisle=first.westAisle;
  await walkCastle(page,[[homeAisle,second.street[1]],[homeAisle,first.landing[1]],first.landing]);
  expect(await at(page)).toEqual(first.landing);
  await walkCastle(page,[first.stair,first.street]);
  await expect.poll(()=>page.evaluate(()=>Scene.estateFloor())).toBe(0);
  await walkCastle(page,[[site.doorway[2][0],first.street[1]],...site.doorway.slice().reverse()]);
  await expect.poll(()=>page.evaluate(()=>Scene.estateFloor())).toBeUndefined();
  expect(await at(page)).toEqual(site.doorway[0]);
  expect(errors).toEqual([]);
});

test('a foreign cottage has identical local snow in its placement preview and built roof',async({page},info)=>{
  test.setTimeout(105000);
  if(info.project.name.startsWith('phone-'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page),frame=await surface(page);
  const {lot,blockedApproach}=await frame.evaluate(()=>{
    const [cx,cy]=Scene.towns()[7],blueprint=Estates.plan('1-cottage'),{world,movementClear}=Scene.debug();
    const moving=world.ents.filter(e=>e.wander||e.adventurer||e.agg);
    const walkable=([x,y])=>{
      const index=y*world.w+x;
      return !!world.seen[index]&&world.t[index]<=1&&!world.solid[index]&&!world.occ.has(index)&&movementClear(x,y,x,y);
    };
    // Find a generated obstacle on the approach that an accepted construction quote can clear.
    let blockedApproach;
    for(const [x,y] of estateFixtureSites(7)){
      const q=Scene.estateFits({kind:'house',blueprint,x,y});
      if(q.why||!q.objects.some(object=>object.key===q.entrance))continue;
      const gate=Estates.xy(q.entrance),[a,b]=gate;
      if(!world.solid[b*world.w+a])continue;
      blockedApproach={gate,walkable:walkable(gate),solid:true,clearable:true};
      break;
    }
    if(!blockedApproach)throw Error('No clearable scenery at a Highwatch cottage approach');
    function* candidates(){
      for(let radius=20;radius<145;radius++)for(let offset=-radius;offset<=radius;offset++){
        yield [cx+offset,cy-radius];
        yield [cx+offset,cy+radius];
        yield [cx-radius,cy+offset];
        yield [cx+radius,cy+offset];
      }
    }
    for(const [x,y] of candidates()){
      if(x<3||y<3||x>=world.w-blueprint.w-3||y>=world.h-blueprint.h-3)continue;
      const index=y*world.w+x;
      if(world.reg[index]!==7||world.t[index]>1||!world.seen[index]||Geography.inTown(x,y,4))continue;
      if(moving.some(e=>Math.abs(e.x-x)+Math.abs(e.y-y)<14))continue;
      const quote=Scene.estateFits({kind:'house',blueprint,x,y});
      if(quote.why)continue;
      const gate=Estates.xy(quote.entrance);
      if(!walkable(gate))continue;
      __bw.S.gold=(quote.price||0)+20000;
      (__bw.S.deeds||=[]).push({blueprint:blueprint.id,uid:'snow-proof-cottage'});
      __bw.save();
      Scene.warp(...gate);
      return {lot:{x,y,gate},blockedApproach};
    }
    throw Error('No clear cottage site with a walkable approach in the Highwatch climate');
  });
  expect(blockedApproach).toEqual({gate:[expect.any(Number),expect.any(Number)],walkable:false,solid:true,clearable:true});
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  expect(await at(frame)).toEqual(lot.gate);
  await frame.locator('#nav [data-t=bag]').click();
  const coach=frame.locator('#coach [data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  await openOwnedDeed(frame,'snow-proof-cottage');
  await frame.evaluate(({x,y})=>{
    Scene.ghost({...Scene.ghostNow(),x,y});__bw.HOST.ghostMoved();
  },lot);
  const confirm=confirmEstatePreview(frame);
  await expect(confirm).toBeEnabled();
  const drawWeather=()=>frame.evaluate(()=>{
    const d=Scene.debug(),canvas=document.querySelector('#stage canvas.game'),g=canvas.getContext('2d');
    const original=g.drawImage,submitted=new Set();
    const ids=window.testWeatherIds||=(new Map());
    g.drawImage=function(image,...args){submitted.add(image);return original.call(this,image,...args);};
    try{d.draw();}finally{g.drawImage=original;}
    const {surfaces,bytes,budget}=d.roofWeather(),snow=[];
    for(const image of surfaces){
      if(!submitted.has(image))continue;
      const pixels=image.getContext('2d').getImageData(0,0,image.width,image.height).data;
      let ice=0;
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i]>145&&pixels[i+1]>167&&pixels[i+2]>160&&pixels[i+3]>105)ice++;
      }
      if(ice>10){
        if(!ids.has(image))ids.set(image,ids.size+1);
        snow.push([ids.get(image),ice]);
      }
    }
    return {snow:snow.sort((a,b)=>a[0]-b[0]),bytes,budget};
  });
  const preview=await drawWeather();
  expect(preview.snow.length).toBeGreaterThan(0);
  await screenshot(page,info,'highwatch-foreign-cottage-placement');
  await confirm.click();
  const house=await frame.evaluate(()=>{
    const {world}=Scene.debug(),home=__bw.S.homes.at(-1);
    return {plan:home.blueprint,region:world.reg[home.y*world.w+home.x],x:home.x,y:home.y};
  });
  expect(house).toEqual({plan:'1-cottage',region:7,x:lot.x,y:lot.y});
  await closeDeedBag(frame);
  const built=await drawWeather();
  expect(built.snow).toEqual(preview.snow);
  expect(built.bytes).toBeLessThanOrEqual(built.budget);
  await screenshot(page,info,'highwatch-foreign-cottage-built');
  expect(errors).toEqual([]);
});

test('a prior-release cottage expands in place with paid land and contents intact',async({page})=>{
  const frame=await surface(page);
  const result=await frame.evaluate(()=>{
    const p=Estates.plan('1-cottage'), {world}=Scene.debug();
    const old={...p,w:p.old[0],h:p.old[1]};
    for(const [x,y] of estateFixtureSites(1)){
      const both=[Scene.estateFits({kind:'house',blueprint:old,x,y},true),
        Scene.estateFits({kind:'house',blueprint:p,x,y},true)];
      if(both.some(q=>q.why||q.price))continue;
      const q=both[0];
      const h={id:'prior-cottage',blueprint:p.id,name:'Prior cottage',x,y,w:old.w,h:old.h,
        r:Scene.estateRegion(x,y),shape:p.shape,chest:[{id:'heirloom'}],land:q.cells,gate:q.gate};
      const prior=new Set(h.land);
      __bw.S.homes.push(h);
      const changed=Scene.restoreHomes(__bw.S.homes);
      const b=world.blds.find(o=>o.home?.id===h.id);
      if(!changed){
        __bw.S.homes.pop();
        Scene.restoreHomes(__bw.S.homes);
        continue;
      }
      return {layout:h.layout,width:h.w,depth:h.h,allLand:[...prior].every(key=>h.land.includes(key)),
        item:h.chest[0].id,walkIn:b.walkInEstate,convertedAgain:Scene.restoreHomes(__bw.S.homes)};
    }
    throw Error('No estate fixture for a legal in-place conversion');
  });
  expect(result).toEqual({layout:2,width:5,depth:5,allLand:true,item:'heirloom',walkIn:true,convertedAgain:false});
});

test('an obstructed legacy rebuild can relocate with its stall and household contents',async({page})=>{
  const frame=await surface(page);
  const setup=await frame.evaluate(()=>{
    const p=Estates.plan('1-cottage'),old={...p,w:p.old[0],h:p.old[1]};
    for(const [x,y] of estateFixtureSites(1)){
      const quote=Scene.estateFits({kind:'house',blueprint:old,x,y},true);
      if(quote.why)continue;
      const {world}=Scene.debug(),sx=x+3,sy=y;
      if(!Estates.rect(sx,sy,2,4).every(key=>{
        const [a,b]=Estates.xy(key),i=b*world.w+a;
        return world.t[i]<=1&&!world.solid[i]&&!world.occ.has(i)&&world.seen[i];
      }))continue;
      const h={id:'refit-test',blueprint:p.id,name:'Farm cottage',x,y,w:old.w,h:old.h,
        r:Scene.estateRegion(x,y),shape:p.shape,mat:0,land:quote.cells,gate:quote.gate,
        chest:[],xch:1,stalls:{'stall-1':{id:'stall-1',x:sx,y:sy}},
        cleared:Object.fromEntries(quote.objects.map(o=>[o.id,o]))};
      __bw.S.homes.push(h);
      Scene.restoreHomes(__bw.S.homes);
      if(h.layout)throw Error('Obstructed footprint was incorrectly replaced');
      const e=Scene.find(e=>e.kind==='myhome'&&e.hid===h.id);
      let reachable=false;
      for(const [dx,dy] of [[0,1],[0,0],[-1,0],[1,0],[-1,1],[1,1]]){
        const at=[e.x+dx,e.y+dy],i=at[1]*world.w+at[0];
        if(world.solid[i]||world.t[i]>1)continue;
        Scene.hop(...at);
        if(Scene.farmReach(e)){reachable=true;break;}
      }
      if(!reachable){
        Scene.dropHome(h.id);
        __bw.S.homes.pop();
        continue;
      }
      const f=__bw.A.worlds[0].farm;
      f.stable.stalls={'stall-1':{home:h.id}};
      f.stable.capacity=1;
      f.stable.animals={pet:{species:'pony',name:'Hazel',cargo:{},rider:null,stall:'stall-1'}};
      __bw.save();
      __bw.setCE(e);
      __bw.HOST.interact(e);
      return {id:h.id,x,y,owned:h.land.length};
    }
    throw Error('No legacy fixture with an obstructing stall');
  });
  await estatePage(frame,'manage').locator('[data-menu-action=relocate]').click();
  await expect(estatePreview(frame)).toBeVisible();
  const at=await frame.evaluate(()=>{
    const ghost=Scene.ghostNow();
    // The rebuilt town and its service approaches occupy more of the old
    // search rectangle. Survey dry countryside around the original home.
    const {home}=ghost;
    for(let y=home.y-80;y<=home.y+100;y+=3)for(let x=home.x-100;x<=home.x+100;x+=3){
      if(Scene.estateRegion(x,y)!==home.r||Geography.inTown(x,y,7))continue;
      const q=Scene.estateFits({...ghost,x,y});
      if(q.why)continue;
      Scene.ghost({...ghost,x,y});
      __bw.HOST.ghostMoved();
      return {point:[x,y],shift:q.assetShift};
    }
    throw Error('No safe relocation fixture');
  });
  await expect(estatePreview(frame)).toContainText('0 gold');
  await confirmEstatePreview(frame).click();
  const result=await frame.evaluate(id=>{
    const h=__bw.S.homes.find(h=>h.id===id),{world}=Scene.debug();
    return {id:h.id,at:[h.x,h.y],layout:h.layout,owned:h.land.length,chest:h.xch,
      stall:[h.stalls['stall-1'].x,h.stalls['stall-1'].y],animal:Scene.find(e=>e.kind==='estateanimal'&&e.stallId==='stall-1')?.name,
      buildings:world.blds.filter(b=>b.home?.id===id).length};
  },setup.id);
  expect(result).toEqual({id:setup.id,at:at.point,layout:2,owned:expect.any(Number),chest:1,
    stall:[at.point[0]+3+at.shift[0],at.point[1]+at.shift[1]],animal:'Hazel',buildings:1});
  expect(result.owned).toBeGreaterThanOrEqual(setup.owned);
});

test('an estate can pay to clear five generated trees',async({page},info)=>{
  test.setTimeout(90000);
  const frame=await surface(page);
  const site=await frame.evaluate(()=>{
    const blueprint=Estates.plan('1-great-house'),{world}=Scene.debug();
    for(let y=12;y<world.h-20;y++)for(let x=12;x<world.w-20;x++){
      let trees=0;
      for(let row=0;row<blueprint.h;row++)for(let col=0;col<blueprint.w;col++){
        const scenery=world.o[(y+row)*world.w+x+col];
        if(scenery>0&&scenery<4)trees++;
      }
      if(trees!==5)continue;
      const quote=Scene.estateFits({kind:'house',blueprint,x,y});
      if(quote.why||quote.objects.length!==5||quote.objects.some(object=>object.type!=='tree'))continue;
      const at=Estates.xy(quote.entrance);
      const keys=quote.objects.map(object=>object.key);
      const blocked=keys.filter(key=>{
        const [tx,ty]=Estates.xy(key),i=ty*world.w+tx;
        return world.solid[i]&&!world.seen[i];
      });
      __bw.S.gold=500;
      __bw.S.bank.gold=0;
      __bw.S.deeds=[{blueprint:blueprint.id,uid:'tree-clearance-cottage'}];
      Scene.warp(...at);
      return {x,y,keys,blocked};
    }
    throw Error('No legal estate site with five trees on the generated map');
  });
  expect(site.blocked).toEqual(site.keys);
  await frame.locator('#nav [data-t=bag]').click();
  const coach=frame.locator('#coach [data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  await openOwnedDeed(frame,'tree-clearance-cottage');
  await frame.evaluate(({x,y})=>{
    Scene.ghost({...Scene.ghostNow(),x,y});
    __bw.HOST.ghostMoved();
  },site);
  const preview=estatePreview(frame);
  await expect(preview).toContainText('5 objects to clear');
  await expect(preview).toContainText('500 gold');
  await screenshot(page,info,'five-tree-clearance-quote');
  await preview.getByRole('button',{name:'Build here',exact:true}).click();
  function storedSite(){
    const h=__bw.S.homes.at(-1),m=Scene.debug().world;
    const cleared=Object.values(h.cleared).map(o=>o.key);
    const present=cleared.filter(key=>{
      const [x,y]=Estates.xy(key);
      return m.o[y*m.w+x]!==0;
    });
    return {cleared,present,purse:__bw.S.gold,deeds:__bw.S.deeds.length};
  }
  const expected={cleared:site.keys,present:[],purse:0,deeds:0};
  expect(await frame.evaluate(storedSite)).toEqual(expected);
  await closeDeedBag(frame);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  await page.waitForFunction(()=>Scene.pos()&&Scene.debug().map);
  expect(await page.evaluate(storedSite)).toEqual(expected);
});

test('a painted NPC on a landmark threshold holds the physical door open',async({page},info)=>{
  const errors=observeErrors(page),frame=await surface(page);
  const marker=await frame.evaluate(()=>{
    const {world}=Scene.debug(), b=world.blds.find(b=>b.r===1&&b.townLandmark==='bank');
    const index=b.plan.doors.findIndex(d=>d.side==='east'),d=b.plan.doors[index],x=b.x+d.x,y=b.y+d.y;
    Scene.warp(...Scene.safePosition([x+3,y],1));
    const original=world.ents.find(e=>e.kind==='folk'&&e.npcLook&&e.r===1);
    if(!original)throw Error('No painted Tallyport resident.');
    const resident={...original,id:'estate-door-probe',x,y,fx:x,fy:y,wander:0,tx:null,ty:null};
    const key=y*world.w+x;
    world.ents.push(resident);
    world.occ.set(key,resident);
    return {key,index,id:b.plan.id};
  });
  const amount=()=>frame.evaluate(({id,index})=>Scene.debug().world.blds.find(b=>b.plan?.id===id).doorMotion?.[index]?.amount??0,marker);
  const aperture=()=>frame.evaluate(({id,index})=>{
    const poly=Scene.measuredDoors(id).find(d=>d.index===index).polygon;
    const canvas=document.querySelector('#stage canvas.game'), g=canvas.getContext('2d');
    const pixels=[];
    for(let i=1;i<8;i++)for(let j=1;j<9;j++){
      const x=poly[0][0]+i/8*(poly[1][0]-poly[0][0])+j/9*(poly[3][0]-poly[0][0]);
      const y=poly[0][1]+i/8*(poly[1][1]-poly[0][1])+j/9*(poly[3][1]-poly[0][1]);
      pixels.push([...g.getImageData(Math.floor(x*canvas.width/canvas.clientWidth),Math.floor(y*canvas.height/canvas.clientHeight),1,1).data].slice(0,3));
    }
    return pixels;
  },marker);
  await expect.poll(amount).toBe(1);
  const opened=await aperture();
  await screenshot(page,info,'door-held-by-npc');
  await frame.evaluate(key=>{
    const {world}=Scene.debug();
    world.occ.delete(key);
    world.ents=world.ents.filter(e=>e.id!=='estate-door-probe');
  },marker.key);
  await expect.poll(amount).toBe(0);
  const closed=await aperture();
  expect(closed.filter((rgb,i)=>rgb.some((c,k)=>Math.abs(c-opened[i][k])>12)).length).toBeGreaterThan(10);
  expect(errors).toEqual([]);
});

test('a paid legacy deed places one home with no second debit and survives reload',async({page},info)=>{
  const errors=observeErrors(page), account=fixtureAccount(), world=account.worlds[0];
  const waitForRequests=waitForWorldRequests(page);
  world.main=world.cur=0;
  world.estateVersion=0;
  world.slots[0]=fixtureCharacter({
    name:'Legacy deed owner', path:'mage', look:4, pos:[320,933],
    gold:0, bank:{gold:0,items:[]}, deeds:[{shape:0,mat:2},{shape:0,mat:2}],
    tabs:{bag:1,hero:1,map:1,ledger:1}
  });
  await installEstateSiteFixture(page);
  await page.addInitScript(saved=>{
    const key='brasswake.acct.v10';
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(saved));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  }, JSON.parse(JSON.stringify(account)));
  await page.goto('/index.html?visual_test=1',{waitUntil:'domcontentloaded'});
  await sessionAction(page,'play').click();
  const frame=page.mainFrame();
  await waitForSavedCharacter(frame);
  const deedUids=await frame.evaluate(()=>__bw.S.deeds.map(deed=>deed.uid));
  expect(deedUids).toEqual(['legacy-0','legacy-1']);
  const plot=await frame.evaluate(()=>{
    const world=__bw.A.world;
    const {world:map}=Scene.debug();
    // Search every side of Tallyport and leave room for moving creatures.
    // Build here rechecks occupancy after the preview.
    const roamers=map.ents.filter(e=>e.wander || e.kind==='mon' || e.adventurer);
    for(const [x,y] of estateFixtureSites(1,120)){
      const at=[x+1,y+4],cell=at[1]*map.w+at[0];
      if(!map.seen[cell]||map.solid[cell]||map.occ.has(cell))continue;
      if(roamers.some(e=>e.x>=x-9&&e.x<=x+11&&e.y>=y-13&&e.y<=y+11))continue;
      if(!Scene.homeFits(x,y,3,2))return {x,y,at,world,before:__bw.S.homes.length};
    }
    throw Error('No dry cottage site near Tallyport');
  });
  await frame.locator('#nav [data-t=bag]').click();
  const coach=frame.locator('#coach [data-a=coachok]');if(await coach.isVisible())await coach.click();
  await openOwnedDeed(frame,deedUids[0]);
  await expect(estatePreview(frame)).toBeVisible();
  await frame.evaluate(()=>{Scene.ghost({x:1,y:1,w:3,h:2});__bw.HOST.ghostMoved();});
  await expect(confirmEstatePreview(frame)).toBeDisabled();
  await confirmEstatePreview(frame).dispatchEvent('click');
  expect(await frame.evaluate(()=>__bw.S.deeds.map(deed=>deed.uid))).toEqual(deedUids);
  await cancelEstatePreview(frame);
  await frame.evaluate(p=>Scene.warp(...p.at),plot);
  await frame.locator('#nav [data-t=bag]').click();
  await openOwnedDeed(frame,deedUids[0]);
  const confirm=confirmEstatePreview(frame);
  await expect(confirm).toBeEnabled();
  const submitted=await confirm.elementHandle();
  await confirm.click();
  await submitted.dispatchEvent('click');
  const home=await frame.evaluate(()=>({deeds:__bw.S.deeds.length,homes:__bw.S.homes.length,
    gold:__bw.S.gold+__bw.S.bank.gold,house:__bw.S.homes.at(-1)}));
  expect(await frame.evaluate(()=>__bw.S.deeds.map(deed=>deed.uid))).toEqual([deedUids[1]]);
  expect(home).toMatchObject({deeds:1,homes:plot.before+1,gold:0,house:{x:plot.x,y:plot.y,shape:0,mat:2}});
  const saved=await frame.evaluate(id=>{
    const account=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    return account.worlds[account.world].homes.find(h=>h.id===id);
  },home.house.id);
  expect(saved).toMatchObject(home.house);
  await closeDeedBag(frame);
  await screenshot(page,info,'legacy-log-cottage-placed');
  await waitForRequests();
  await page.reload({waitUntil:'domcontentloaded'});
  await sessionAction(page,'play').click();
  const restored = await page.waitForFunction(id => {
    if (!Scene.debug().map || !Scene.find(entity => entity.hid === id)) return null;
    return __bw.S?.homes.find(house => house.id === id) ?? null;
  }, home.house.id, {polling:100,timeout:45000});
  expect(await restored.jsonValue()).toMatchObject(home.house);
  expect(errors).toEqual([]);
});

test('regional architecture reuses connected painted components without changing structural masks',async({page})=>{
  const errors=observeErrors(page),frame=await surface(page);
  const results=await frame.evaluate(async()=>{
    const sheets=new Map(),cache=new Map();
    await Promise.all(ArchitectureArt.files.map(async file=>{const im=new Image();im.src='art/'+file;await im.decode();sheets.set(file,im);}));
    const piece=key=>{
      if(cache.has(key))return cache.get(key);const entry=ArchitectureArt.at[key];if(!entry)return null;
      const [x,y,w,h]=entry.r,c=document.createElement('canvas');c.width=w;c.height=h;c.hr=1;
      c.getContext('2d').drawImage(sheets.get(entry.f),x,y,w,h,0,0,w,h);cache.set(key,c);return c;
    };
    const results=[];
    for(let r=1;r<=8;r++)for(const [i,spec]of [{w:12,h:8},{w:10,h:8,shape:'L'},{w:11,h:11,shape:'courtyard'}].entries()){
      const plan=Buildings.compile({id:'region-'+r+'-fixture-'+i,...spec,doors:['south','east']}),before=JSON.stringify(plan);
      const view=BuildingView.create(plan,{piece,r,painted:true,storeyLift:38}),pixels=view.roof.getContext('2d').getImageData(0,0,view.roof.width,view.roof.height).data;
      let holes=0;for(let p=0;p<pixels.length/4;p++){
        const tile=Math.floor(p/view.roof.width/48)*plan.w+Math.floor(p%view.roof.width/48);
        if(pixels[p*4+3]!==plan.roof[tile]*255)holes++;
      }
      const corners=view.walls.filter(w=>w.role?.endsWith('-corner'));
      results.push({r,shape:plan.shape,holes,unchanged:before===JSON.stringify(plan),
        unjoined:corners.filter(w=>!view.upperWalls.some(u=>u.role===w.role&&u.x===w.x&&Math.abs(w.y-u.y-38)<.01)).length,
        insideCorners:corners.filter(w=>w.role==='inner-corner').length});
      for(const c of [view.floor,view.roof,...view.walls.map(w=>w.image),...view.upperWalls.map(w=>w.image)])c.width=c.height=0;
    }
    return results;
  });
  expect(results).toHaveLength(24);
  for(const result of results){expect(result.holes).toBe(0);expect(result.unjoined).toBe(0);expect(result.unchanged).toBe(true);if(result.shape==='L')expect(result.insideCorners).toBe(1);}
  expect(errors).toEqual([]);
});

test('world and owned-house architecture retain regional materials, paint choices and physical ownership',async({page})=>{
  const errors=observeErrors(page),frame=await surface(page);
  const result=await frame.evaluate(()=>{
    const {world,bldSpr}=Scene.debug(),before=world.solid.slice(),scenery=world.blds.filter(b=>!b.modular&&!b.home),missing=[];
    for(const b of scenery){const image=bldSpr(b);if(!image.architecture||image.architectureRegion!==b.r||!image.c.width)missing.push(b.slot);}
    const homes=[];
    for(let shape=0;shape<Content.HOUSES.length;shape++){
      const [,w,h]=Content.HOUSES[shape],home={id:'visual-'+shape,shape,mat:shape%Content.HMAT.length,wall:'#e0c9ab',roof:'#95533a'},o={w,h,r:1,home},saved=JSON.stringify(home);
      const a=Scene.homeSpr(o),first=a.c.toDataURL();home.wall='#7da6bd';home.roof='#4a687c';const b=Scene.homeSpr(o);
      const expectedMaterial={Stone:7,Timber:1,Log:2}[Content.HMAT[home.mat][0]];
      homes.push({shape,painted:!!a.architecture&&!!b.architecture,material:a.architectureRegion===expectedMaterial&&b.architectureRegion===expectedMaterial,
        recoloured:first!==b.c.toDataURL(),dimensions:a.c.width===b.c.width&&a.c.height===b.c.height,
        unchanged:JSON.stringify({...home,wall:'#e0c9ab',roof:'#95533a'})===saved});
    }
    const {movementClear,movementTile}=Scene.debug();
    const dry=at=>Movement.clear(...at,(x,y)=>movementTile(x,y)||world.t[y*world.w+x]===4);
    const padPath=points=>points.every((at,i)=>dry(at)&&(!i||movementClear(...points[i-1],...at)));
    const portalPads=world.ents.filter(e=>e.kind==='stairs').map(e=>{
      const {site,landing,path}=e.entrance, sill=[e.x,e.y];
      const rear=site.base.points.slice(site.front.length);
      // Sweep the authored rear edge from outside the footprint.
      // The live controller must reject each sweep even when the coarse tile is open.
      const sweeps=rear.slice(1).flatMap((point,i)=>{
        const edge=point.map((coord,j)=>(coord+rear[i][j])/2-.5);
        const from=edge.map(n=>n-.45),to=edge.map(n=>n+.45);
        if(LandmarkFootprints.footInside(site.base,...from)||!LandmarkFootprints.footInside(site.base,...to))return [];
        const worldPoint=([x,y])=>[x+e.x,y+e.y];
        return [[worldPoint(from),worldPoint(to)]];
      });
      const backed=sweeps.filter(([from])=>dry(from)).length>=2&&sweeps.every(([from,to])=>!movementClear(...from,...to));
      return {r:e.r,clear:padPath([landing,sill]),backed,apron:padPath([landing,...path.slice(0,3)])};
    });
    Scene.debug().draw();
    return {scenery:scenery.length,missing,homes,collision:world.solid.every((v,i)=>v===before[i]),portalPads};
  });
  expect(result.scenery).toBeGreaterThan(50);expect(result.missing).toEqual([]);expect(result.collision).toBe(true);
  for(const home of result.homes)expect(home).toMatchObject({painted:true,material:true,recoloured:true,dimensions:true,unchanged:true});
  expect(result.portalPads).toHaveLength(8);
  for(const pad of result.portalPads)expect(pad,'Region '+pad.r).toMatchObject({clear:true,backed:true,apron:true});
  expect(errors).toEqual([]);
});

const arrow = ([dx, dy]) => dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp';

async function press(frame, delta, target, { center = false, walk = false } = {}) {
  const before = await at(frame), key = arrow(delta);
  const keyboard = frame.page().keyboard;
  // The harness is inside an iframe. Focus it before sending native keyboard input.
  await frame.locator('body').evaluate(body => { body.tabIndex = -1; body.focus({ preventScroll: true }); });
  const [sx,sy] = await frame.evaluate(([dx,dy])=>Scene.projectHeading(dx,dy),delta);
  const projected = Math.abs(sx-delta[0])>.01 || Math.abs(sy-delta[1])>.01;
  const mouse = frame.page().mouse;
  if(projected){
    const box=await frame.locator('.movement-joystick').boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await mouse.move(x,y);
    await mouse.down();
    const throwDistance=box.width * (walk ? .30 : .36);
    await mouse.move(x+sx*throwDistance,y+sy*throwDistance);
  }else await keyboard.down(key);
  try {
    if (before.every((value, i) => value === target[i])) {
      // A centre-to-wall approach needs several simulation frames. Observe
      // actual travel and collision while the native key remains held.
      const contact = await frame.evaluate(({ target, delta }) => new Promise((resolve, reject) => {
        let previous, first, stable = 0, done = false;
        const timeout = setTimeout(() => { done = true; reject(Error('Held movement did not settle against the wall')); }, 3500);
        function sample() {
          if (done) return;
          const p = Scene.debug().P, feet = [p.fx, p.fy], cell = Scene.pos(), moving = Scene.traveling();
          if (cell.some((value, i) => value !== target[i])) {
            done = true; clearTimeout(timeout); reject(Error('Held movement crossed the blocked cell')); return;
          }
          const approached = (feet[0]-target[0])*delta[0]+(feet[1]-target[1])*delta[1] > .1;
          if (approached && !moving && previous && feet.every((value, i) => value === previous[i])) {
            if (!stable) first = previous;
            stable++;
          } else stable = 0;
          if (stable === 3) {
            done = true; clearTimeout(timeout); resolve({ first, feet, cell, moving }); return;
          }
          previous = feet; requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }), { target, delta });
      expect(contact.feet).toEqual(contact.first);
      expect(contact.cell).toEqual(target);
      expect(contact.moving).toBe(false);
    } else {
      await frame.waitForFunction(({ target, delta, center }) => {
        if (!Scene.pos().every((n, i) => n === target[i])) return false;
        if (!center) return true;
        const { P } = Scene.debug();
        return (P.fx - target[0]) * delta[0] + (P.fy - target[1]) * delta[1] >= 0;
      }, { target, delta, center }, { timeout: 3500 });
    }
  } finally {
    if(projected)await mouse.up();
    else await keyboard.up(key);
  }
  await expect.poll(() => at(frame)).toEqual(target);
  await frame.waitForFunction(() => !Scene.traveling());
}

async function stage(frame, tile) {
  await frame.evaluate(tile => Scene.hop(...tile), tile);
  await frame.waitForFunction(() => !Scene.debug().map.pending);
  expect(await at(frame)).toEqual(tile);
}

test('raised roof faces share continuous creases and respect structural holes', async ({ page }) => {
  const errors = observeErrors(page), frame = await surface(page);
  const result = await frame.evaluate(() => {
    const build = (spec, piece = () => null) => {
      const plan = Buildings.compile({ id: 'roof-fixture', doors: [], ...spec });
      return { plan, ...BuildingView.create(plan, { piece }) };
    };
    const rectangle = build({ w: 10, h: 4 });
    const elbow = build({ w: 8, h: 8, shape: 'L' });
    const courtyard = build({ w: 11, h: 11, shape: 'courtyard' });
    const ctx = rectangle.roof.getContext('2d');
    const luma = (x, y) => {
      const [r, g, b] = ctx.getImageData(x * 3, Math.round(y * 3), 1, 1).data;
      return (r + 2 * g + b) / 4;
    };
    const ridge = rectangle.roofLift(80, 32);
    const longitudinal = [39, 47, 48, 49, 72, 97, 119].map(x => ({
      height: rectangle.roofLift(x, 32), ridge: luma(x, 32 - ridge),
      back: luma(x, 12), front: luma(x, 32),
    }));
    // A seven-pixel repeat crosses the sixteen-pixel floor grid out of phase.
    // The roof material keeps the same repeat through that boundary.
    const stripe = document.createElement('canvas');
    stripe.width = 21;
    stripe.height = 3;
    const paint = stripe.getContext('2d');
    paint.fillStyle = '#73382a'; paint.fillRect(0, 0, 21, 3);
    paint.fillStyle = '#d08356'; paint.fillRect(9, 0, 9, 3);
    const textured = build({ w: 10, h: 4 }, name => name === 'wr1_0' ? stripe : null);
    const texture = textured.roof.getContext('2d');
    const repeat = [45, 46, 47, 48, 49, 50, 51].map(x =>
      [x, x + 7].map(px => texture.getImageData(px * 3 + 1, 96, 1, 1).data[0]));
    const maskMismatches = [];
    for (const { plan, roof } of [rectangle, elbow, courtyard]) {
      const pixels = roof.getContext('2d').getImageData(0, 0, roof.width, roof.height).data;
      const tileSize = roof.width / plan.w;
      for (let i = 0; i < pixels.length / 4; i++) {
        const tile = Math.floor(i / roof.width / tileSize) * plan.w + Math.floor(i % roof.width / tileSize);
        if (pixels[i * 4 + 3] === plan.roof[tile] * 255) continue;
        maskMismatches.push(plan.shape);
        break;
      }
    }
    return { ridge, longitudinal, repeat, maskMismatches,
      eaves: [rectangle.roofLift(0, 32), rectangle.roofLift(80, 0), rectangle.roofLift(80, 64)],
      valley: [elbow.roofLift(64, 64), elbow.roofLift(56, 72), elbow.roofLift(48, 80)],
    };
  });
  expect(result.maskMismatches).toEqual([]);
  expect(result.eaves).toEqual([0, 0, 0]);
  expect(result.ridge).toBeGreaterThan(8);
  expect(result.ridge).toBeLessThan(20);
  expect(result.valley[0]).toBe(0);
  expect(result.valley[1]).toBeGreaterThan(2);
  expect(result.valley[2]).toBeGreaterThan(result.valley[1]);
  expect(new Set(result.repeat.map(([shade]) => shade)).size).toBeGreaterThan(1);
  for (const [first, next] of result.repeat) expect(Math.abs(first - next)).toBeLessThan(3);
  for (const face of result.longitudinal) {
    expect(face.height).toBeCloseTo(result.ridge);
    expect(face.front - face.back).toBeGreaterThan(25);
    expect(face.ridge).toBeGreaterThan(face.back);
  }
  for (const which of ['ridge', 'back', 'front']) {
    const values = result.longitudinal.map(face => face[which]);
    expect(Math.max(...values) - Math.min(...values)).toBeLessThan(3);
  }
  expect(errors).toEqual([]);
});

test('door leaves stay within their fitted thresholds through every swing frame', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await surface(page);
  const samples = await frame.evaluate(() => {
    return ['north', 'south', 'west', 'east'].map(side => {
      const frames = Array.from({ length: 9 }, (_, i) => {
        const { c, ax, ay } = BuildingView.doorLeaf(Interiors.timber[1], side, i);
        const rgba = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity, count = 0, centre = 0, brightest = 0;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
          const idx = (y * c.width + x) * 4;
          if (rgba[idx + 3] < 128) continue;
          const px = (x + .5) / 3 - ax, py = (y + .5) / 3 - ay;
          left = Math.min(left, px); right = Math.max(right, px);
          top = Math.min(top, py); bottom = Math.max(bottom, py);
          brightest = Math.max(brightest, (rgba[idx] + 2 * rgba[idx + 1] + rgba[idx + 2]) / 4);
          centre += px; count++;
        }
        return { left, right, top, bottom, count, centre: centre / count, brightest };
      });
      return { side, frames };
    });
  });
  for (const { side, frames } of samples) {
    const sideOn = side === 'west' || side === 'east';
    for (const leaf of frames) {
      expect(leaf.count).toBeGreaterThan(100);
      expect(leaf.top).toBeGreaterThanOrEqual(-33);
      expect(leaf.bottom).toBeLessThanOrEqual(sideOn ? 16 : 0);
      expect(leaf.left).toBeGreaterThanOrEqual(side === 'west' ? 0 : sideOn ? -16 : -8);
      expect(leaf.right).toBeLessThanOrEqual(side === 'east' ? 0 : sideOn ? 16 : 8);
      expect(leaf.brightest).toBeLessThan(145);
    }
    const [closed, , , , middle, , , , open] = frames;
    if (sideOn) {
      expect(closed.right - closed.left).toBeLessThan(3);
      expect(Math.abs(open.centre)).toBeGreaterThan(Math.abs(closed.centre) + 5);
      expect(open.bottom).toBeLessThan(closed.bottom - 14);
    } else {
      expect(closed.right - closed.left).toBeGreaterThan(14);
      expect(open.count).toBeLessThan(middle.count / 4);
    }
  }

  const approach = await frame.evaluate(async () => {
    await Scene.preload(8);
    const { world } = Scene.debug();
    const inn = world.blds.find(b => b.r === 8 && b.slot === 'inn' && b.modular);
    const door = inn.plan.doors.find(d => d.side === 'south');
    return Scene.safePosition([inn.x + door.outside.x - 1, inn.y + door.outside.y + 1], 8);
  });
  await stage(frame, approach);
  await frame.waitForTimeout(3400); // Capture the closed door after the arrival banner clears.
  await screenshot(page, info, 'capital-inn-raised-roof-and-door');
  expect(errors).toEqual([]);
});

test('surface roads join the mainland towns and connect each island town to its ferry piers', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await surface(page);
  const facts = await frame.evaluate(() => {
    const { world: m } = Scene.debug(), towns = Scene.towns(), legs = Scene.ferries();
    const neighbours = [[-1, 0], [0, -1], [1, 0], [0, 1]];
    const index = (x, y) => y * m.w + x;
    const passable = i => !m.solid[i] && m.t[i] !== 4;
    const townTile = r => m.cartography.named.get('town' + r).at;
    // Read live surface collision, including walls and pier stamps. Ignore moving occupants in
    // long-distance connectivity, then check that a currently empty boarding tile exists.
    const flood = ([sx, sy], allowed = passable) => {
      const seen = new Uint8Array(m.w * m.h), queue = new Int32Array(seen.length);
      const start = index(sx, sy);
      if (!allowed(start)) return seen;
      seen[start] = 1; queue[0] = start;
      for (let head = 0, tail = 1; head < tail; head++) {
        const i = queue[head], x = i % m.w, y = Math.floor(i / m.w);
        for (const [dx, dy] of neighbours) {
          const nx = x + dx, ny = y + dy, j = index(nx, ny);
          if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || seen[j] || !allowed(j)) continue;
          seen[j] = 1; queue[tail++] = j;
        }
      }
      return seen;
    };
    const mainland = flood(townTile(1)), brackwater = flood(townTile(2)), cinderwick = flood(townTile(5));
    const townGroups = [mainland, brackwater, cinderwick].map(seen =>
      towns.slice(1).map((_, i) => i + 1).filter(r => !!seen[index(...townTile(r))]));
    const onStreet = i => passable(i) && (m.townPublic[i] || [2,3,6].includes(m.t[i]));
    const mainlandRoad = flood(townTile(1), onStreet);
    const mainlandRoadTowns = townGroups[0].filter(r => mainlandRoad[index(...townTile(r))]);
    const townFronts = towns.slice(1).map((_, i) => {
      const r = i + 1;
      const road = flood(townTile(r), onStreet);
      const doors = ['bank','casino','dojo'].map(slot => {
        const b = m.blds.find(b => b.r === r && b.townLandmark === slot);
        const {outside} = b.plan.doors[0];
        const entry = [b.x + outside.x, b.y + outside.y];
        const at = index(...entry), destination = m.cartography.destinations.find(d => d.building === b);
        return {slot, public: m.townPublic[at] === r, connected: !!road[at],
          waypoint: destination?.at.join(',') === entry.join(',')};
      });
      const ferryAccess = legs.flatMap(leg => ['from', 'to'].filter(side => leg[side].r === r)
        .map(side => !!road[index(...m.cartography.named.get('ferry:' + leg.id + ':' + side).at)]));
      return {r, doors, ferryAccess};
    });
    const landings = legs.flatMap(leg => ['from', 'to'].map(side => {
      const { r, at: [x, y] } = leg[side], seen = r === 2 ? brackwater : r === 5 ? cinderwick : mainland;
      const ferryman = m.ents.some(e => e.kind === 'ferry' && e.side === side && e.route === leg.id && e.x === x && e.y === y);
      const open = neighbours.some(([dx, dy]) => {
        const i = index(x + dx, y + dy);
        return seen[i] && passable(i) && !m.occ.has(i);
      });
      return { route: leg.id, side, pier: m.t[index(x, y)] === 6, ferryman, open };
    }));
    const districts = Scene.districts().filter(d => d.r === 8).map(d => {
      const [x0, y0, x1, y1] = d.box;
      let walkable = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) walkable += mainland[index(x, y)];
      return { name: d.name, walkable };
    });
    const cove=m.camps.find(c=>c.id==='L1a')?.flagship;
    const coveCog=m.props.find(p=>p.playableDeck&&p.kind==='ship_cog');
    const coveDeck=cove&&coveCog&&{
      dry: m.campDeck.has(index(coveCog.x,coveCog.y))&&passable(index(...cove.deckCenter))&&
        cove.footprint.every(p=>m.t[index(...p)]===6),
      ocean: cove.footprint.every(p=>!Geography.land(...p)&&!Geography.inlandWater(...p)),
      gangways: cove.approaches.map(p=>!!m.cartography.navigator.route(p,cove.deckCenter,[],12000)),
    };
    const fittedCove=p=>p===coveCog&&coveDeck?.dry&&coveDeck.ocean&&
      coveDeck.gangways.length===2&&coveDeck.gangways.every(Boolean);
    const ships = m.props.filter(p => p.r === 1 && p.kind.startsWith('ship_')).map(p => ({ kind: p.kind,
      water: !!fittedCove(p)||m.t[index(p.x, p.y)] === 4 || neighbours.some(([dx, dy]) => m.t[index(p.x + dx, p.y + dy)] === 4),
      atlas: WorldArt.at[p.kind]?.f,
    }));
    const dryShips = m.props.filter(p => p.kind.startsWith('ship_')).filter(p => {
      if(p.playableDeck)return !fittedCove(p);
      if(p.r===8&&p.berth?.measured)return !p.berth.water;
      const half = WorldArt.at[p.kind].r[2] / 3 * (p.sc || 1) / 16 / 2;
      for (let x = Math.floor(p.x + .5 - half); x < Math.ceil(p.x + .5 + half); x++)
        if (m.t[index(x, p.y)] !== 4 || m.b[index(x, p.y)] !== 0) return true;
      return false;
    }).map(p => ({ kind: p.kind, r: p.r, x: p.x, y: p.y }));
    const services = m.ents.filter(e => e.r === 8 && e.kind === 'specialist');
    const flagship = m.props.find(p => p.r === 1 && p.kind === 'ship_three');
    const shipTile = flagship && neighbours.map(([dx, dy]) => [flagship.x + dx, flagship.y + dy])
      .find(([x, y]) => m.t[index(x, y)] === 6 && mainland[index(x, y)] && !m.occ.has(index(x, y)));
    const reachFor = r => r === 2 ? brackwater : r === 5 ? cinderwick : mainland;
    const serviceEntries = [];
    for (let r = 1; r <= 8; r++) for (const slot of ['tavern', 'shop', 'bank']) {
      const b = m.blds.find(b => b.r === r && b.slot === slot && b.modular && b.enter);
      const open = !!b?.plan.doors.some(d => [d.outside, d, d.inside].every(p => {
        const i = index(b.x + p.x, b.y + p.y);
        return reachFor(r)[i] && passable(i);
      }));
      serviceEntries.push({ r, slot, open });
    }
    const dungeonEntries = m.ents.filter(e => e.kind === 'stairs').map(e => {
      const adjacent = neighbours.map(([dx, dy]) => index(e.x + dx, e.y + dy));
      const path=e.entrance?.path||[], street=path.at(-1);
      const connected=path.every((at,k)=>passable(index(...at))&&reachFor(e.r)[index(...at)]&&
        (!k||m.cartography.navigator.route(path[k-1],at,[],6)?.distance===1));
      return { r: e.r, open: adjacent.some(i => reachFor(e.r)[i] && passable(i) && !m.occ.has(i)),
        clearRoads: connected&&!!street&&Boolean(onStreet(index(...street))),
      };
    });
    const examiners = m.ents.filter(e => e.kind === 'boss').length;
    const boards = m.ents.filter(e => e.kind === 'pilgrimageBoard' && e.pilgrimageMode === 'official').map(e => ({
      r: e.r, clear: [[0,0],...neighbours].every(([dx,dy]) => {
        const x=e.x+dx, y=e.y+dy, i=index(x,y);
        return passable(i) && !m.blds.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
      }),
    }));
    const fish = m.ents.find(e => e.kind === 'fish' && e.fid === 'f1-pier');
    const bank=fish?.castAt&&index(...fish.castAt);
    const guidedFishing=bank!==undefined&&mainland[bank]&&passable(bank)&&m.t[bank]===6&&!m.occ.has(bank)&&
      BoatRoutes.shoreCastClear(m,...fish.castAt,fish.x,fish.y);
    const [cx0, cy0, cx1, cy1] = Geography.city(8);
    const capitalFleet=m.props.filter(p=>p.aldermootVessel).map(p=>({name:p.name,water:p.berth.water}));
    return { townGroups, mainlandRoadTowns, townFronts, landings, districts, ships, dryShips, coveDeck, capitalFleet, serviceEntries, dungeonEntries,
      examiners, boards, guidedFishing,
      capital: m.blds.filter(b => b.x >= cx0 && b.y >= cy0 && b.x + b.w - 1 <= cx1 && b.y + b.h - 1 <= cy1).length,
      specialists: services.map(e => ({ name: e.name,
        reachable: neighbours.some(([dx, dy]) => mainland[index(e.x + dx, e.y + dy)] && !m.occ.has(index(e.x + dx, e.y + dy))),
      })), marigold: m.ents.some(e => e.kind === 'landmark' && e.name === 'The Marigold'),
      shipTile,
    };
  });
  expect(facts.townGroups).toEqual([[1, 3, 4, 6, 7, 8], [2], [5]]);
  expect(facts.mainlandRoadTowns).toEqual([1, 3, 4, 6, 7, 8]);
  for (const {r, doors, ferryAccess} of facts.townFronts) {
    for (const door of doors) expect(door, r + ' ' + door.slot).toMatchObject({public:true,connected:true,waypoint:true});
    expect(ferryAccess.every(Boolean), 'Continuous pier approach in region ' + r).toBe(true);
  }
  expect(facts.landings).toHaveLength(8);
  for (const port of facts.landings) {
    expect(port, `${port.route} · ${port.side}`).toMatchObject({ pier: true, ferryman: true, open: true });
  }
  for (const service of facts.serviceEntries) expect(service.open, `${service.r} · ${service.slot}`).toBe(true);
  expect(facts.dungeonEntries.map(entry => entry.r)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  for (const entry of facts.dungeonEntries) expect(entry, `Dungeon ${entry.r}`).toMatchObject({ open: true, clearRoads: true });
  expect(facts.examiners).toBe(0);
  expect(facts.boards).toEqual(Array.from({length:8}, (_,i)=>({r:i+1,clear:true})));
  expect(facts.guidedFishing).toBe(true);
  expect(facts.capital).toBeGreaterThanOrEqual(60);
  expect(facts.capital).toBeLessThanOrEqual(80);
  expect(facts.districts.map(d => d.name)).toEqual(expect.arrayContaining([
    'Council Terrace', 'Temple & Gardens', 'Grand Market', 'Merchants’ Quarter', 'Aldermoot Harbour', 'Residential Wards',
  ]));
  expect(facts.districts).toHaveLength(6);
  for (const district of facts.districts) expect(district.walkable, district.name).toBeGreaterThan(50);
  expect(new Set(facts.specialists.map(e => e.name)).size).toBe(12);
  for (const specialist of facts.specialists) expect(specialist.reachable, specialist.name).toBe(true);
  expect(facts.ships.map(p => p.kind)).toEqual(expect.arrayContaining(['ship_three', 'ship_cog', 'ship_ferry']));
  expect(facts.marigold).toBe(true);
  expect(facts.coveDeck).toEqual({dry:true,ocean:true,gangways:[true,true]});
  expect(facts.dryShips).toEqual([]);
  expect(facts.capitalFleet).toHaveLength(9);
  expect(facts.capitalFleet.filter(vessel=>!vessel.water)).toEqual([]);
  for (const ship of facts.ships) expect(ship, ship.kind).toMatchObject({ atlas: 'world/ships.webp', water: true });
  expect(facts.shipTile).toBeTruthy();
  await stage(frame, facts.shipTile);
  await frame.waitForTimeout(650); // Let the scene fade finish before capturing the harbour.
  await screenshot(page, info, 'tallyport-working-harbour');
  expect(errors).toEqual([]);
});

test('building canvases stay within 32 MiB after visiting every modular building', async ({ page }) => {
  test.setTimeout(120000);
  const errors = observeErrors(page), frame = await surface(page);
  const facts = await frame.evaluate(async () => {
    await Promise.all(Array.from({ length: 8 }, (_, i) => Scene.preload(i + 1)));
    Scene.pause();
    const { world, draw, buildingCache, measuredBuildingCache, regionalBuildingCache } = Scene.debug();
    const buildings = world.blds.filter(b => b.modular).sort((a, b) => (b.r === 8) - (a.r === 8) || a.r - b.r || a.y - b.y || a.x - b.x);
    let peakBytes = 0, measuredPeakBytes = 0, regionalPeakBytes=0, regionalSurfacePeak=0;
    const missingRegionalRoofs=[];
    const measuredExteriors = [], measuredRooms = [], blockedApertures = [];
    let apertures = 0;
    const sample = document.createElement('canvas');sample.width = sample.height = 32;
    const probe = sample.getContext('2d', {willReadFrequently:true});
    const missing = [];
    for (const b of buildings) {
      const d = b.plan.doors[0], outside = d ? [b.x + d.outside.x, b.y + d.outside.y] : [b.x + (b.w >> 1), b.y + b.h];
      Scene.hop(...Scene.safePosition(outside, b.r));
      draw();
      if (b.measured) {
        const entry = measuredBuildingCache().shells.find(s => s.id === b.measured.id),shell=entry?.canvas;
        if (shell) {
          probe.clearRect(0,0,32,32);probe.drawImage(shell,0,0,32,32);
          const pixels=probe.getImageData(0,0,32,32).data,colors=new Set();
          for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>200)colors.add((pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]);
          if(colors.size>24)measuredExteriors.push(b.measured.id);
          for(const [i,door] of entry.previews.entries()){
            const [a,b,c,d]=door.polygon;
            const shellPixels=shell.getContext('2d'),roomPixels=door.canvas.getContext('2d');
            const scale=shell.width/entry.w;
            apertures++;
            for(const u of [.20,.50,.80])for(const v of [.25,.50,.75]){
              const x=(a[0]+(b[0]-a[0])*u)*(1-v)+(d[0]+(c[0]-d[0])*u)*v;
              const y=(a[1]+(b[1]-a[1])*u)*(1-v)+(d[1]+(c[1]-d[1])*u)*v;
              if(shellPixels.getImageData(x*scale,y*scale,1,1).data[3]!==0||
                roomPixels.getImageData((x-door.x)*scale,(y-door.y)*scale,1,1).data[3]<240)
                blockedApertures.push([entry.id,i,u,v]);
            }
          }
        }
        Scene.hop(b.x+d.inside.x,b.y+d.inside.y);
        draw();
        const interior=measuredBuildingCache().lastInterior;
        if(interior?.id===b.measured.id && interior.level==='Ground' && interior.floorPainted &&
           interior.partitions===b.measuredWalls.length && interior.fittings===b.measuredLevel.fit.length)
          measuredRooms.push(interior.id);
      } else if (!b.home?.blueprint) {
        const roof=regionalBuildingCache().roofs.get(b)?.image;
        if(!roof?.width)missingRegionalRoofs.push(b.plan.id);
        // Bespoke façades render independently. Visit the cutaway to allocate
        // the interior canvases and exercise their real cache lifecycle.
        if(d){
          Scene.hop(b.x + d.inside.x, b.y + d.inside.y);
          draw();
        }
      }
      // Regional fittings render directly from their measured records. Check
      // the floor actually used by the diagonal renderer, not the legacy view.
      if(!b.measured&&!b.home?.blueprint&&d&&b.inside&&!regionalBuildingCache().floor(b)?.width)missing.push(b.plan.id);
      regionalPeakBytes=Math.max(regionalPeakBytes,regionalBuildingCache().bytes);
      regionalSurfacePeak=Math.max(regionalSurfacePeak,regionalBuildingCache().surfaces);
      measuredPeakBytes = Math.max(measuredPeakBytes, measuredBuildingCache().bytes);
      peakBytes = Math.max(peakBytes, buildingCache().bytes);
    }
    const canvases = new Set();
    let retained = 0;
    const owners=new Set([...world.blds,...Array.from(world.venues.values(),v=>v.room?.blds||[]).flat()]);
    for (const b of owners) if (b.view) {
      retained++;
      for (const c of [b.view.floor, b.view.roof, ...b.view.walls.map(w => w.image),
        ...(b.view.upperWalls||[]).map(w=>w.image), ...b.view.furniture.map(f => f.image)]) canvases.add(c);
    }
    const observedBytes = Array.from(canvases, c => c.width * c.height * 4).reduce((total, bytes) => total + bytes, 0);
    const measured=measuredBuildingCache(), measuredCanvases=new Set(measured.surfaces);
    return { peakBytes, missing, regionalPeakBytes, regionalSurfacePeak, missingRegionalRoofs, visited: buildings.length, retained, retainedVisited:buildings.filter(b=>b.view).length,
      measuredPeakBytes,measuredExteriors,measuredRooms,apertures,blockedApertures,measuredIds:buildings.filter(b=>b.measured).map(b=>b.measured.id),
      measured:{bytes:measured.bytes,opacityBytes:measured.opacityBytes,canvases:measured.canvases,budgetBytes:measured.budgetBytes,hits:measured.hits,builds:measured.builds},
      measuredBytes:[...measuredCanvases].reduce((total,c)=>total+c.width*c.height*4,0),measuredCount:measuredCanvases.size,
      cache: buildingCache(), observedBytes, canvasCount: canvases.size };
  });
  expect(facts.visited).toBeGreaterThan(130);
  expect(facts.missing).toEqual([]);
  expect(facts.missingRegionalRoofs).toEqual([]);
  expect(facts.regionalPeakBytes).toBeGreaterThan(0);
  expect(facts.regionalPeakBytes).toBeLessThanOrEqual(16*1024*1024);
  expect(facts.regionalSurfacePeak).toBeGreaterThan(0);
  expect(facts.regionalSurfacePeak).toBeLessThanOrEqual(8*1024*1024);
  expect(facts.cache.budgetBytes).toBe(32 * 1024 * 1024);
  expect(facts.peakBytes).toBeLessThanOrEqual(facts.cache.budgetBytes);
  expect(facts.cache).toMatchObject({ bytes: facts.observedBytes, views: facts.retained, canvases: facts.canvasCount });
  expect(facts.measuredIds).toHaveLength(18);
  expect(facts.measuredExteriors).toEqual(facts.measuredIds);
  expect(facts.measuredRooms).toEqual(facts.measuredIds);
  expect(facts.apertures).toBe(26);
  expect(facts.blockedApertures).toEqual([]);
  expect(facts.measured.budgetBytes).toBe(32 * 1024 * 1024);
  expect(facts.measuredPeakBytes).toBeGreaterThan(0);
  expect(facts.measuredPeakBytes).toBeLessThanOrEqual(facts.measured.budgetBytes);
  expect(facts.measured).toMatchObject({bytes:facts.measuredBytes+facts.measured.opacityBytes,canvases:facts.measuredCount});
  expect(facts.measured.hits).toBeGreaterThan(0);
  expect(facts.measured.builds).toBeGreaterThan(0);
  expect(facts.retainedVisited).toBeLessThan(facts.visited);
  expect(errors).toEqual([]);
});

test('world buildings · Tallyport timber faces leave walkable ground pixels clear',async({page},info)=>{
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  for(const magnified of [false,true]){
    const result=await frame.evaluate(async magnified=>{
      const canvas=document.querySelector('#stage canvas.game'),ctx=canvas.getContext('2d');
      const atZoom=Scene.debug().zoom;
      if(magnified){
        const rect=canvas.getBoundingClientRect();
        canvas.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY:-150,
          clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2}));
      }
      const pierPoint=(name,dx,dy)=>{
        const [,x,y]=TallyportPlan.roads.find(road=>road[0]===name);
        return [x+dx,y+dy];
      };
      const locations=[
        {at:pierPoint('North pier',55,-1)},
        {at:pierPoint('Middle pier',56,-1)},
        {at:pierPoint('North pier',27,1),junction:true},
        {at:pierPoint('Ferry pier',54,0)},
      ];
      const counts=[];
      for(const {at,junction} of magnified?locations.slice(2):locations){
        Scene.hop(...at);
        while(!Scene.debug().viewSettled)await new Promise(requestAnimationFrame);
        const {world,P,draw}=Scene.debug();
        const now=performance.now();
        const ran=Math.random,clock=performance.now,drawImage=ctx.drawImage;
        const ground=[],water=[];
        const joins=[];
        try{
          if(junction){
            // Add exact walkable tops around re-entrant corners on the rendered grid.
            // The south face meets timber; the east face meets a dry shore crossing.
            for(const [dx,dy,tile,surface,deck] of [[0,2,6,2,1],[2,2,6,2,1],[2,3,6,2,1],[3,3,2,0,0]]){
              const i=(at[1]+dy)*world.w+at[0]+dx;
              joins.push([i,world.t[i],world.surface[i],world.townPublic[i],world.solid[i]]);
              world.t[i]=tile;world.surface[i]=surface;world.townPublic[i]=deck;world.solid[i]=0;
            }
          }
          Math.random=()=>.5;performance.now=()=>now;
          // Drawing itself consumes hit flashes even while the scene clock is fixed.
          const flashes=[P,...world.ents].filter(actor=>actor.flash>0).map(actor=>[actor,actor.flash]);
          const drawStill=()=>{
            try{draw();}
            finally{for(const [actor,flash] of flashes)actor.flash=flash;}
          };
          const pixels=()=>ctx.getImageData(0,0,canvas.width,canvas.height).data;
          const delta=(before,after,i)=>Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2]);
          const sampleOrigin=()=>[canvas.width,canvas.height,Scene.debug().zoom,...Scene.projectGround(...at)].join(',');
          let origin,probes,previous,before;
          // A settled camera and unchanged terrain cache do not rule out a transient effect.
          // Establish the baseline from two untouched frames with identical sampled pixels.
          for(let pass=0;pass<=70;pass++){
            const cached=new Map(world.chunks);
            drawStill();
            if(cached.size!==world.chunks.size||[...cached].some(([key,chunk])=>world.chunks.get(key)!==chunk)){
              previous=null;
              continue;
            }
            const projected=sampleOrigin();
            if(projected!==origin){
              origin=projected;
              previous=null;
              ground.length=water.length=0;
              const ratio=canvas.width/canvas.getBoundingClientRect().width;
              for(let y=at[1]-4;y<=at[1]+5;y++)for(let x=at[0]-4;x<=at[0]+5;x++){
                const samples=world.t[y*world.w+x]===4?water:ground;
                for(const u of [.18,.32,.50,.68,.82])for(const v of [.18,.32,.50,.68,.82]){
                  const [px,py]=Scene.projectGround(x+u,y+v).map(n=>Math.floor(n*ratio));
                  if(px>=0&&py>=0&&px<canvas.width&&py<canvas.height)samples.push((py*canvas.width+px)*4);
                }
              }
              probes=[...ground,...water];
            }
            const painted=pixels();
            if(previous&&probes.every(i=>delta(previous,painted,i)===0)){
              before=painted;
              break;
            }
            previous=painted;
          }
          if(!before)throw Error('Untouched paint did not settle at '+at+' zoom '+Scene.debug().zoom);
          const checkUntouched=phase=>{
            drawStill();
            const untouched=pixels();
            if(sampleOrigin()!==origin||probes.some(i=>delta(before,untouched,i)!==0))
              throw Error('Untouched paint changed '+phase+' at '+at+' zoom '+Scene.debug().zoom);
          };
          checkUntouched('before suppressing either face');
          // Keep the same transformed image calls in both frames. Removing a draw
          // entirely can change how WebKit samples a later, unrelated sprite.
          const clearTimber=document.createElement('canvas');
          clearTimber.width=WorldArt.at.pier_edge.r[2];
          clearTimber.height=WorldArt.at.pier_edge.r[3];
          clearTimber.getContext('2d').clearRect(0,0,clearTimber.width,clearTimber.height);
          for(const side of ['east','south']){
            let skipped=0;
            ctx.drawImage=function(img,...args){
              if(img.width===WorldArt.at.pier_edge.r[2]&&img.height===WorldArt.at.pier_edge.r[3]&&
                args.length===8&&args[4]===0&&args[5]===0&&args[6]===1&&args[7]===1&&
                (this.getTransform().b<0?'east':'south')===side){skipped++;return drawImage.call(this,clearTimber,...args);}
              return drawImage.call(this,img,...args);
            };
            drawStill();
            const after=pixels();
            ctx.drawImage=drawImage;
            checkUntouched('after suppressing the '+side+' face');
            const changed=i=>delta(before,after,i)>24;
            counts.push({at,junction,side,checked:ground.length,skipped,overlaps:ground.filter(changed).length,water:water.filter(changed).length});
          }
        }finally{
          Math.random=ran;performance.now=clock;ctx.drawImage=drawImage;
          for(const [i,tile,surface,deck,solid] of joins){world.t[i]=tile;world.surface[i]=surface;world.townPublic[i]=deck;world.solid[i]=solid;}
        }
      }
      return {counts,atZoom,zoom:Scene.debug().zoom};
    },magnified);
    if(magnified)expect(result.zoom).toBeGreaterThan(result.atZoom);
    for(const row of result.counts){
      expect(row.checked,`Ground probes at ${row.at}`).toBeGreaterThan(100);
      expect(row.overlaps,`${row.side} face at ${row.at}, zoom ${result.zoom}`).toBe(0);
    }
    for(const side of ['east','south']){
      const crossing=result.counts.find(row=>row.junction&&row.side===side);
      expect(crossing.skipped,`Drawn ${side} faces at the re-entrant join`).toBeGreaterThan(0);
      expect(crossing.water,`Visible ${side} fascia over water at the re-entrant join`).toBeGreaterThan(0);
    }
    await screenshot(page,info,magnified?'tallyport-quay-junction-zoomed':'tallyport-quay-junction');
  }
});

async function frontDoor(frame, r, name) {
  return frame.evaluate(({ r, name }) => {
    const { world: m } = Scene.debug();
    const candidates = [];
    for (const b of m.blds.filter(b => b.r === r && b.name === name && b.modular && b.enter)) {
      const point = ({ x, y }) => [b.x + x, b.y + y];
      const free = ([x, y]) => {
        const i = y * m.w + x;
        return m.seen[i] && !m.solid[i] && !m.occ.has(i) && m.t[i] !== 4;
      };
      for (const d of b.plan.doors.filter(d => d.side === 'south')) {
        const door = point(d), inside = point(d.inside), outside = point(d.outside);
        const jambs = [-1, 1].map(dx => ({ edge: point({ x: d.x + dx, y: d.y }),
          approach: point({ x: d.outside.x + dx, y: d.outside.y }),
        }));
        const neighbour = jambs.find(({ edge: [x, y], approach }) => free(approach) &&
          (m.solid[y*m.w+x] || (b.measured && !LandmarkFootprints.footClear(b.foundation,
            approach[0]-b.x,approach[1]-b.y,x-b.x,y-b.y,Movement.radius,false))));
        if (neighbour && [door, inside, outside].every(free)) {
          return { id: b.plan.id, door, inside, outside, neighbour, facing: [d.facing.x, d.facing.y] };
        }
        candidates.push([door, inside, outside, ...jambs.flatMap(j => [j.edge, j.approach])].map(([x, y]) => {
          const i = y * m.w + x;
          return { x, y, seen: m.seen[i], terrain: m.t[i], solid: m.solid[i], occupant: m.occ.get(i)?.name };
        }));
      }
    }
    throw new Error(`No reachable front entrance to ${name} in region ${r}: ${JSON.stringify(candidates)}`);
  }, { r, name });
}

async function holdProjectedMovement(frame, delta, {target, check}) {
  const [sx, sy] = await frame.evaluate(([x, y]) => Scene.projectHeading(x, y), delta);
  const box = await frame.locator('.movement-joystick').boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const mouse = frame.page().mouse;
  await mouse.move(x, y);
  await mouse.down();
  try {
    await mouse.move(x + sx * box.width * .30, y + sy * box.width * .30);
    await frame.waitForFunction(check, target, { timeout: 6000 });
    return await frame.evaluate(() => [Scene.debug().P.fx, Scene.debug().P.fy]);
  } finally {
    await mouse.up();
  }
}

test('Tallyport harbor cargo blocks the player and leaves room to walk around', async ({ page }, info) => {
  test.setTimeout(120000);
  const frame = await surface(page);
  const survey = await frame.evaluate(() => {
    const { world } = Scene.debug();
    const cargo = ['dock_2', 'dock_3'].map(kind => {
      const { x, y } = world.props.find(p => p.kind === kind && p.r === 1);
      return { kind, obstacle: [x, y], approach: [x, y + 1] };
    });
    return { cargo, lookout: world.spots.tower };
  });

  for (const { kind, obstacle, approach } of survey.cargo) {
    await stage(frame, approach);
    const feet = await holdProjectedMovement(frame, [0, -1], {
      target: approach[1],
      check: y => Scene.debug().P.fy < y - .06 && !Scene.traveling(),
    });
    expect(feet[1], kind).toBeGreaterThan(obstacle[1] + .06);
    await screenshot(page, info, kind + '-cargo-contact');

    // The round foot can nest between the two front barrels. A straight
    // east step from that contact clips the right barrel on some frames.
    // Walk back to the approach before turning, without moving the player by script.
    if(kind==='dock_3'){
      await drivePath(frame,[approach],false);
      await frame.waitForFunction(()=>!Scene.traveling()&&!Scene.debug().P.manual);
      const released=await frame.evaluate(()=>[Scene.debug().P.fx,Scene.debug().P.fy]);
      expect(Math.hypot(released[0]-approach[0],released[1]-approach[1]),
        'dock_3 joystick retreat returns to approach').toBeLessThanOrEqual(.12);
      expect(released[1]).toBeGreaterThan(feet[1]);
    }
    await holdProjectedMovement(frame, [1, 0], { target: obstacle[0] + 1.35, check: x => Scene.debug().P.fx > x });
    await frame.waitForFunction(()=>!Scene.traveling()&&!Scene.debug().P.manual);
    const bypass=await frame.evaluate(y=>{
      const {P,world,movementTile,movementClear}=Scene.debug();
      const from=[P.fx,P.fy], goal=[from[0],y-.45];
      const blocked=(x,y)=>movementTile(x,y)||world.t[y*world.w+x]===4;
      const steps=Math.ceil((from[1]-goal[1])/.06);
      let prior=from;
      for(let i=1;i<=steps;i++){
        const at=[from[0],from[1]+(goal[1]-from[1])*i/steps];
        if(!Movement.clear(...at,blocked,...prior)||!movementClear(...prior,...at))return {goal,clear:false,from};
        prior=at;
      }
      return {goal,clear:true,from};
    },obstacle[1]);
    expect(bypass.clear,kind+' has dry north clearance from the released feet').toBe(true);
    await drivePath(frame,[bypass.goal],false);
    expect(await frame.evaluate(()=>Scene.debug().P.fy),kind+' clears the cargo by native movement').toBeLessThan(obstacle[1]-.25);

    const recovered = await frame.evaluate(at => {
      const landing = Scene.safePosition(at, 1);
      Scene.load(at, 1);
      return { landing, loaded: Scene.pos() };
    }, obstacle);
    expect(recovered.landing, kind).not.toEqual(obstacle);
    expect(recovered.loaded, kind).toEqual(recovered.landing);
  }

  await stage(frame, [survey.lookout[0], survey.lookout[1] + 1]);
  // A passing fisher can project onto the Harbor tower's label from behind it.
  await frame.evaluate(([x,y])=>{
    const fisher=Scene.ents().find(e=>e.fieldId==='wanderer:1:fishing');
    Object.assign(fisher,{x:x-1,y:y-1,fx:x-1,fy:y-1,tx:x-1,ty:y-1,wander:0,t:60});
  },survey.lookout);
  // The label draws during arrival fade, before the world accepts interactions.
  await frame.waitForFunction(() => {
    const scene = Scene.debug();
    const lookout = scene.labels.find(({e}) => e.kind === 'lookout');
    return scene.viewSettled && lookout && Number.isFinite(scene.interactionDistance(lookout.e));
  });
  const label = await frame.evaluate(() => {
    const {x, y} = Scene.debug().labels.find(({e}) => e.kind==='lookout');
    return {x, y:y-4};
  });
  const fisher=frame.locator('.npc-nameplate[aria-label="Ada Vale"]');
  await expect(fisher).toBeVisible();
  // Hold the half-step that previously put her live talk button over the
  // tower. Let the renderer place both targets before trying the tap.
  await frame.evaluate(async()=>{
    const fisher=Scene.ents().find(e=>e.fieldId==='wanderer:1:fishing');
    fisher.fx-=.5;
    fisher.fy-=.5;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  });
  const tower=await frame.locator('#stage').boundingBox();
  const plate=await fisher.boundingBox();
  const x=tower.x+label.x, y=tower.y+label.y;
  await screenshot(page,info,'harbor-fisher-and-tower');
  expect(x<plate.x||x>plate.x+plate.width||y<plate.y||y>plate.y+plate.height).toBe(true);
  await frame.locator('#stage').click({position:label});
  await expect(frame.getByRole('button', { name: 'Open the Map' })).toBeVisible();
});

test('front entrances through waterfront and courtyard buildings have solid jambs and walk-in cutaways', async ({ page }, info) => {
  test.setTimeout(120000);
  const errors = observeErrors(page), frame = await surface(page);
  const invalid = await frame.evaluate(() => {
    const { world } = Scene.debug(), violations = [];
    for (const b of world.blds) {
      if (b.plan?.doors.some(d => d.side !== 'south' && !(d.side==='east' && (b.measured||b.slot==='architect'))) || b.enter && !b.plan?.doors.length)
        violations.push([b.name, b.x, b.y, 'entrance']);
      for (let y = b.y - 1; y <= b.y + b.h; y++) for (let x = b.x - 1; x <= b.x + b.w; x++){
        if (world.t[y * world.w + x] !== 4) continue;
        const onFoundation=b.plan&&Buildings.contains(b.plan,x-b.x,y-b.y);
        const onApproach=b.plan?.doors.some(d=>b.x+d.outside.x===x&&b.y+d.outside.y===y);
        const cell=y*world.w+x;
        const designedWetEdge=b.r===2&&world.regionalWet?.has(cell)||b.r===1&&world.freshwater?.has(cell);
        if(!designedWetEdge||onFoundation||onApproach)violations.push([b.name,x,y,'shoreline']);
      }
    }
    for (const i of world.doorApproaches) {
      const occupant = world.occ.get(i);
      if (occupant?.kind === 'node' || occupant?.kind === 'mon')
        violations.push([occupant.name, i % world.w, Math.floor(i / world.w), 'wild spawn on entrance']);
    }
    for(const id of ['service:1:shop:277:988','service:2:civic:717:1029','service:3:civic:563:742','service:4:civic:345:659','service:5:civic:59:508','service:7:civic:628:166']){
      if(world.cartography.named.get(id)?.door.side!=='south')violations.push([id,'saved destination']);
    }
    return violations;
  });
  expect(invalid).toEqual([]);
  // A walking stick throw stays below the running threshold and gives the
  // native release time to land inside each single-tile doorway assertion.
  const walk = (delta,target) => press(frame,delta,target,{walk:true});
  const office = await frontDoor(frame, 1, 'Harbour Office');
  const inn = await frontDoor(frame, 8, 'The Capital Inn');
  for (const { id, door, inside, outside, facing, neighbour } of [office, inn]) {
    const entering = facing.map(n => -n);
    await stage(frame, neighbour.approach);
    await walk(entering, neighbour.approach);
    await stage(frame, outside);
    await walk(entering, door);
    await walk(entering, inside);
    await frame.waitForFunction(id => Scene.debug().map.blds.some(b => b.plan?.id === id && b.inside && b.fa === 0), id);
    await screenshot(page, info, id === office.id ? 'harbour-office-front-cutaway' : 'capital-inn-front-cutaway');
    await walk(facing, door);
    await walk(facing, outside);
    await frame.waitForFunction(id => Scene.debug().map.blds.some(b => b.plan?.id === id && !b.inside && b.fa === 1), id);
  }

  for(const name of ['The Brass Anchor','Harbour Workshop']){
    const doors = await frame.evaluate(name => {
      const b=Scene.debug().world.blds.find(b=>b.name===name);
      const surface=({x,y},k,d)=>[b.x+x+d.facing.y*k,b.y+y+d.facing.x*k];
      return b.plan.doors.flatMap(d=>Array.from({length:d.span},(_,k)=>({
        outside:surface(d.outside,k,d),threshold:surface(d,k,d),inside:surface(d.inside,k,d),
        outward:[d.facing.x,d.facing.y]
      })));
    }, name);
    for(const {outside,threshold,inside,outward} of doors){
      const inward=outward.map(n=>-n);
      const beyondDoor=({threshold:[x,y],direction:[dx,dy]})=>{
        const player=Scene.debug().P;
        return (player.fx-x)*dx+(player.fy-y)*dy>.50;
      };
      await stage(frame,outside);
      await holdProjectedMovement(frame,inward,{target:{threshold,direction:inward},check:beyondDoor});
      await frame.waitForFunction(name=>Scene.debug().world.blds.find(b=>b.name===name).inside,name);
      await stage(frame,inside);
      await holdProjectedMovement(frame,outward,{target:{threshold,direction:outward},check:beyondDoor});
      await frame.waitForFunction(name=>!Scene.debug().world.blds.find(b=>b.name===name).inside,name);
    }
  }

  const court = await frame.evaluate(id => {
    const { world: m, TS, buildingView, movementClear } = Scene.debug(), b = m.blds.find(b => b.plan?.id === id);
    const view=buildingView(b),p = b.plan, pixel = (canvas, x, y) => canvas.getContext('2d').getImageData(
      x * TS + TS / 2, y * TS + TS / 2, 1, 1).data[3];
    const free = ([x,y]) => !m.solid[y*m.w+x] && !m.occ.has(y*m.w+x) && m.t[y*m.w+x]!==4;
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w - 1; x++) {
      if (p.tiles[y * p.w + x] !== Buildings.FLOOR || p.tiles[y * p.w + x + 1] !== Buildings.COURT) continue;
      const covered=[b.x+x,b.y+y],yard=[b.x+x+1,b.y+y];
      if(!free(covered)||!free(yard))continue;
      const yardDelta=[[1,0],[0,1],[0,-1]].find(([dx,dy])=>{
        const xx=x+1+dx,yy=y+dy,to=[yard[0]+dx,yard[1]+dy];
        return xx>=0&&xx<p.w&&yy>=0&&yy<p.h&&p.tiles[yy*p.w+xx]===Buildings.COURT&&
          free(to)&&movementClear(...yard,...to);
      });
      if(!yardDelta)continue;
      return {covered,yard,yardDelta,yardStep:yard.map((n,i)=>n+yardDelta[i]),
        opacity:[pixel(view.roof,x,y),pixel(view.roof,x+1,y),pixel(view.floor,x+1,y)],
        crossing:[movementClear(...covered,...yard),movementClear(...yard,...covered)]};
    }
    throw new Error('Capital inn has no clear footing beside its courtyard wall');
  }, inn.id);
  expect(court.opacity).toEqual([255, 0, 255]);
  expect(court.crossing).toEqual([false,false]);
  await stage(frame, court.covered);
  await frame.waitForFunction(id => Scene.debug().map.blds.some(b => b.plan?.id === id && b.inside && b.fa === 0), inn.id);
  await walk([1, 0], court.covered);
  await stage(frame, court.yard);
  await frame.waitForFunction(id => Scene.debug().map.blds.some(b => b.plan?.id === id && !b.inside && b.fa === 1), inn.id);
  await walk(court.yardDelta, court.yardStep);
  await walk(court.yardDelta.map(n=>-n), court.yard);
  const depth = await withObstructionSlider(frame, (opacity,id) => {
    Scene.pause();
    const d = Scene.debug(), b = d.map.blds.find(b => b.plan?.id === id), order = [];
    // Inspect the opaque pass. With the reveal active, foreground slices
    // are sourced from the feathered copy of this same roof.
    const saved=opacity.value;
    const set=value=>{opacity.value=value;opacity.dispatchEvent(new Event('input',{bubbles:true}));};
    set('0');
    const roof=d.regionalBuildingCache().roofs.get(b)?.image;
    const hero = new Set(Object.values(d.P.spr).flat(Infinity));
    const context = document.querySelector('#stage canvas.game').getContext('2d'), original = context.drawImage;
    context.drawImage = function(image, ...args) {
      if (image===roof||image===d.regionalBuildingCache().roofs.get(b)?.image) order.push('roof');
      if (hero.has(image)) order.push('hero');
      return original.call(this, image, ...args);
    };
    try { d.draw(); } finally {
      context.drawImage=original;set(saved);
    }
    return order;
  }, inn.id);
  expect(depth).toContain('roof');
  expect(depth.indexOf('hero')).toBeLessThan(depth.lastIndexOf('roof'));
  await screenshot(page, info, 'capital-open-courtyard');
  expect(errors).toEqual([]);
});

test('Bookbinder roof feathers over the player and tree without fading the rest of the roof', async ({page},info)=>{
  const errors=observeErrors(page),frame=await surface(page);
  await frame.evaluate(()=>Scene.hop(...Geography.fromTownSurvey(8,369,166)));
  await frame.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:45000});
  const compare=()=>withObstructionSlider(frame,opacity=>{
    Scene.pause();
    const {P,world,draw,TS,zoom,regionalBuildingCache,heroPaintImage}=Scene.debug();
    const [px,py]=Geography.fromTownSurvey(8,369,167);
    const parcel=world.blds.find(b=>b.x===px&&b.y===py);
    const tree=world.props.find(p=>p.kind==='tree0'&&p.x===px&&p.y===py-2);
    if(!parcel||!tree)throw Error('Bookbinder roof and the authored lane tree are required');
    const canvas=document.querySelector('#stage canvas.game'),g=canvas.getContext('2d');
    const now=performance.now,at=now.call(performance);
    const pixel=TS/16,pixels=coords=>coords.map(n=>n*pixel/zoom);
    const [x,feet]=pixels(Scene.projectGround(P.fx+.5,P.fy+.5));
    const [tx,ty]=pixels(Scene.projectGround(tree.x+.5,tree.y+.5));
    const y=feet-.9*Math.sqrt(1.5)*16/1.5*pixel;
    const copy=()=>g.getImageData(0,0,canvas.width,canvas.height).data;
    const order=[],original=g.drawImage;
    const saved=opacity.value;
    const set=value=>{opacity.value=value;opacity.dispatchEvent(new Event('input',{bubbles:true}));};
    try{
      performance.now=()=>at;set(0);
      draw();
      const builds=regionalBuildingCache().builds;
      draw();draw();
      const rebuilds=regionalBuildingCache().builds-builds;
      g.drawImage=function(image,...args){
        if(image===heroPaintImage())order.push('player');
        if(image===regionalBuildingCache().roofs.get(parcel)?.image)order.push('roof');
        return original.call(this,image,...args);
      };
      draw();g.drawImage=original;
      const solid=copy();
      set(80);draw();
      const fade=copy(),roof=regionalBuildingCache().roofs.get(parcel);
      let playerPixels=0,rootPixels=0,edgePixels=0,outside=0;
      for(let row=0;row<canvas.height;row++)for(let col=0;col<canvas.width;col++){
        const i=(row*canvas.width+col)*4;
        const change=Math.abs(solid[i]-fade[i])+Math.abs(solid[i+1]-fade[i+1])+Math.abs(solid[i+2]-fade[i+2]);
        if(change<8)continue;
        const dx=(col-x)/pixel,dy=(row-y)/pixel,d=Math.hypot(dx,dy);
        if(Math.abs(dx)<4&&Math.abs(row-feet)<5*pixel)playerPixels++;
        if(Math.abs(col-tx)<5*pixel&&Math.abs(row-ty)<6*pixel)rootPixels++;
        if(d>=23&&d<32)edgePixels++;
        if(dx<-34||dx>68||dy>34||dy<-60)outside++;
      }
      const corners=[[-52,-16],[102,9]].map(([x,y])=>{
        const data=roof.image.getContext('2d').getImageData((x-roof.left)*roof.scale,(y-roof.top)*roof.scale,3,3).data;
        let opaque=0;
        for(let i=3;i<data.length;i+=4)if(data[i]>200)opaque++;
        return opaque;
      });
      return {playerFirst:order.indexOf('player')>=0&&order.indexOf('player')<order.lastIndexOf('roof'),
        distinctDepths:new Set(roof.columns.map(s=>s.depth)).size,
        playerPixels,rootPixels,edgePixels,outside,corners,rebuilds,inside:parcel.inside,joins:parcel.partySeams.length};
    }finally{
      g.drawImage=original;performance.now=now;set(saved);
    }
  });
  const verify=proof=>{
    expect(proof.inside).toBe(false);
    expect(proof.joins).toBe(3);
    expect(proof.playerFirst,JSON.stringify(proof)).toBe(true);
    expect(proof.distinctDepths).toBeGreaterThan(8);
    expect(proof.playerPixels,JSON.stringify(proof)).toBeGreaterThan(12);
    expect(proof.rootPixels,JSON.stringify(proof)).toBeGreaterThan(12);
    expect(proof.edgePixels,JSON.stringify(proof)).toBeGreaterThan(15);
    expect(proof.outside).toBe(0);
    expect(Math.min(...proof.corners),JSON.stringify(proof)).toBeGreaterThan(6);
    expect(proof.rebuilds,JSON.stringify(proof)).toBe(0);
  };
  verify(await compare());
  await screenshot(page,info,'aldermoot-bookbinder-lane');
  if(info.project.name==='desktop-chromium'){
    const base=await frame.evaluate(()=>Scene.debug().zoom);
    const stage=await frame.locator('#stage').boundingBox();
    await page.mouse.move(stage.x+stage.width/2,stage.y+stage.height/2);
    await page.keyboard.down('Control');
    try{await page.mouse.wheel(0,-90);}finally{await page.keyboard.up('Control');}
    await frame.waitForFunction(base=>Scene.debug().zoom>base,base);
    verify(await compare());
    await screenshot(page,info,'aldermoot-bookbinder-fractional-zoom');
  }
  expect(errors).toEqual([]);
});

test('a player boards the two island ferries from the pier and lands safely without paying', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await surface(page);
  for (const [route, target, region] of [['tallyport-brackwater', 'Brackwater', 2], ['four-fords-cinderwick', 'Cinderwick', 5]]) {
    const dock = await frame.evaluate(route => {
      const { world: m } = Scene.debug(), e = m.ents.find(e => e.kind === 'ferry' && e.route === route && e.side === 'from');
      const f = Scene.ferries().find(f => f.id === route);
      const free = (x, y) => {
        const i = y * m.w + x;
        return m.seen[i] && !m.solid[i] && !m.occ.has(i) && m.t[i] !== 4;
      };
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const start = [e.x + 2 * dx, e.y + 2 * dy], adjacent = [e.x + dx, e.y + dy];
        if (free(...start) && free(...adjacent)) return { start, adjacent, direction: [-dx, -dy], landing: f.to.at };
      }
      throw new Error('No open approach to ' + route);
    }, route);
    const gold = await frame.evaluate(() => __bw.S.gold);
    expect(await frame.evaluate(region => !!__bw.S.been[region], region)).toBe(false);
    await stage(frame, dock.start);
    // Owning the adjacent tile can still leave the feet outside reach.
    await drivePath(frame,[dock.adjacent]);
    expect(await at(frame)).toEqual(dock.adjacent);
    const context = frame.locator('#world-contact');
    await expect(context).toContainText('Ferryman');
    await context.click();
    const ferry = registeredPage(frame, 'travel.ferry');
    const boarding = ferry.getByRole('button', { name: `Board for ${target}`, exact: true });
    await expect(ferry).toContainText('I can take you to ' + target + ' whenever you’re ready. It’s a free crossing.');
    const departure = await frame.evaluate(() => ({ position: Scene.pos(), gold: __bw.S.gold }));
    const declined = await boarding.elementHandle();
    await ferry.getByRole('button', { name: 'Stay ashore', exact: true }).click();
    await expect(ferry).toBeHidden();
    await expect(context).toBeFocused();
    await declined.dispatchEvent('click');
    expect(await frame.evaluate(() => ({ position: Scene.pos(), gold: __bw.S.gold }))).toEqual(departure);
    await context.click();
    await boarding.click();
    const arrived = await frame.evaluate(([x, y]) => {
      const { world: m } = Scene.debug(), [px, py] = Scene.pos(), i = py * m.w + px;
      return { saved: __bw.S.pos, position: [px, py], region: __bw.S.region, visited: !!__bw.S.been[__bw.S.region],
        dist: Math.abs(px - x) + Math.abs(py - y), pier: m.t[i] === 6, free: !m.solid[i] && !m.occ.has(i), gold: __bw.S.gold,
      };
    }, dock.landing);
    expect(arrived).toMatchObject({ region, visited: true, pier: true, free: true, gold });
    expect(arrived.saved).toEqual(arrived.position);
    expect(arrived.dist).toBeLessThanOrEqual(2);
    await frame.waitForFunction(() => !Scene.debug().map.pending);
    await frame.waitForTimeout(650); // Capture the quay after the arrival fade.
    await screenshot(page, info, `${target.toLowerCase()}-ferry-arrival`);
  }
  expect(errors).toEqual([]);
});

test('saved coastal estates recover onto dry foundations and entrances', async ({ page }) => {
  test.setTimeout(90000);
  const frame = await surface(page);
  const result = await frame.evaluate(() => {
    const {world} = Scene.debug();
    const original=[943,1942];
    const index=([x,y])=>y*world.w+x;
    const wet=at=>world.t[index(at)]===4||world.regionalWaterUnder.has(index(at));
    const cells=h=>Estates.rect(h.x,h.y,h.w,h.h).map(Estates.xy);
    if(!wet([944,1942])||world.freshwater.has(index([944,1942])))throw Error('Expected open sea beside the coastal estate');
    return Estates.catalog.map(blueprint=>{
      const [x,y]=original;
      const quote=Scene.estateFits({kind:'house',blueprint,x,y});
      const blocked=quote.errors.some(e=>e.key==='944,1942'&&e.why==='ground');
      const h={id:'saved-coastal-estate',blueprint:blueprint.id,r:1,x,y,w:blueprint.w,h:blueprint.h,
        layout:2,chest:[{id:'stored-item'}]};
      const wetBefore=cells(h).some(wet);
      let moves=0;
      const moved=Scene.restoreHomes([h],()=>moves++);
      const door=Scene.homeDoor(h.id);
      const support=cells(h).every(at=>!wet(at)&&world.t[index(at)]<=1);
      const dryDoor=!!door&&!wet(door)&&world.t[index(door)]<=1&&!world.solid[index(door)];
      const stable=!Scene.restoreHomes([h],()=>moves++);
      Scene.restoreHomes([]);
      return {blueprint:blueprint.id,blocked,wetBefore,moved,moves,support,dryDoor,stable,
        storedItem:h.chest[0]?.id};
    });
  });
  expect(result).toHaveLength(33);
  for(const estate of result)expect(estate,estate.blueprint).toMatchObject({
    blocked:true,wetBefore:true,moved:true,moves:1,support:true,dryDoor:true,stable:true,storedItem:'stored-item',
  });
});

test('a displaced saved house relocates once without altering permanent collision', async ({ page }) => {
  const errors = observeErrors(page), frame = await surface(page);
  const result = await frame.evaluate(() => {
    const { world: m } = Scene.debug(), town = Scene.towns()[1], base = m.solid.slice(), baseLights = m.lights.length;
    const home = { id: 'legacy-home', shape: 0, mat: 0, r: 1, x: town[0], y: town[1], w: 4, h: 3,
      wall: '#e0c9ab', roof: '#95533a', pad: 0, chest: [], name: 'Old house',
    };
    const a = Scene.restoreHomes([home]), movedTo = [home.x, home.y];
    const first = m.solid.slice(), lightsAfterFirst = m.lights.length;
    const visitor = home.y * m.w + home.x - 1;
    m.occ.set(visitor, { kind: 'folk', x: home.x - 1, y: home.y });
    const b = Scene.restoreHomes([home, null, { ...home, id: 'invalid-size', w: 1.5 }]);
    const visitorRetained = m.occ.get(visitor)?.kind === 'folk';
    m.occ.delete(visitor);
    const door = Scene.homeDoor(home.id), di = door[1] * m.w + door[0];
    const inhabitable = !m.solid[di] && m.t[di] !== 4 && !m.occ.has(di) && !!m.seen[di];
    const buildings = m.blds.filter(b => b.home?.id === home.id).length;
    const contacts = m.ents.filter(e => e.hid === home.id).length;
    const repeatCollision = m.solid.every((value, i) => value === first[i]);
    const repeatLights = lightsAfterFirst === m.lights.length;
    const position = [home.x, home.y];
    const city = Geography.inTown(...position);
    const invalid = { ...home, id: 'invalid-coordinate', r: 5, x: null, y: -10000 };
    const repaired = Scene.restoreHomes([home, invalid]);
    const invalidRegion = Geography.region(invalid.x, invalid.y);
    Scene.restoreHomes([]);
    return { a, b, movedTo, position, city, inhabitable, buildings, contacts, repeatCollision, repeatLights,
      repaired, invalidRegion, visitorRetained, lightsRestored: m.lights.length === baseLights,
      collisionRestored: m.solid.every((value, i) => value === base[i]),
    };
  });
  expect(result).toMatchObject({ a: true, b: false, city: 0, buildings: 1, contacts: 1, inhabitable: true,
    repeatCollision: true, repeatLights: true, repaired: true, invalidRegion: 5, visitorRetained: true,
    lightsRestored: true, collisionRestored: true,
  });
  expect(result.position).toEqual(result.movedTo);
  expect(errors).toEqual([]);
});

test('world buildings · occupied rooms occlude exterior trees and restored foundations preserve their roots',async({page},info)=>{
  const errors=observeErrors(page);
  await page.setViewportSize(info.project.use.hasTouch?{width:390,height:720}:{width:1280,height:800});
  const frame=await surface(page);
  const survey=await frame.evaluate(()=>{
    __bw.ACT.closesheet();delete __bw.S.guide;
    const {world}=Scene.debug(),stable=world.blds.find(b=>b.measured?.name==='Harbour Stables');
    const misplaced=[];
    for(const b of world.blds)for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){
      const i=y*world.w+x;
      if(world.o[i]>0&&world.o[i]<4||world.landscape.trees.has(i))misplaced.push([x,y]);
    }
    for(const p of world.props)if(/^tree[0-2]$/.test(p.kind)&&world.blds.some(b=>
      p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h))misplaced.push([p.x,p.y]);
    Scene.hop(stable.x+6,stable.y+4);
    return {misplaced,buildings:world.blds.length};
  });
  expect(survey.buildings).toBeGreaterThan(100);expect(survey.misplaced).toEqual([]);
  await estateScreenshot(frame,page,info,'tree-canopies-stable-floor');
  // Tag outdoor foliage in a real frame. The floor and solid wall should stay
  // clear, while an open window can legitimately show the landscape.
  const plantPixels=estate=>frame.evaluate(estate=>{
    const d=Scene.debug(),building=d.world.blds.find(b=>estate?b.home?.id==='canopy-cottage':b.measured?.name==='Harbour Stables');
    const canvas=document.querySelector('#stage canvas.game'),ctx=canvas.getContext('2d'),paint=new Map();
    const original=ctx.drawImage;
    for(const sprite of d.landscape.images.values()){
      const copy=document.createElement('canvas');copy.width=sprite.c.width;copy.height=sprite.c.height;
      const color=copy.getContext('2d');color.drawImage(sprite.c,0,0);color.globalCompositeOperation='source-in';
      color.fillStyle='#ff00ff';color.fillRect(0,0,copy.width,copy.height);paint.set(sprite.c,copy);
    }
    d.draw();
    const baseline=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let data;
    try{ctx.drawImage=function(image,...args){return original.call(this,paint.get(image)||image,...args);};
      d.draw();data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    }finally{ctx.drawImage=original;d.draw();}
    const ratio=canvas.width/canvas.clientWidth;
    const project=(x,y,z=0)=>{const p=Scene.projectGround(building.x+x,building.y+y);
      return [p[0]*ratio,(p[1]-z*Math.sqrt(384)/1.5*d.zoom)*ratio];};
    const {w,h}=building;
    const floor=[project(.2,.2),project(w-.2,.2),project(w-.2,h-.2),project(.2,h-.2)];
    const back=[project(.2,0,.18),project(w-.2,0,.18),project(w-.2,0,2.1),project(.2,0,2.1)];
    const openings=estate?[]:d.measuredRearRoomWindowFaces(building).map(face=>face.map(([x,y])=>[x*ratio,y*ratio]));
    function within(px,py,polygon){
      let sign=0;
      for(let i=0;i<polygon.length;i++){const [x,y]=polygon[i],[u,v]=polygon[(i+1)%polygon.length];
        const next=Math.sign((u-x)*(py-y)-(v-y)*(px-x));if(!next)continue;if(sign&&next!==sign)return false;sign=next;}
      return true;
    }
    let inside=0,outside=0;
    const hits=[];
    const marker=(data,i)=>data[i]>=220&&data[i+1]<=25&&data[i+2]>=220;
    for(let p=0;p<data.length;p+=4){
      if(!marker(data,p)||marker(baseline,p))continue;
      const i=p/4,x=i%canvas.width+.5,y=Math.floor(i/canvas.width)+.5;
      const onFloor=within(x,y,floor);
      const onSolidBackWall=within(x,y,back)&&!openings.some(face=>within(x,y,face));
      if(onFloor||onSolidBackWall){inside++;if(hits.length<5)hits.push([x,y]);}else outside++;
    }
    return {inside,outside,hits,openings:openings.length};
  },estate);
  const pixels=await plantPixels(false);
  expect(pixels.openings).toBeGreaterThan(0);
  expect(pixels.inside,JSON.stringify(pixels)).toBe(0);expect(pixels.outside).toBeGreaterThan(50);
  await frame.evaluate(()=>{const stable=Scene.debug().world.blds.find(b=>b.measured?.name==='Harbour Stables');Scene.hop(stable.x+stable.w,stable.y+stable.h);});
  await estateScreenshot(frame,page,info,'tree-canopies-stable-exterior');
  await frame.evaluate(()=>{const b=Scene.debug().world.blds.find(b=>b.r===1&&b.townLandmark==='dojo'),d=b.plan.doors[0];Scene.hop(b.x+d.outside.x,b.y+d.outside.y+1);});
  await estateScreenshot(frame,page,info,'tree-canopies-dojo-exterior');
  // Exercise an older footprint without a saved clearing receipt. Its seeded tree
  // must leave collision and rendering during occupancy, and return on removal.
  const home=await frame.evaluate(()=>{
    const world=Scene.debug().world,design=Estates.plan('1-cottage');
    const [cx,cy]=Scene.towns()[1];
    const spot=[...world.landscape.trees.values()].find(t=>t.r===1&&t.x>20&&t.y>20&&t.x<world.w-20&&t.y<world.h-20
      &&Math.hypot(t.x-cx,t.y-cy)<230&&!Geography.inTown(t.x,t.y,16)
      &&!world.blds.some(b=>Math.abs(b.x-t.x)<18&&Math.abs(b.y-t.y)<18)
      &&world.t[t.y*world.w+t.x]===0&&!Scene.estateFits({kind:'house',blueprint:design,x:t.x-2,y:t.y-2}).why);
    if(!spot)throw Error('No wooded cottage fixture');
    const x=spot.x-2,y=spot.y-2,i=spot.y*world.w+spot.x;
    const before=[world.o[i],world.fo[i],world.solid[i]];
    const home={id:'canopy-cottage',name:'Woodland cottage',r:1,x,y,w:design.w,h:design.h,blueprint:design.id,layout:2};
    Scene.addHome(home);
    Scene.hop(x+Math.floor(design.w/2),y+design.h-2);
    return {i,before,during:[world.o[i],world.fo[i]],reserved:world.estates.building.get(i)?.home.id};
  });
  expect(home.before[0]).toBeGreaterThan(0);expect(home.before[2]).toBe(1);
  expect(home.during).toEqual([0,0]);expect(home.reserved).toBe('canopy-cottage');
  await estateScreenshot(frame,page,info,'tree-canopies-estate-floor');
  const cottage=await plantPixels(true);
  expect(cottage.inside,JSON.stringify(cottage)).toBe(0);expect(cottage.outside).toBeGreaterThan(50);
  const restored=await frame.evaluate(i=>{const {world}=Scene.debug();Scene.dropHome('canopy-cottage');return [world.o[i],world.fo[i],world.solid[i]];},home.i);
  expect(restored).toEqual(home.before);expect(errors).toEqual([]);
});

require('./household-diagonal')({surface});

test('regional diagonal rollout fits every town door and keeps outdoor headings continuous', async ({ page }, info) => {
  test.setTimeout(210000);
  const errors=observeErrors(page),frame=await surface(page);
  const sites=await frame.evaluate(()=>{
    const {world}=Scene.debug(), routes=world.cartography.destinations;
    return Array.from({length:7},(_,i)=>{
      const r=i+2, destination=routes.find(d=>d.r===r&&d.kind==='service'&&d.type==='bank');
      const b=destination.building,door=destination.door;
      const old=[b.x+door.outside.x,b.y+door.outside.y],{x,y}=door.inside;
      return {r,id:b.plan.id,service:b.serviceId,middle:world.cartography.named.get('town'+r).at,outside:old,inside:[b.x+x,b.y+y]};
    });
  });
  for(const site of sites){
    await stage(frame,site.middle);
    await estateScreenshot(frame,page,info,'diagonal-town-'+site.r);
    await stage(frame,site.outside);
    await frame.waitForFunction(id=>Scene.measuredDoors(id).some(d=>d.polygon.length===4),site.id);
    const fit=await frame.evaluate(({id,service})=>{
      const door=Scene.measuredDoors(id)[0],x=door.polygon.map(p=>p[0]),y=door.polygon.map(p=>p[1]);
      const [ex,ey]=Scene.projectHeading(1,0),[sx,sy]=Scene.projectHeading(0,1);
      return {width:Math.max(...x)-Math.min(...x),height:Math.max(...y)-Math.min(...y),
        sign:!!Scene.measuredSign(service),east:ey/ex,south:sy/sx};
    },site);
    expect(fit.width,site.id).toBeGreaterThan(6);
    expect(fit.height,site.id).toBeGreaterThan(16);
    expect(fit.sign,site.id).toBe(true);
    expect(fit.east).toBeCloseTo(.5);
    expect(fit.south).toBeCloseTo(-.5);
    if([2,5,8].includes(site.r)){
      await estateScreenshot(frame,page,info,'diagonal-entrance-'+site.r);
      const path=await frame.evaluate(site=>{
        const b=Scene.debug().world.blds.find(b=>b.plan?.id===site.id),d=b.plan.doors[0];
        return {threshold:[b.x+d.x,b.y+d.y]};
      },site);
      await drivePath(frame,[path.threshold,site.inside],false);
      expect(await at(frame)).toEqual(site.inside);
      await estateScreenshot(frame,page,info,'diagonal-interior-'+site.r);
      await drivePath(frame,[path.threshold,site.outside],false);
      expect(await at(frame)).toEqual(site.outside);
    }
  }
  const rural=await frame.evaluate(()=>{
    const m=Scene.debug().world, [x,y]=Scene.towns()[3];
    for(let py=y-54;py<y-24;py++)for(let px=x-59;px<x+59;px++){
      const i=py*m.w+px;
      if(m.t[i]===2&&!m.solid[i]&&!m.occ.has(i)&&!m.townPublic[i])return [px,py];
    }
    throw Error('Missing Haverly countryside road sample');
  });
  await stage(frame,rural);
  await estateScreenshot(frame,page,info,'diagonal-countryside');
  expect(await frame.evaluate(()=>{const [x,y]=Scene.projectHeading(0,-1);return y/x;})).toBeCloseTo(-.5);
  expect(errors).toEqual([]);
});

require('./regional-towns');
