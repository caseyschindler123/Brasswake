const { test, expect } = require('@playwright/test');
const { screenshot } = require('./flow');
const {openRequiredBasic}=require('./dungeon-helper');
async function dismissCoach(frame) { const b = frame.locator('[data-a=coachok]'); if (await b.isVisible()) await b.click(); }

async function fixture(page) {
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  const f = page.frames().find(f => f.url().includes('visual_test=1'));
  await f.evaluate(() => Scene.pause());
  return f;
}

test('all 56 music files decode with valid loops and audible finite samples', async ({ page }) => {
  test.setTimeout(180000);
  const f = await fixture(page);
  const result = await f.evaluate(async () => {
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const AC = Offline || window.AudioContext || window.webkitAudioContext;
    if (!AC) return { available: false, count: Object.keys(Sound.MUSIC).length };
    const ctx = Offline ? new AC(2, 1, 44100) : new AC({ sampleRate: 44100 }), rows = [];
    for (const [id, meta] of Object.entries(Sound.MUSIC)) {
      const cue = id === 'm_victory' || id === 'm_death';
      const response = await fetch('art/mu/' + id + (cue ? '.wav' : '.mp3'));
      if (!response.ok) throw Error(id + ': HTTP ' + response.status);
      const b = await ctx.decodeAudioData(await response.arrayBuffer());
      if (meta.loop !== false && b.duration < meta.b) throw Error(id + ': invalid loop end ' + b.duration + ' < ' + meta.b);
      // PCM cues retain exact frames on every decoder; metadata is rounded to microseconds.
      if (meta.loop === false && Math.abs(b.duration - meta.b) > (cue ? 1 / b.sampleRate : .08)) throw Error(id + ': cue duration ' + b.duration + ' disagrees with ' + meta.b);
      if (meta.loop !== false && b.duration - meta.b < .85) throw Error(id + ': missing decoder safety tail');
      let energy = 0, peak = 0;
      for (let c = 0; c < b.numberOfChannels; c++) {
        const d = b.getChannelData(c);
        for (let k = 0; k < d.length; k += 127) { if (!Number.isFinite(d[k])) throw Error(id + ': non-finite sample'); energy += d[k] * d[k]; peak = Math.max(peak, Math.abs(d[k])); }
      }
      if (!(energy > .01 && peak < 1)) throw Error(id + ': silence or clipping: ' + energy + ', ' + peak);
      rows.push({ id, duration: b.duration, peak });
    }
    if (ctx.close) await ctx.close();
    return { available: true, count: rows.length, rows };
  });
  expect(result.count).toBe(56);
  if (!result.available) {
    expect(await f.evaluate(() => !!(window.AudioContext || window.webkitAudioContext))).toBe(false);
  } else expect(result.rows.every(r => r.peak > 0 && r.peak < 1)).toBe(true);
});

test('scene contexts distinguish towns, wilderness, dungeons and indoor venue music', async ({ page }) => {
  const f = await fixture(page);
  const result = await f.evaluate(() => {
    const towns = [], wild = [], dungeons = [];
    for (let r = 1; r <= 8; r++) {
      const t = Scene.towns()[r]; Scene.load([t[0], t[1] + 3], r);
      towns.push(Sound.trackFor(Scene.musicContext()));
      const m = Scene.debug().map;
      const i = m.reg.findIndex((region, k) => region === r && m.seen[k] && !m.solid[k] && m.t[k] !== 4 && !m.occ.has(k)
        && !Geography.inTown(k % m.w, Math.floor(k / m.w), 4)
        && !Scene.districts().some(d => k % m.w >= d.box[0] && k % m.w <= d.box[2]
          && Math.floor(k / m.w) >= d.box[1] && Math.floor(k / m.w) <= d.box[3]));
      if (i < 0) throw Error('No wilderness fixture for ' + r);
      Scene.warp(i % m.w, Math.floor(i / m.w)); wild.push(Sound.trackFor(Scene.musicContext()));
      Scene.load([t[0], t[1] + 3], r);
      const e = Scene.find(e => e.kind === 'stairs' && e.r === r); __bw.setCE(e); __bw.START.dungeon();
      dungeons.push(Sound.trackFor(Scene.musicContext()));
    }
    const t = Scene.towns()[1]; Scene.load([t[0], t[1] + 3], 1);
    const room = Scene.debug().map.blds.find(b => b.enter && b.slot === 'tavern');
    Scene.load([room.x + room.room.door, room.y + room.h - 2], 1); const tavern = Sound.trackFor(Scene.musicContext());
    Scene.enterHall(1, []); const dojo = Sound.trackFor(Scene.musicContext()); Scene.pause();
    return { towns, wild, dungeons, tavern, dojo };
  });
  expect(new Set(result.towns).size).toBe(8); expect(new Set(result.dungeons).size).toBe(8);
  expect(result.wild).toEqual(['m_wild_coast', 'm_wild_coast', 'm_wild_fields', 'm_wild_fields', 'm_wild_stone', 'm_wild_stone', 'm_wild_north', 'm_wild_north']);
  expect(result.tavern).toBe('m_tavern'); expect(result.dojo).toBe('m_dojo');
});

