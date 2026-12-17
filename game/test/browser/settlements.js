const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot } = require('./flow');
const { drivePath } = require('./movement');
const { openTallyport, waitForSurfaceControls } = require('./surface-fixture');

async function settlement(page, {freezeRoaming = true, readyForInput = false} = {}) {
  const frame=await openTallyport(page,{readyForInput});
  await frame.evaluate(freezeRoaming => {
    Sound.setMu(false);
    for(const actor of Scene.ents())if(freezeRoaming&&actor.wander){
      actor.wander=0;actor.tx=actor.ty=null;actor.fx=actor.x;actor.fy=actor.y;
    }
  },freezeRoaming);
  return frame;
}

// These narrow aisles need turns between tile centers. In Four Fords and
// Cinderwick, walk well past the corner before turning left into the aisle.
const cardRoomAisles = {
  '2:poker': [[-.25,0],[-.25,-.5],[-3,-.5]],
  '4:poker': [[-.30,0],[-.30,-.60],[-3.2,-.60]],
  '5:poker': [[-.30,0],[-.30,-.60],[-3.2,-.60]],
  '7:blackjack': [[2.25,0],[2.25,-1.5],[4,-1.5],[4,-1.85]],
};

async function walkAisle(frame, route) {
  const stick=frame.locator('.movement-joystick'),box=await stick.boundingBox(),mouse=frame.page().mouse;
  const center=[box.x+box.width/2,box.y+box.height/2];
  for(let i=1;i<route.length;i++){
    const goal=route[i],dx=Math.sign(goal[0]-route[i-1][0]),dy=Math.sign(goal[1]-route[i-1][1]);
    await mouse.move(...center);
    const [sx,sy]=await stick.evaluate((node,{dx,dy,goal})=>{
      const events=new AbortController(),options={once:true,signal:events.signal};
      let pointer,frame;
      window.__settlementAisleLeg=new Promise(resolve=>{
        const deadline=setTimeout(()=>finish(false),5500);
        function finish(reached){
          clearTimeout(deadline);cancelAnimationFrame(frame);events.abort();
          if(pointer!=null&&node.hasPointerCapture(pointer))node.dispatchEvent(new PointerEvent('pointercancel',{pointerId:pointer}));
          resolve(reached);
        }
        node.addEventListener('pointerdown',e=>{pointer=e.pointerId;},options);
        node.addEventListener('pointermove',()=>{
          function stopAtTurn(){
            const {P}=Scene.debug();
            if((dx?(P.fx-goal[0])*dx:(P.fy-goal[1])*dy)>=-.015)return finish(true);
            frame=requestAnimationFrame(stopAtTurn);
          }
          frame=requestAnimationFrame(stopAtTurn);
        },options);
      });
      return Scene.projectHeading(dx,dy);
    },{dx,dy,goal});
    await mouse.down();
    try {
      await mouse.move(center[0]+sx*box.width*.19,center[1]+sy*box.height*.19);
      expect(await frame.evaluate(()=>window.__settlementAisleLeg),'walk to aisle turn '+goal).toBe(true);
    } finally { await mouse.up(); }
  }
}

const gameMenu = (frame, id) => frame.locator(
  '#registered-menu [data-menu-page=' + JSON.stringify(id) + ']:visible:not([inert])'
);

async function openAndReadPokerRules(frame, region) {
  const dealer = gameMenu(frame, 'games.directory');
  await expect(dealer).toContainText("Brasswake Hold'em");
  await expect(dealer.locator('[data-menu-action="games.directoryBlackjack"], [data-menu-action="games.directoryWheel"]')).toHaveCount(0);
  const {gold, blinds} = await frame.evaluate(region => ({gold: __bw.S.gold, blinds: Poker.ROOM[region - 1].bb}), region);
  await dealer.locator('[data-menu-action="games.directoryPoker"]').click();
  const rules = gameMenu(frame, 'games.poker.rules');
  await expect(rules).toContainText("Brasswake Hold'em");
  await expect(rules).toContainText((blinds / 2) + '/' + blinds + ' gold blinds');
  await expect(rules.locator('[data-menu-action="games.pokerSit"]')).toHaveCount(3);
  expect(await frame.evaluate(() => __bw.S.gold)).toBe(gold);
  await rules.getByRole('button', {name: 'Close', exact: true}).click();
  await expect(rules).toBeHidden();
  await expect(dealer).toBeHidden();
}

