const assert = require('node:assert/strict');
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { chromium, webkit } = require('playwright');

const { values } = parseArgs({ options: {
  url: { type: 'string' },
  channels: { type: 'string' },
  revision: { type: 'string' },
  output: { type: 'string' },
  phone: { type: 'boolean' },
  'native-channel': { type: 'string' },
  hull: { type: 'string' },
  from: { type: 'string' },
  aldermoot: { type: 'string' },
} });
assert.ok(values.url && (values.channels || values.aldermoot) && values.revision && values.output,
  'Pass --url, --revision, --output and --channels or --aldermoot. Add --phone for emulated WebKit touch.');
assert.ok(!(values['native-channel']&&values.aldermoot), 'Use a separate disposable save for an Aldermoot test and a native channel voyage.');
assert.match(values.revision, /^[a-f0-9]{40}$/);
const url = new URL(values.url);
assert.equal(url.hostname, 'localhost', 'The native review fixture runs on localhost.');
const fixtures = values.channels ? JSON.parse(readFileSync(values.channels, 'utf8')) : [];
if(values.channels)assert.equal(fixtures.length, 3, 'The route file must cover all three arms.');
assert.equal(new Set(fixtures.map(fixture => fixture.id)).size, fixtures.length, 'Use a distinct ID for every arm.');

const coordinate = point => point.join(',');

async function reopenVisualTester(page) {
  await page.goto(new URL('/index.html',url).href);
  await page.getByRole('button', {name:'Visual Tester', exact:false}).first().click({timeout:65000});
  await page.waitForFunction(() => document.querySelector('#title')?.hidden && Scene.debug().viewSettled,
    null, {timeout:90000});
}

async function aldermootFerry(frame) {
  const voyages = [];
  for(const region of [8, 5]){
    const route = await frame.evaluate(region => {
      const transfer=Scene.ferries().find(ferry=>ferry.id==='cinderwick-aldermoot');
      if(!transfer)throw Error('Missing the Aldermoot–Cinderwick ferry.');
      const from=region===8?transfer.to:transfer.from, to=region===8?transfer.from:transfer.to;
      const {world}=Scene.debug(), [x,y]=from.at;
      const actor=world.ents.find(e=>e.kind==='ferry'&&e.route===transfer.id&&e.x===x&&e.y===y);
      const stand=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].find(at=>Scene.safePosition(at,region)?.join(',')===at.join(','));
      if(!actor||!stand)throw Error('Missing a safe ferry approach in region '+region);
      globalThis.__auditFerryActor=actor;
      Scene.load(stand,region);
      return {from, to, stand, gold:__bw.S.gold};
    }, region);
    await frame.waitForFunction(() => Scene.debug().viewSettled, null, {timeout:60000});
    await frame.evaluate(() => __bw.HOST.interact(__auditFerryActor));
    const board=frame.locator('[data-a=ferryboard]');
    if(values.phone)await board.tap(); else await board.click();
    await frame.waitForFunction(region=>Scene.region()===region&&Scene.debug().viewSettled,route.to.r,{timeout:60000});
    const {landed,gold}=await frame.evaluate(()=>({landed:Scene.pos(),gold:__bw.S.gold}));
    assert.equal(Math.abs(landed[0]-route.to.at[0])+Math.abs(landed[1]-route.to.at[1]),1);
    assert.equal(gold,route.gold,'The public Cinderwick ferry keeps its free fare.');
    voyages.push({...route,landed});
  }
  return voyages;
}

async function aldermootParking(page, frame, survey) {
  assert.equal(survey.parking?.length,2,'Supply two approved parking positions.');
  assert.notDeepEqual(survey.parking[0].water,survey.parking[1].water,'Use separate parking positions.');
  const owned = await frame.evaluate(({parking,gate}) => {
    const actor=__bw.S, worldId=__bw.HOST.boatWorld(), {world}=Scene.debug();
    const dock=PersonalBoats.docks.find(entry=>entry.region===8);
    if(PersonalBoats.boats(actor,worldId).length)throw Error('Use a fresh disposable port fixture.');
    const ids=[];
    for(const {hull,water,land} of parking){
      const [x,y]=water, boat={hull,x,y,land};
      if(!BoatRoutes.suitableLanding(world,boat,PersonalBoats.boats(actor,worldId),land))
        throw Error('Hull cannot park at '+water.join(','));
      actor.gold=Math.max(actor.gold,PersonalBoats.classOf(hull).price+3);
      actor.boats=PersonalBoats.purchase(actor,worldId,dock,[...water,...land],hull);
      if(!actor.boats)throw Error('Could not prepare this hull.');
      const id=actor.boats.fleet.at(-1).id;
      ids.push(id);
      const cargo=BoatCargo.admitExact(actor,worldId,id,{
        ref:{store:'coinage',key:'gold'},count:ids.length+1,cargoId:'port-audit-'+id,
        origin:{kind:'pack'},revision:BoatCargo.lookup(actor,worldId,id).revision,
      });
      if(!cargo.ok)throw Error('Could not prepare this hold: '+cargo.reason);
    }
    Scene.load(gate,8);
    __bw.save();
    return {ids,worldId};
  }, survey);
  const snapshot=context=>context.evaluate(({ids,worldId})=>{
    const actor=__bw.S;
    const fleet=PersonalBoats.boats(actor,worldId);
    return {boats:fleet.filter(boat=>ids.includes(boat.id)),
      markers:Scene.ownedBoatSites().filter(marker=>marker.kind==='personalboat'),
      holds:ids.map(id=>BoatCargo.view(actor,worldId,id))};
  },owned);
  const before=await snapshot(frame);
  assert.deepEqual(before.boats.map(boat=>[boat.x,boat.y]),survey.parking.map(point=>point.water));
  assert.deepEqual(before.markers.map(marker=>marker.boatId),owned.ids);
  await reopenVisualTester(page);
  const restored=await snapshot(page);
  assert.deepEqual(restored,before,'Both parked boats, independent map icons and measured holds survive reopen.');
  return restored;
}