test('a gesture starts actual music, contexts crossfade, and music mute persists', async ({ page }, info) => {
  test.setTimeout(120000);
  let f = await fixture(page);
  const settings = () => f.locator('#registered-menu [data-menu-page="settings"]:visible');
  const openSettings = () => f.getByRole('button', {name:'Settings', exact:true}).click();
  const closeSettings = () => settings().getByRole('button', {name:'Close', exact:true}).click();
  await openSettings();
  await dismissCoach(f);
  const musicEnabled = () => settings().getByRole('checkbox', {name:'Music', exact:true});
  const effectsEnabled = () => settings().getByRole('checkbox', {name:'Effects', exact:true});
  await expect(musicEnabled()).toBeChecked();
  const available = await f.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
  if (available) {
    await f.waitForFunction(() => Sound.playing() === 'm_tallyport', null, { timeout: 20000 });
    await closeSettings();
    await f.evaluate(() => { Scene.enterHall(1, []); Scene.pause(); });
    await f.waitForFunction(() => Sound.playing() === 'm_dojo', null, { timeout: 20000 });
    await f.evaluate(() => {
      const t = Scene.towns()[1]; Scene.load([t[0], t[1] + 3], 1); Scene.pause();
    });
    await f.waitForFunction(() => Sound.playing() === 'm_tallyport', null, { timeout: 20000 });
    await f.evaluate(() => {
      const room = Scene.debug().map.blds.find(b => b.enter && b.slot === 'tavern');
      Scene.load([room.x + room.room.door, room.y + room.h - 2], 1); Scene.pause();
    });
    await f.waitForFunction(() => Sound.playing() === 'm_tavern', null, { timeout: 20000 });
    await f.evaluate(() => { const t = Scene.towns()[1]; Scene.load([t[0], t[1] + 3], 1); Scene.pause(); });
    await f.waitForFunction(() => Sound.playing() === 'm_tallyport', null, { timeout: 20000 });
    await f.locator('#nav').getByRole('button', {name:'Character', exact:true}).click();
    await f.locator('#registered-menu [data-menu-page]:visible').getByRole('button', {name:'Close', exact:true}).click();
    const crossing = await f.evaluate(() => {
      const t = Scene.towns()[2]; Scene.load([t[0], t[1] + 3], 2); Scene.pause();
      return { location: Sound.trackFor(Scene.musicContext()), playing: Sound.playing() };
    });
    expect(crossing).toEqual({ location: 'm_brackwater', playing: 'm_tallyport' });
    await f.waitForFunction(() => Sound.playing() === 'm_brackwater', null, { timeout: 20000 });
    const dealer = await f.evaluate(() => {
      const e = Scene.ents().find(e => e.kind==='casino' && e.r===2 && e.station==='poker');
      if (!e) throw Error('Missing Brackwater poker dealer');
      const {map,movementClear} = Scene.debug();
      const at = [[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy]) => [e.x+dx,e.y+dy])
        .find(([x,y]) => !map.solid[y*map.w+x] && !map.occ.has(y*map.w+x) &&
          movementClear(x,y,e.x,e.y));
      if (!at) throw Error('No clear approach to the Brackwater poker dealer');
      Scene.resume();
      Scene.hop(...at);
      return e.name;
    });
    const contact = f.locator('#world-contact');
    await expect(contact).toHaveAccessibleName(dealer);
    await contact.click();
    const games = f.locator('#registered-menu [data-menu-page="games.directory"]:visible:not([inert])');
    await expect(games.locator('[data-menu-action="games.directoryPoker"]')).toBeVisible();
    await f.waitForFunction(() => Sound.playing() === 'm_cards', null, { timeout: 20000 });
    expect(await f.evaluate(() => Sound.status())).toMatchObject({ wanted: 'm_cards', playing: 'm_cards', pending: null });
    await games.getByRole('button', {name:'Close', exact:true}).click();
    await f.waitForFunction(() => Sound.playing() === 'm_brackwater', null, { timeout: 20000 });
    const beginMusicFight = async boss => {
      if(boss)await require('./legacy-examiner').legacyExaminer(f,2);
      const actionId = await f.evaluate(boss => {
         const { map } = Scene.debug(), e = Scene.find(e => e.kind === (boss ? 'boss' : 'mon') && e.r === 2 && !e.dead && !e.dying);
        if (!e) throw Error('Missing music combat target');
        const at = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [e.x + dx, e.y + dy])
          .find(([x, y]) => !map.solid[y * map.w + x] && !map.occ.has(y * map.w + x) && map.t[y * map.w + x] !== 4);
        if (!at) throw Error('No clear music combat approach');
        Scene.hop(...at);
        if (boss) {
          SliceTrials.sponsor(__bw.S, 'varrick');
          __bw.setCE(e); __bw.START.boss();
        }
        else __bw.HOST.interact(e);
        const action = __bw.Combat.snapshot().actions.find(a => a.id.startsWith('basic.') && a.ready);
        if (!action) throw Error('Music fixture did not find a ready live action');
        return action.id;
      }, boss);
      expect(actionId).toMatch(/^basic\./);
      await openRequiredBasic(f,f.locator(`#combat-bar [data-id="${actionId}"]`));
      const state=await f.evaluate(()=>({live:__bw.F.live,action:__bw.F.actionId,boss:!!__bw.F.boss}));
      expect(state).toEqual({live:true,action:actionId,boss});
    };
    const combat = f.locator('#registered-menu [data-menu-page="combat"]:visible:not([inert])');
    const closeCombat = () => combat.getByRole('button',{name:'Close',exact:true}).click();
    await beginMusicFight(false);
    await f.waitForFunction(()=>{
      const area=Sound.trackFor({ ...Scene.musicContext(), ...__bw.HOST.calendar() });
      return area && Sound.playing()===area && Sound.status().wanted===area;
    },null,{timeout:20000});
    await closeCombat();
    await beginMusicFight(true);
    await f.waitForFunction(() => Sound.playing() === 'm_examiner', null, { timeout: 20000 });
    expect(await f.evaluate(() => Sound.status().cached.length)).toBeLessThanOrEqual(2);
    await closeCombat();
    await f.evaluate(() => { Sound.setFx(false); Sound.sfx('win'); });
    await f.waitForFunction(() => Sound.playing() === 'm_victory', null, { timeout: 20000 });
    await f.waitForFunction(() => Sound.playing() === Sound.trackFor({ ...Scene.musicContext(), ...__bw.HOST.calendar() }), null, { timeout: 20000 });
    await f.evaluate(() => Sound.sfx('death'));
    await f.waitForFunction(() => Sound.playing() === 'm_death', null, { timeout: 20000 });
    await f.evaluate(() => Sound.setFx(true));
    await openSettings();
  } else expect(await f.evaluate(() => Sound.state())).toBe('none');
  await dismissCoach(f);
  await musicEnabled().uncheck();
  await expect(musicEnabled()).not.toBeChecked();
  await expect(effectsEnabled()).toBeChecked();
  expect(await f.evaluate(() => Sound.playing())).toBe(null);
  await screenshot(page, info, 'soundtrack-settings');
  await page.waitForLoadState('networkidle');
  await page.reload(); await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  f = page.frames().find(f => f.url().includes('visual_test=1'));
  expect(await f.evaluate(() => Sound.pref().mu)).toBe(0);
});