async function reachCardRoomDealer(frame, { r, key, routeOffsets }) {
  const [door,inside]=await frame.evaluate(({r,key})=>{
    const {building:b,door:d}=Scene.debug().world.cartography.destinations.find(p=>p.r===r&&p.type==='casino');
    const stake = key === 'poker' ? 20 : 2;
    __bw.S.gold = Math.max(__bw.S.gold, stake * Poker.ROOM[r-1].bb);
    Scene.hop(b.x+d.outside.x,b.y+d.outside.y);
    return [d,d.inside].map(p=>[b.x+p.x,b.y+p.y]);
  },{r,key});
  // The entry banner may still be fading after the controls become playable.
  await waitForSurfaceControls(frame);
  await drivePath(frame,[door,inside],false);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(inside);
  await walkAisle(frame,[inside,...routeOffsets.map(([dx,dy])=>[inside[0]+dx,inside[1]+dy])]);
  const point=await frame.evaluate(({r,key})=>{
    const dealer=Scene.find(e=>e.r===r&&e.kind==='casino'&&e.station===key);
    const {zoom,interactionDistance}=Scene.debug();
    const [x,y]=Scene.projectGround(dealer.fx+.5,dealer.fy+.5);
    return {reach:interactionDistance(dealer),at:{x,y:y-4*zoom}};
  },{r,key});
  expect(Number.isFinite(point.reach),'the player can reach the '+key+' dealer').toBe(true);
  await frame.locator('#stage').click({position:point.at});
  if(key==='poker'){
    await openAndReadPokerRules(frame, r);
  }else{
    const table = gameMenu(frame, 'games.' + key);
    await expect(table).toContainText(key === 'blackjack' ? 'Blackjack' : 'Roulette');
    const coach=frame.locator('[data-a=coachok]');
    if(await coach.isVisible())await coach.click();
    await table.getByRole('button',{name:'Close',exact:true}).click();
    await expect(table).toBeHidden();
  }
}

test('settlements · all eight towns connect three independent dealers and an actual stable to their public streets', async ({page}) => {
  test.setTimeout(100000);
  // The production chart treats roaming traffic as temporary. Freezing it
  // would turn a passing actor into a permanent obstruction in the route graph.
  const errors=observeErrors(page), frame=await settlement(page,{freezeRoaming:false,readyForInput:true});
  const facts = await frame.evaluate(native => {
    const {world:m}=Scene.debug(), {navigator,named,destinations}=m.cartography;
    const steps=[[0,1],[1,0],[0,-1],[-1,0]], result=[];
    for(let r=1;r<=8;r++){
      const town=named.get('town'+r).at;
      for(const type of ['casino','stable']){
        const service=destinations.find(p=>p.r===r&&p.type===type);
        if(!service){result.push({r,type,missing:true});continue;}
        const b=service.building, d=service.door;
        const roles=m.ents.filter(e=>e.venueId===b.plan.id&&(e.kind==='casino'||e.kind==='stablekeep'));
        const entry=[b.x+d.outside.x,b.y+d.outside.y];
        const facts=roles.map(e=>{
          const approaches=steps.map(([dx,dy])=>[e.x+dx,e.y+dy]);
          const key=e.station||e.kind;
          const reachable=native.includes(r+':'+key)?null:approaches.some(at=>navigator.route(entry,at,[],4096)?.path.length);
          return {key,at:[e.x,e.y],reachable,
            occupies:m.occ.get(e.y*m.w+e.x)===e};
        });
        const [cx,cy]=Scene.towns()[r];
        const knownCasino=r===4?WorldAtlas.lakefront.parcels['casino-4'].serviceId:`service:${r}:casino:${cx+3}:${cy-10}`;
        result.push({r,type,street:!!navigator.route(town,entry,[],16384),
          joins:!!b.street.joins, roles:facts, seats:m.ents.filter(e=>e.venueId===b.plan.id&&e.venueSeated).length,
          doors:b.plan.doors.length,w:b.w,h:b.h,preservedId:type==='casino'&&service.id===knownCasino});
      }
    }
    return result;
  },Object.keys(cardRoomAisles));
  expect(facts).toHaveLength(16);
  const nativeApproaches=[];
  for (const f of facts) {
    expect(f,`region ${f.r} ${f.type}`).toMatchObject({street:true,joins:true,doors:f.r===1&&f.type==='stable'?2:1});
    const expected=f.type==='casino'?['blackjack','poker','wheel']:['stablekeep'];
    expect(f.roles.map(e=>e.key).sort()).toEqual(expected);
    for(const role of f.roles){
      const label='region '+f.r+' '+f.type+' '+role.key+' at '+role.at;
      expect(role.occupies,label+' occupies its own tile').toBe(true);
      const routeOffsets=cardRoomAisles[f.r+':'+role.key];
      if(routeOffsets)nativeApproaches.push({r:f.r,routeOffsets,...role});
      else expect(role.reachable,label+' is reachable from the door').toBe(true);
    }
    if(f.type==='casino')expect(f).toMatchObject({seats:5,w:f.r===8?28:14,h:f.r===8?15:7,preservedId:true});
  }
  for(const role of nativeApproaches)await reachCardRoomDealer(frame,role);
  expect(errors).toEqual([]);
});