async function nativeVoyage(page, frame, fixture, result) {
  const departure = values.from === 'sea' ? fixture.sea : fixture.lake;
  const destination = values.from === 'sea' ? fixture.lake : fixture.sea;
  const hull = result.voyages.find(entry => entry.hull === values.hull);
  const voyage = hull?.directions.find(entry => entry.from === departure.id);
  assert.ok(voyage && voyage.legs.every(leg => leg.path), 'Choose a hull, origin and verified open channel.');
  const seeded = await frame.evaluate(({ departure, hull }) => {
    const actor = __bw.S;
    const world = __bw.HOST.boatWorld();
    const dock = PersonalBoats.launchDocks.find(site => departure.bodyId
      ? site.bodyId === departure.bodyId : !site.bodyId && site.region === departure.dock);
    const offer = PersonalBoats.classOf(hull);
    actor.gold = Math.max(actor.gold, offer.price + 2);
    actor.boats = PersonalBoats.purchase(actor, world, dock, [...departure.water, ...departure.land], hull);
    if (!actor.boats) throw Error('The disposable fixture needs a free purchase and valid dock.');
    const id = actor.boats.fleet.at(-1).id;
    const cargo = BoatCargo.admitExact(actor, world, id, {
      ref: {store:'coinage',key:'gold'}, count: 2, cargoId: 'channel-audit-coins',
      origin: {kind:'pack'}, revision: BoatCargo.lookup(actor, world, id).revision,
    });
    if (!cargo.ok) throw Error('Could not prepare the test hold: '+cargo.reason);
    __bw.ACT.closesheet();
    Scene.warp(...departure.land);
    __bw.save();
    return {id, world, actor: actor.uid, label: PersonalBoats.label(actor.boats.fleet.at(-1))};
  }, {departure, hull: hull.hull});
  const snapshot = context => context.evaluate(({id,world}) => {
    const actor=__bw.S;
    const boat=PersonalBoats.boats(actor, world).find(entry => entry.id===id);
    return {actor:actor.uid, boat, hold:BoatCargo.view(actor, world, id),
      active:Scene.piloting()||null, position:Scene.pos()};
  }, seeded);
  const setup = await snapshot(frame);
  await frame.waitForFunction(() => Scene.debug().viewSettled, null, {timeout: 60000});
  const board = frame.getByRole('button', {name:'Board '+seeded.label, exact:true});
  if (values.phone) await board.tap(); else await board.click();
  await frame.waitForFunction(id => Scene.piloting() === id, seeded.id);
  const route = voyage.legs.flatMap((leg, i) => i ? leg.path.slice(1) : leg.path);
  let from = 0;
  while (from < route.length - 1) {
    const to = Math.min(from + 3, route.length - 1);
    const point = await frame.evaluate(([x,y]) => {
      const stage = document.querySelector('#stage').getBoundingClientRect();
      const [sx,sy] = Scene.projectGround(x+.5,y+.5);
      return {x:stage.x+sx,y:stage.y+sy};
    }, route[to]);
    if (values.phone) await page.touchscreen.tap(point.x, point.y);
    else await page.mouse.click(point.x, point.y);
    await frame.waitForFunction(at => Scene.pos().join(',')===at && !Scene.traveling(), coordinate(route[to]), {timeout:18000});
    from = to;
  }
  const afloat = await snapshot(frame);
  assert.deepEqual(afloat.position,destination.water);
  assert.equal(afloat.active,seeded.id);
  assert.equal(afloat.boat.bodyId,setup.boat.bodyId);
  assert.equal(afloat.boat.dock,setup.boat.dock);
  assert.deepEqual(afloat.hold,setup.hold);
  const reopen = async () => {
    await reopenVisualTester(page);
    return snapshot(page);
  };
  await frame.evaluate(() => __bw.save());
  assert.deepEqual(await reopen(),afloat,'normal reopen preserves this afloat hull and its exact load');
  const land = page.getByRole('button', {name:'Land', exact:true});
  if (values.phone) await land.tap(); else await land.click();
  await page.waitForFunction(() => !Scene.piloting());
  const ashore = await snapshot(page);
  assert.deepEqual(ashore.position,ashore.boat.land);
  assert.equal(Math.abs(ashore.position[0]-destination.water[0])+Math.abs(ashore.position[1]-destination.water[1]),1);
  assert.deepEqual(ashore.hold,afloat.hold);
  await page.evaluate(() => __bw.save());
  assert.deepEqual(await reopen(),ashore,'normal reopen preserves the exact reboarding face');
  return {channel:fixture.id, hull:hull.hull, from:departure.id, to:destination.id,
    traversed:route.length-1, setup, afloat, ashore};
}

