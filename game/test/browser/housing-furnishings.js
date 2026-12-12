const {test,expect}=require('@playwright/test');
const {newHero}=require('./offline-flow');
const {screenshot}=require('./flow');

test('household furnishings carry a cup and preserve the original sword',async({page,context},info)=>{
  test.setTimeout(210000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const offline=process.env.BW_HOUSING_OFFLINE==='1';
  if(process.env.BW_HOUSING_PORTRAIT)await page.setViewportSize({width:390,height:process.env.BW_HOUSING_PORTRAIT==='720'?720:844});
  await page.goto('/Brasswake/'+(offline?'':'?visual_test=1'));
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  if(offline){
    await expect(page.locator('#title [data-a=offlinedownload]')).toBeEnabled({timeout:25000});
    await page.locator('#title [data-a=offlinedownload]').click();
    await expect(page.locator('#title [data-offline-title]')).toHaveText('Ready for offline play',{timeout:120000});
  }
  await newHero(page);
  const sword=await page.evaluate(()=>{
    const {S,makeItem}=__bw;
    const sword=makeItem('rare',2,'weapon','swords',{source:'shop'});
    Object.assign(sword,{wear:13,bless:1,ins:1,housingProof:{mark:'original'}});
    S.inv.push(sword);S.gold=200;
    const {world}=Scene.debug();
    for(const seller of world.ents.filter(e=>e.r===1&&['stallkeep','shopkeep'].includes(e.kind))){
      for(const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]]){
        Scene.hop(seller.x+dx,seller.y+dy);
        if(!Scene.ents().includes(seller)||!Scene.farmOfferReach(seller))continue;
        __bw.SH.stallkeep(seller);
        return sword;
      }
    }
    throw Error('No reachable Tallyport seller');
  });
  await page.locator('[data-a=woodworker]').click();
  await page.locator('[data-a=buyhousegood][data-id=table]').click();
  await page.locator('[data-a=buyhousegood][data-id=cup]').click();
  await page.locator('[data-a=buyhousegood][data-id=frame]').click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.houseGoods)).toEqual({table:1,cup:1,frame:1});
  await expect(page.locator('[data-a=buyhousegood][data-id=bed]')).toBeDisabled();
  await page.locator('#sheet .sheet-x').click();
  const site=await page.evaluate(()=>{
    const blueprint=Estates.plan('1-homestead'), upgrade=Estates.plan('1-great-house');
    const {world,regionalElevation}=Scene.debug(),[cx,cy]=Scene.towns()[1],eligible=[];
    const residents=world.ents.filter(e=>e.wander||e.adventurer||e.agg);
    for(let dy=-155;dy<=155;dy+=4)for(let dx=-155;dx<=155;dx+=4){
      const x=cx+dx,y=cy+dy;
      if(world.terr.some(t=>Math.hypot(t.x-x,t.y-y)<(t.rad||7)+18)||
        residents.some(e=>Math.hypot(e.x-x,e.y-y)<24))continue;
      const cell=y*world.w+x;
      if(world.t[cell]>1||!world.seen[cell]||Scene.estateRegion(x,y)!==1)continue;
      const quote=Scene.estateFits({kind:'house',blueprint,x,y});
      if(quote.why||Scene.estateFits({kind:'house',blueprint:upgrade,x,y}).why)continue;
      // Keep the projected snap cell away from slopes and foreground grade layers.
      const [tx,ty]=[x+blueprint.w/2,y+blueprint.h/2];
      if([-2,0,2].some(dx=>[-2,0,2].some(dy=>regionalElevation(tx+dx,ty+dy)!==0)))continue;
      const cover=world.props.filter(p=>p.x>=x-4&&p.x<=x+upgrade.w+4&&p.y>=y-4&&p.y<=y+upgrade.h+5).length;
      eligible.push({x,y,quote,cover});
    }
    const site=eligible.sort((a,b)=>a.cover-b.cover)[0];
    if(!site)throw Error('No buildable dry estate site near Tallyport');
    const {S}=__bw;
    (S.deeds||=[]).push({uid:'housing-proof-deed',blueprint:blueprint.id});
    S.gold+=site.quote.price;
    Scene.hop(site.x+Math.floor(blueprint.w/2),site.y+blueprint.h+1);
    return {x:site.x,y:site.y,w:blueprint.w,h:blueprint.h};
  });
  await page.locator('#nav [data-t=bag]').click();
  const coach=page.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  await page.locator('[data-a=bagdeed][data-k=housing-proof-deed]').click();
  await page.locator('[data-a=placedeed]').click();
  const tapStage=async pos=>{
    const stage=await page.locator('#stage').boundingBox();
    if(info.project.name.startsWith('phone'))await page.touchscreen.tap(stage.x+pos[0],stage.y+pos[1]);
    else await page.mouse.click(stage.x+pos[0],stage.y+pos[1]);
  };
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  // The ghost floors its top-left position after subtracting half its size.
  // Aim halfway inside that snap interval so integer touch coordinates stay in it.
  const buildPoint=await page.evaluate(({x,y,w,h})=>{
    Scene.debug().draw();
    return Scene.projectGround(x+w/2+.5,y+h/2+.5);
  },site);
  await tapStage(buildPoint);
  await expect.poll(()=>page.evaluate(()=>{
    const {x,y,why}=Scene.ghostNow();
    return {x,y,why};
  }),{message:'The build tap selects the quoted estate plot'}).toEqual({x:site.x,y:site.y,why:null});
  await page.locator('[data-a=placego]').click();
  expect(await page.evaluate(()=>{
    const [home]=__bw.S.homes;
    const building=Scene.debug().world.blds.find(b=>b.home?.id===home.id);
    Scene.enterEstate(home);
    return {fit:building.furniture,placements:home.furnishings.pieces};
  })).toEqual({fit:[],placements:[]});
  await expect(page.locator('#furnish-entry')).toBeVisible();
  await screenshot(page,info,'housing-empty');
  const open=()=>page.getByRole('button',{name:'Furnish',exact:true}).click();
  const row=name=>page.locator('#sheet li.good').filter({has:page.getByText(name,{exact:true})});
  const pick=async name=>{await open();await row(name).getByRole('button',{name:'Place',exact:true}).click();};
  const commit=page.locator('[data-a=furnishcommit]');
  const point=async slot=>{
    const pos=await page.evaluate(slot=>{
      const room=Scene.householdContext(),stored=HousingFurnishings.pieces(room.home);
      let found;
      const [sx,sy]=room.player;
      for(let y=slot==='wall'?.5:1.5;y<room.plan.h-1;y+=.5)for(let x=1.5;x<room.plan.w-1;x+=.5){
        if(slot==='move'&&Math.hypot(x-stored[0].transform.x,y-stored[0].transform.y)<1)continue;
        if(slot==='wall'&&(x%1!==.5||y%1!==.5))continue;
        const candidate={id:slot==='move'?stored[0].id:'candidate',shape:slot==='sword'?'weapon':slot==='wall'?'frame':'table',
          transform:{floor:0,kind:slot==='wall'?'wall':'floor',x,y,turn:slot==='move'?1:0,face:'north'}};
        if(!Scene.householdCheck(candidate)&&(!found||Math.hypot(sx-x,sy-y)<found.distance))found={x,y,distance:Math.hypot(sx-x,sy-y)};
      }
      if(!found)throw Error('No fitting dry-run target for '+slot);
      return Scene.projectGround(room.ox+found.x,room.oy+found.y);
    },slot);
    await tapStage(pos);
    await expect(commit).toBeEnabled();
  };
  await pick('Dining table');await point('table');await commit.click();
  await pick('Wooden cup');await page.getByLabel('Place on').selectOption({label:'Dining table · top'});
  await expect(commit).toBeInViewport();
  await screenshot(page,info,'housing-cup-preview');
  await commit.click();
  const pieces=()=>page.evaluate(()=>__bw.S.homes[0].furnishings.pieces);
  let list=await pieces(), table=list.find(p=>p.shape==='table'),cup=list.find(p=>p.shape==='cup');
  expect(cup.transform.parent).toBe(table.id);
  await screenshot(page,info,'housing-table-cup');
  await open();await row('Dining table').getByRole('button',{name:'Move'}).click();
  await page.getByRole('button',{name:'Rotate',exact:true}).click();
  await point('move');await commit.click();
  list=await pieces();
  expect(list.find(p=>p.id===cup.id)).toEqual(cup);
  expect(list.find(p=>p.id===table.id).transform.turn).toBe(1);
  await pick('Framed landscape');await point('wall');await commit.click();
  const mounted=(await pieces()).find(piece=>piece.shape==='frame');
  expect(mounted.transform).toMatchObject({kind:'wall',face:'north'});
  await pick(sword.name);await point('sword');
  await page.evaluate(()=>{
    window.savedWrite=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='brasswake.acct.v10')throw new Error('Test save write failure');
      return window.savedWrite.call(this,key,value);
    };
  });
  await commit.click();
  await expect(page.getByText('The save could not be written. Try the same action again.',{exact:true})).toBeVisible();
  expect(await page.evaluate(id=>__bw.S.inv.find(it=>it.id===id),sword.id)).toEqual(sword);
  expect((await pieces()).some(p=>p.shape==='weapon')).toBe(false);
  await page.evaluate(()=>{Storage.prototype.setItem=window.savedWrite;delete window.savedWrite;});
  await commit.click();
  expect((await pieces()).find(p=>p.shape==='weapon').payload.value).toEqual(sword);
  expect(await page.evaluate(()=>{
    const account=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const world=account.worlds[account.world];
    return world.slots[world.cur].interior;
  })).toMatchObject({id:expect.stringMatching(/^estate:/),f:0,layout:2});
  if(offline)await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('#title [data-a=playslot]').click();
  await expect(page.locator('#furnish-entry')).toBeVisible({timeout:45000});
  expect((await pieces()).find(piece=>piece.shape==='frame')).toEqual(mounted);
  await open();
  await page.evaluate(()=>{
    const {S}=__bw;
    for(let i=S.inv.length;i<60;i++)S.inv.push({id:'test-full-'+i,stats:{}});
  });
  await row(sword.name).getByRole('button',{name:'Pick up'}).click();
  await expect(page.getByText('Make room in your bag before picking this up.',{exact:true})).toBeVisible();
  expect((await pieces()).find(p=>p.shape==='weapon').payload.value).toEqual(sword);
  await page.evaluate(()=>{__bw.S.inv=__bw.S.inv.filter(item=>!item.id.startsWith('test-full-'));});
  await row(sword.name).getByRole('button',{name:'Pick up'}).click();
  const recovered=await page.evaluate(id=>__bw.S.inv.find(it=>it.id===id),sword.id);
  expect(recovered).toEqual(sword);
  await info.attach('original and recovered sword',{body:JSON.stringify({original:sword,recovered},null,2),contentType:'application/json'});
  await page.locator('#sheet .sheet-x').click();
  const openOutside=()=>page.evaluate(()=>{
    const home=__bw.S.homes[0];
    Scene.leaveEstate(home);
    const door=Scene.find(e=>e.kind==='myhome'&&e.hid===home.id);
    __bw.setCE(door);__bw.SH.myhome(door);
  });
  await openOutside();
  await page.evaluate(()=>{__bw.S.gold+=30000;});
  await page.locator('[data-a=estateupgrade]').click();
  await page.evaluate(()=>{
    const home=__bw.S.homes[0];
    const x=home.x-1,y=home.y+home.h+2;
    Scene.hop(x,y);__bw.HOST.moved(x,y,false,false);
    if(Scene.ghostNow().quote.why)throw Error('Upgrade fixture is blocked: '+JSON.stringify(Scene.ghostNow().quote.errors));
  });
  await expect(page.getByText('3 placed items will move to Household recovery.',{exact:true})).toBeVisible();
  await page.locator('[data-a=placego]').click();
  expect(await page.evaluate(()=>__bw.S.homes[0].blueprint)).toBe('1-great-house');
  expect(await pieces()).toEqual([]);
  await openOutside();
  await page.locator('#sheet details').filter({hasText:'Put something in'}).locator('summary').click();
  await row(sword.name).getByRole('button',{name:'Store'}).click();
  await page.locator('#sheet .home-abandon summary').click();
  await page.locator('[data-a=abandonhouse]').click();
  await page.locator('[data-a=abandonhouse][data-confirm=yes]').click();
  expect(await page.evaluate(()=>__bw.S.homes.length)).toBe(0);
  await page.locator('#nav [data-t=bag]').click();
  if(await coach.isVisible())await coach.click();
  await page.getByRole('button',{name:'Household recovery'}).click();
  await row('Dining table').getByRole('button',{name:'Take'}).click();
  await row('Wooden cup').getByRole('button',{name:'Take'}).click();
  await row('Framed landscape').getByRole('button',{name:'Take'}).click();
  await row(sword.name).getByRole('button',{name:'Take'}).click();
  expect(await page.evaluate(()=>__bw.S.houseGoods)).toEqual({table:1,cup:1,frame:1});
  expect(await page.evaluate(id=>__bw.S.inv.find(it=>it.id===id),sword.id)).toEqual(sword);
  expect(errors).toEqual([]);
});