// Keep action traces and the named screenshots without recording every frame of the walk.
const cardRoomTest = test.extend({ trace: { mode: 'retain-on-failure', screenshots: false } });
cardRoomTest('settlements · a street sign identifies its games and a player walks to each table', async ({page}, info) => {
  cardRoomTest.setTimeout(150_000);
  const errors=observeErrors(page), frame=await settlement(page);
  const {door,entry,inside,signId}=await frame.evaluate(()=>{
    const p=Scene.debug().world.cartography.destinations.find(p=>p.r===1&&p.type==='casino');
    const {building:b,door:d}=p;
    const entry=[b.x+d.outside.x,b.y+d.outside.y];
    __bw.S.gold = Math.max(__bw.S.gold, 20 * Poker.ROOM[0].bb);
    Scene.hop(entry[0]+d.facing.x,entry[1]+d.facing.y);
    return {entry,door:[b.x+d.x,b.y+d.y],inside:[b.x+d.inside.x,b.y+d.inside.y],signId:p.id};
  });
  await frame.waitForFunction(()=>!Scene.debug().map.pending);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  const sign=await frame.evaluate(id=>{
    const face=Scene.measuredSign(id);
    return {x:face.reduce((s,p)=>s+p[0],0)/face.length,y:face.reduce((s,p)=>s+p[1],0)/face.length};
  },signId);
  const canvas=frame.locator('#stage'), report=gameMenu(frame,'map.location');
  await screenshot(page,info,'settlement-card-room-frontage');
  await canvas.click({position:sign});
  await expect(report.getByRole('heading',{name:'Harbour Card Room',exact:true})).toBeVisible();
  for(const label of ["Brasswake Hold'em",'Blackjack','Wheel'])await expect(report).toContainText(label);
  await expect(report.locator('[data-menu-action^="games."]')).toHaveCount(0);
  // The player tap guard ignores the synthetic follow-up click after a canvas press.
  await frame.waitForTimeout(500);
  await report.getByRole('button',{name:'Close',exact:true}).click();
  await expect(report).toBeHidden();
  await drivePath(frame,[entry,door,inside],false);
  await frame.waitForFunction(()=>Scene.debug().world.blds.some(b=>b.r===1&&b.slot==='casino'&&b.inside&&b.fa===0));
  await screenshot(page,info,'settlement-card-room-interior');
  const stick = frame.getByRole('group', { name: 'Movement joystick' });
  for (const [station,name] of [['poker',"Brasswake Hold'em"],['blackjack','Blackjack'],['wheel','Roulette']]) {
    // The sheet or encounter can close before the next scene frame
    // re-enables the thumb control.
    await expect(stick).toHaveAttribute('aria-disabled', 'false');
    const a=await frame.evaluate(station=>{
      const {map:m}=Scene.debug(), e=m.ents.find(e=>e.r===1&&e.station===station);
      const paths=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy])=>
        m.cartography.navigator.route(Scene.pos(),[e.x+dx,e.y+dy],[])?.path).filter(Boolean);
      paths.sort((a,b)=>a.length-b.length);
      return {path:paths[0],xy:[e.x,e.y]};
    },station);
    expect(a.path, `A walkable approach to the ${station} dealer`).toBeDefined();
    await drivePath(frame,a.path,false);
    const point=await frame.evaluate(([x,y])=>{
      const {cam,zoom}=Scene.debug();
      const at=Scene.pos();
      if(Math.abs(at[0]-x)+Math.abs(at[1]-y)!==1)throw Error(`Dealer at ${x},${y} is out of reach from ${at}`);
      const [sx,sy]=Scene.projectGround(x+.5,y+.5);
      return {x:sx,y:sy-4*zoom};
    },a.xy);
    await canvas.click({position:point});
    await frame.waitForTimeout(500);
    if(station==='poker') {
      await openAndReadPokerRules(frame, 1);
    } else {
      const encounter=gameMenu(frame, 'games.' + station);
      await expect(encounter).toContainText(name);
      await expect(encounter.locator('textarea')).toHaveCount(0);
      const coach=frame.locator('[data-a=coachok]');
      if(await coach.isVisible()){await coach.click();await expect(coach).toBeHidden();}
      if (station === 'wheel') {
        const table = encounter.locator('.roulette-table');
        await expect(table.locator('[data-roulette-bet]')).toHaveCount(49);
        const press = control => info.project.use.hasTouch ? control.tap() : control.click();
        const zero = table.locator('[data-roulette-bet="number:0"]');
        const seventeen = table.locator('[data-roulette-bet="number:17"]');
        await press(seventeen);
        await expect(seventeen).toHaveAttribute('aria-pressed', 'true');
        await expect(zero).toHaveAttribute('aria-pressed', 'false');
        await press(zero);
        await expect(zero).toHaveAttribute('aria-pressed', 'true');
        const chip = table.locator('[data-roulette-chip="2"]');
        await press(chip);
        await expect(chip).toHaveAttribute('aria-pressed', 'true');
        await encounter.getByRole('button', { name: /^Spin for .* gold$/ }).click();
        await expect(table.locator('[data-winning="true"]')).toHaveCount(1);
        await expect(table.getByRole('status')).toContainText(/ (green|red|black) · [+-]\d+ gold/);
      }
      await encounter.getByRole('button',{name:'Close',exact:true}).click();
      await expect(encounter).toBeHidden();
    }
  }
  expect(errors).toEqual([]);
});

test('settlements · the working stable and town paving are visible from their registered positions',async({page},info)=>{
  const errors=observeErrors(page),frame=await settlement(page);
  await frame.evaluate(()=>{
    const p=Scene.debug().world.cartography.destinations.find(p=>p.r===1&&p.type==='stable');
    Scene.hop(p.building.x+p.door.inside.x,p.building.y+p.door.inside.y);
  });
  await frame.waitForFunction(()=>MountView.standing(1)&&Scene.debug().world.blds.some(b=>b.r===1&&b.stalls&&b.inside&&b.fa===0));
  await expect.poll(()=>frame.evaluate(()=>Scene.location().name)).toBe('Tallyport');
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await screenshot(page,info,'settlement-working-stable');
  await frame.evaluate(()=>{
    const [x,y]=Scene.towns()[1];Scene.hop(...Scene.safePosition([x-7,y+5],1));
  });
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await screenshot(page,info,'settlement-paving-and-earth');
  expect(errors).toEqual([]);
});
