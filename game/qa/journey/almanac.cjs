'use strict';
const assert = require('node:assert/strict');
const {enter, controls, checkpoint} = require('./player.cjs');
const {account} = require('../continuity/data.cjs');
const {table} = require('../../src/character_levels');

async function run(ctx) {
  const {page, profile} = ctx;
  const {button, use} = controls(ctx);
  const progression = account().worlds[0].slots[0].progression;
  // Exercise a full five-digit XP meter and a three-digit health reading.
  progression.xp = table.at(-1).totalXp - 1;
  progression.unlockedCap = table.at(-1).level;
  await enter(ctx, 'Sage', {progression, hp:100, attr:{str:100, dex:70, int:70}, gd:-1, metRedWidow:true});
  const clock = page.locator('#hud-calendar');
  const panel = page.locator('[data-menu-page="calendar.almanac"]');
  const map = page.locator('.cmap-reader');
  const close = async view => {
    await use(button('Close'));
    await view.waitFor({state:'hidden'});
  };
  const setDay = day => page.evaluate(day => {
    __bw.A.worlds[0].calendar.elapsedMs = Math.floor(day * WorldCalendar.DAY);
  }, day);
  const street = async day => {
    await page.waitForFunction(day => Scene.debug().world.streetHours?.time.absoluteDay === day, day);
    return page.evaluate(() => {
      const m=Scene.debug().world;
      const people=m.ents.filter(e=>e.kind==='folk'&&['Townsfolk','Aldermoot','Harbour crew'].includes(e.sub));
      return {
        outside:people.filter(e=>!e.hidden).length,
        blockers:people.filter(e=>e.hidden&&m.occ.get(e.y*m.w+e.x)===e).length,
        staff:m.ents.filter(e=>['townwatch','banker','shopkeep','tavern'].includes(e.kind)&&!e.hidden).length
      };
    });
  };
  await page.evaluate(() => {
    const {campaign, competition} = __bw.S.pilgrimage;
    campaign.completed['M-06'] = true;
    campaign.accepted = true;
    competition.reminder = 1;
  });
  await setDay(24.5);
  await clock.locator('time').filter({hasText:'12:00 PM'}).waitFor();
  assert.match(await clock.getAttribute('aria-label'), /Autumn · Day 5 of 10 · Year 1 · 12:00 PM · Daylight/);
  assert.equal(await clock.innerText(), '12:00 PM');
  assert.equal(await clock.locator('.calendar-paint').count(),2);
  assert.equal(await clock.getAttribute('data-season'),'autumn');
  assert.equal(await clock.getAttribute('data-weather'),await page.evaluate(()=>__bw.HOST.weather(1).kind));
  assert.ok(await clock.locator('.calendar-paint').first().evaluate(async e=>{
    const img=new Image();
    img.src=getComputedStyle(e).backgroundImage.split('"')[1];
    await img.decode();
    return img.naturalWidth===1254 && img.naturalHeight===1254;
  }));
  assert.equal(await page.locator('.hud-level-progress i').innerText(), '10399/10400');
  assert.equal(await page.locator('[data-resource="hp"] b').innerText(), '100/100');
  const before = await page.evaluate(() => {
    __bw.HOST.calendarPause(true);
    return __bw.A.worlds[0].calendar.elapsedMs;
  });
  const noon=await street(24);
  assert.ok(noon.outside>0&&noon.staff>0);
  await checkpoint(ctx,'street-noon');
  const widths = profile.startsWith('phone') ? [[390,720],[320,640],[844,390]] : [[1280,800]];
  for (const [width,height] of widths) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => document.fonts.ready);
    const bounds = await clock.evaluate(control => {
      const rect = e => e.getBoundingClientRect();
      const elements = [...document.querySelectorAll('.settings-gear,#hud-calendar,.hud-resource,.hud-level')];
      const clipped = Array.from(document.querySelectorAll(
        '#hud-calendar,.clock-face,.hud-resource > span,.hpbar b,.hud-level > span,.hud-level-progress i'
      )).filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim());
      const level = document.querySelector('.hud-level.points-available');
      const label = document.createRange();
      label.selectNodeContents(level.firstElementChild);
      const plus = getComputedStyle(level,'::after');
      const plusLeft = rect(level).right - parseFloat(plus.right) - parseFloat(plus.width);
      if (!(rect(label).right <= plusLeft)) clipped.push('XP label under point badge');
      return {height:rect(document.querySelector('#top')).height, touch:rect(control).height,
        ordered:elements.length === 6 && elements.every((e,i) => rect(e).width > 0 &&
          (!i || rect(elements[i-1]).right <= rect(e).left) && rect(e).right <= innerWidth),clipped};
    });
    assert.ok(bounds.height <= 37 && bounds.touch >= 44 && bounds.ordered, JSON.stringify(bounds));
    assert.deepEqual(bounds.clipped, [], 'Visible meters and clock at ' + width);
    await checkpoint(ctx, 'clock-' + width);
    await use(clock);
    await panel.waitFor();
    assert.equal(await map.count(), 0);
    assert.equal(await panel.locator('.almanac-seasons .calendar-paint').count(), 4);
    assert.equal(await panel.locator('[data-day]').count(), 10);
    assert.deepEqual(await panel.locator('[data-day]:has(i)').allTextContents(), ['2','5','8']);
    assert.match(await panel.locator('[data-day="2"]').getAttribute('aria-label'), /tournament/);
    assert.match(await panel.locator('.almanac-line').innerText(), /Tournament/);
    assert.match(await panel.locator('.almanac-hours').innerText(), /Sunrise.*AM.*Sunset.*PM/);
    assert.match(await panel.locator('.almanac-moment').innerText(), /12:00 PM · Daylight/);
    assert.equal(await panel.locator('.almanac-notes').isVisible(),false);
    const box=await panel.boundingBox();
    assert.ok(box.width<width-8 && box.height<height-8 && box.x>=0 && box.y>=0 &&
      box.width+box.x<=width && box.height+box.y<=height, JSON.stringify(box));
    assert.ok(await panel.evaluate(p => {
      const area = p.querySelector('.menu-ui-content');
      return area.scrollWidth <= area.clientWidth + 1 &&
        [...p.querySelectorAll('button')].every(b => b.hidden || !b.clientWidth ||
          (b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().width >= 44));
    }), 'Almanac touch targets and width at ' + width);
    await checkpoint(ctx, 'almanac-' + width);
    const slider=panel.getByRole('slider',{name:'Preview time'});
    const pos={position:{x:15,y:22}};
    if(profile.startsWith('phone')) await slider.tap(pos);
    else await slider.click(pos);
    await panel.locator('.almanac-moment').filter({hasText:/Night · Preview/}).waitFor({timeout:5000});
    assert.equal(await clock.innerText(),'12:00 PM');
    if (width===390) {
      const chosen=await slider.inputValue();
      await page.setViewportSize({width:844,height:390});
      await page.waitForFunction(()=>document.querySelector('.almanac-days').getBoundingClientRect().height<60);
      assert.equal(await slider.inputValue(),chosen,'rotation preserves the selected time');
      assert.match(await panel.locator('.almanac-moment').innerText(),/Night · Preview$/);
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>document.querySelector('.almanac-days').getBoundingClientRect().height>=88);
      assert.equal(await slider.inputValue(),chosen);
    }
    await use(button('Today'));
    await panel.locator('.almanac-moment').filter({hasText:'12:00 PM · Daylight'}).waitFor();
    assert.equal(await slider.inputValue(),'720');
    await use(button('Details'));
    await panel.locator('.almanac-notes').waitFor();
    assert.match(await panel.locator('.almanac-marked').innerText(), /Marked tournament.*Tallyport.*Until dusk today/);
    assert.match(await panel.innerText(), /Sunrise[\s\S]*Sunset[\s\S]*Local forecast[\s\S]*Sleep/i);
    const track=await panel.locator('.almanac-progress').evaluate(bar=>({
      fill:parseFloat(bar.style.getPropertyValue('--elapsed')),
      marker:parseFloat(getComputedStyle(bar,'::after').height)>bar.getBoundingClientRect().height
    }));
    assert.ok(track.fill>=45 && track.fill<45.1 && track.marker,JSON.stringify(track));
    // The night checkpoint also captures Details. Limit the supplemental
    // daytime shots to the two phone orientations within the 8 MiB lease.
    if (width===390 || width===844) await checkpoint(ctx, 'almanac-details-' + width);
    await use(button('Spring'));
    await panel.locator('.almanac-choice').filter({hasText:'Spring · Day 1'}).waitFor();
    await use(panel.locator('[data-day="2"]'));
    await panel.locator('.almanac-choice').filter({hasText:'Spring · Day 2'}).waitFor();
    assert.match(await panel.locator('.almanac-fishing').innerText(), /Herring run/);
    await use(button('Today'));
    await panel.locator('.almanac-choice').filter({hasText:'Autumn · Day 5 · Today'}).waitFor();
    await close(panel);
  }
  assert.equal(await page.evaluate(() => __bw.A.worlds[0].calendar.elapsedMs), before);
  await use('#minimap');
  await map.waitFor();
  assert.equal(await page.locator('.calendar-details,.almanac').count(), 0);
  await close(map);
  if(profile.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  await setDay(39.9);
  await page.evaluate(() => __bw.HOST.calendarPause(false));
  await clock.locator('time').filter({hasText:'9:36 PM'}).waitFor();
  const night=await street(39);
  assert.ok(night.outside<noon.outside/2,JSON.stringify({noon,night}));
  assert.equal(night.blockers,0);
  assert.equal(night.staff,noon.staff);
  await checkpoint(ctx,'street-night');
  if(profile.startsWith('phone'))await page.setViewportSize({width:844,height:390});
  await use(clock);
  await use(button('Details'));
  await panel.locator('.almanac-date').filter({hasText:'Winter · Day 10'}).waitFor();
  await checkpoint(ctx, 'night');
  await setDay(40 - 0.0002);
  await panel.locator('.almanac-date').filter({hasText:'Spring · Day 1 of 10 · Year 2'}).waitFor();
  assert.equal(await panel.locator('[aria-current="date"]').getAttribute('data-day'), '1');
  await close(panel);
  assert.match(await clock.getAttribute('aria-label'), /12:00 AM/);
  await page.evaluate(() => {
    const {x,y} = Scene.debug().world.surfaceEntrances.get(1);
    Scene.hop(x+1,y+1);
  });
  await page.waitForFunction(() => Scene.viewSettled());
  await page.keyboard.down('ArrowUp');
  try { await page.waitForFunction(() => Scene.inDungeonMap(),undefined,{timeout:8000}); }
  finally { await page.keyboard.up('ArrowUp'); }
  await use(clock);
  await panel.waitFor();
  await close(panel);
  await use('#minimap');
  await page.locator('[data-menu-page="dungeon.map"]').waitFor();
  assert.equal(await page.locator('.calendar-details,.almanac').count(), 0);
}
module.exports = {name:'almanac', localOnly:true, run, timeout:120000};