async function main() {
  const engine = values.phone ? 'webkit' : 'chromium';
  const viewport = values.phone ? { width: 390, height: 720 } : { width: 1280, height: 900 };
  const browser = await (values.phone ? webkit : chromium).launch();
  try {
    const page = await browser.newPage({ viewport, hasTouch: !!values.phone, isMobile: !!values.phone,
      serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const receipt = await page.request.get(new URL('/release.json', url).href);
    assert.ok(receipt.ok(), 'Serve the exact combined build and its release.json next to the visual fixture.');
    const release = await receipt.json();
    assert.equal(release.commit, values.revision, 'The running build must match the requested source.');
    await page.goto(url.href);
    await page.waitForFunction(() => document.body.dataset.ready || document.body.dataset.error, null, { timeout: 120000 });
    assert.ok(await page.locator('body').getAttribute('data-ready'),
      await page.locator('body').getAttribute('data-error') || 'The native visual fixture failed.');
    const iframe = await page.locator('iframe').elementHandle();
    const frame = await iframe.contentFrame();
    assert.ok(frame, 'The visual fixture must contain the running game.');
    await frame.addScriptTag({ path: path.join(__dirname, 'boat-channel-audit.js') });
    const size = await frame.evaluate(() => {
      const { world } = Scene.debug();
      return [world.w, world.h];
    });
    assert.deepEqual(size, [2176, 3264], 'An existing map is insufficient for this expanded-world check.');
    const channels = [];
    for (const fixture of fixtures) {
      const result = await frame.evaluate(channel => {
        const { world, movementTile, movementClear } = Scene.debug();
        return BoatChannelAudit.inspect(world, channel, {
          movement: { open: (x, y) => !movementTile(x, y), step: movementClear },
        });
      }, fixture);
      const failed = result.voyages.flatMap(({ hull, directions }) => directions.flatMap(direction => {
        const trouble = direction.legs.filter(leg => !leg.path).map(leg => [leg.from, leg.to]);
        if (!trouble.length && direction.departure.moored && direction.departure.retained &&
          direction.arrival.moored && direction.arrival.retained) return [];
        return [{ hull, from: direction.from, to: direction.to, trouble,
          departure: direction.departure, arrival: direction.arrival }];
      }));
      console.log(fixture.id, result.pass ? 'passed' : JSON.stringify({ bridges: result.bridges, failed }));
      channels.push(result);
    }
    const result = { release, engine, viewport, size, channels, errors };
    if(values.aldermoot){
      const survey=JSON.parse(readFileSync(values.aldermoot,'utf8'));
      result.aldermoot=await frame.evaluate(survey=>{
        const {world,movementTile,movementClear}=Scene.debug();
        return BoatChannelAudit.inspectAldermoot(world,survey,{
          open:(x,y)=>!movementTile(x,y), step:movementClear,
        });
      },survey);
      writeFileSync(values.output, JSON.stringify(result, null, 2) + '\n');
      result.aldermoot.crossings=await aldermootFerry(frame);
      writeFileSync(values.output, JSON.stringify(result, null, 2) + '\n');
      result.aldermoot.parking=await aldermootParking(page,frame,survey);
    }
    writeFileSync(values.output, JSON.stringify(result, null, 2) + '\n');
    assert.deepEqual(errors, []);
    if(result.aldermoot){
      const {fleet}=result.aldermoot;
      assert.equal(fleet.length,9,'All nine registered vessels must be placed in Aldermoot.');
      assert.ok(fleet.every(vessel=>vessel.wet),'A stationary vessel must fit the real water under its hull.');
      assert.equal(fleet.filter(vessel=>vessel.gangway?.stern).length,2,'The ferry and merchant quay each have a ramp.');
      assert.ok(result.aldermoot.pass,'See the receipt for Aldermoot port findings.');
    }
    assert.ok(channels.every(channel => channel.pass), 'See the channel receipt for the failed legs.');
    if (values['native-channel']) {
      assert.ok(values.hull && ['lake','sea'].includes(values.from), 'Native voyages require --hull and --from lake or sea.');
      const index = fixtures.findIndex(channel => channel.id === values['native-channel']);
      assert.ok(index >= 0, 'Choose a surveyed channel.');
      result.native = await nativeVoyage(page, frame, fixtures[index], channels[index]);
      writeFileSync(values.output, JSON.stringify(result, null, 2) + '\n');
      assert.deepEqual(errors, []);
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
