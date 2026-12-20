'use strict';

const {mkdirSync, readFileSync} = require('node:fs');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const {chromium, webkit} = require('playwright');

const game = path.resolve(__dirname, '..');
const source = path.join(game, 'src', 'character_field.js');
const candidate = readFileSync(source, 'utf8');
// An optional exact revision supplies the original renderer for measurements.
const base = process.argv[2];
const original = base && base !== '-' && execFileSync('git', ['show', base + ':game/src/character_field.js'],
  {cwd: game, encoding: 'utf8'});
const captureDir = process.env.BW_CHARACTER_RASTER_CAPTURES;
const engine = process.argv[3] === 'webkit' ? webkit : chromium;

async function main() {
  const browser = await engine.launch();
  try {
    for (const viewport of [{width: 390, height: 720}, {width: 1280, height: 800}]) {
      const page = await browser.newPage({viewport});
      await page.route('http://character.test/**', async route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/') return route.fulfill({contentType: 'text/html', body: '<!doctype html>'});
        if (!url.pathname.startsWith('/art/characters/')) return route.abort();
        return route.fulfill({path: path.join(game, url.pathname)});
      });
      await page.goto('http://character.test/');
      for (const name of ['character_data', 'character_bank', 'character_sources', 'painted_gear',
        'painted_character_view', 'character_roster', 'character_identity', 'character_armed']) {
        await page.addScriptTag({path: path.join(game, 'src', name + '.js')});
      }
      const result = await page.evaluate(async ({candidate, original, capture}) => {
        function assert(condition, message) {
          if (!condition) throw Error(message);
        }
        function renderer(code) {
          let compositions = 0;
          const identity = {...CharacterIdentity, apply(...args) {
            compositions++;
            return CharacterIdentity.apply(...args);
          }};
          const api = new Function('CharacterIdentity', code + '\nreturn CharacterField;')(identity);
          return {...api, count: () => compositions};
        }
        function rgba(canvas) {
          return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        }
        function compare(actual, expected, label) {
          assert(actual && expected, label + ' missing frame');
          assert(actual.width === expected.width && actual.height === expected.height, label + ' dimensions');
          const keys = Object.keys(actual).sort();
          assert(keys.join() === Object.keys(expected).sort().join(), label + ' metadata fields');
          for (const key of keys) {
            assert(JSON.stringify(actual[key]) === JSON.stringify(expected[key]), label + ' metadata ' + key);
          }
          const a = rgba(actual), b = rgba(expected);
          assert(a.every((value, i) => value === b[i]), label + ' RGBA');
        }
        async function frame(api, actor, pose, npc) {
          for (let pass = 0; pass < 12; pass++) {
            const canvas = api.frame(actor, pose, npc);
            if (canvas || !CharacterBank.status().pending) return canvas;
            await CharacterBank.wait();
          }
          throw Error('Asset load did not settle');
        }

        const appearances = [
          [{combo: 1, hairstyle: 'shaggy', cloth: '#53605b'}],
          [{combo: 7, hairstyle: 'braid', hc: ['#3c1608', '#c4602c'], gear: {armor: 'armor-chain', cloak: 'cloak-wool'}}],
          [{combo: 6, gear: {armor: 'armor-tunic', cloak: 'cloak-royal', head: 'wool-cap'}}],
          [{combo: 1, gear: {armor: 'armor-knight'}}],
          [{combo: 6}, {name: 'Tamsin'}],
          [{combo: 1, gear: {weapon: 'w1', shield: 'shield-wooden'}}],
        ];
        const api = renderer(candidate);
        const baseline = original && renderer(original);
        if (capture) {
          document.body.style.cssText = 'background:#27313a;display:grid;grid-template-columns:repeat(4,1fr);gap:8px';
        }
        let compared = 0, eligiblePairs = 0, reuse = 0;
        for (const [actor, npc] of appearances) {
          for (const row of [0, 5]) {
            const count = row === 0 ? 12 : 14;
            for (let source = 0; source < 8; source++) {
              for (const step of [1, 4, count - 1]) {
                const pose = {row, source, frame: 3, progress: (step + .21) / count};
                const other = {...pose, frame: 4, progress: (step + .83) / count};
                const first = await frame(api, actor, pose, npc);
                const before = api.count();
                const second = await frame(api, actor, other, npc);
                // A fresh renderer cannot use a donor even when no base was supplied.
                const expected = await frame(baseline || renderer(candidate), actor, other, npc);
                const reference = await frame(baseline || renderer(candidate), actor, pose, npc);
                compare(second, expected, JSON.stringify([actor, other, npc]));
                compare(first, reference, JSON.stringify([actor, pose, npc]));
                assert(first !== second && first.gaitFrame === 3 && second.gaitFrame === 4, 'pose identity');
                assert(first.anchor !== second.anchor && first.feet !== second.feet, 'pose arrays alias');
                if (capture && (actor === appearances[0][0] || actor === appearances[1][0]) &&
                  source % 2 === 0 && step === 4) document.body.append(second);
                if (!actor.gear?.weapon) {
                  eligiblePairs++;
                  if (api.count() === before) reuse++;
                } else assert(second.weaponPose, 'armed control did not use the armed renderer');
                compared += 2;
              }
            }
          }
        }
        assert(reuse > eligiblePairs / 2, 'missing composition savings');

        // Pending identity retains valid cloth for retry without caching a composed frame.
        const pending = renderer(candidate);
        const apply = CharacterIdentity.apply;
        const pose = {source: 1, row: 0, frame: 0};
        const [actor] = appearances[0];
        CharacterIdentity.apply = () => false;
        try {
          assert(await frame(pending, actor, pose) === null, 'unresolved frame');
          const stats = pending.stats();
          assert(stats.frames === 0 && stats.bytes === 0, 'unresolved frame entered the frame cache');
          assert(stats.materials === 1 && stats.assetBytes > 0, 'valid cloth did not stay cached for retry');
        } finally {
          CharacterIdentity.apply = apply;
        }
        assert(await frame(pending, actor, pose), 'retry after identity becomes available');

        // Force FIFO eviction using distinct logical poses of the same already-loaded raster.
        const first = await frame(pending, actor, pose);
        for (let k = 1; k <= 800; k++) {
          assert(pending.frame(actor, {...pose, frame: k, progress: 0}), 'eviction frame');
        }
        const stats = pending.stats();
        assert(stats.frames <= stats.limit && stats.bytes <= stats.budgetBytes, 'frame budget');
        assert(stats.materials <= stats.materialLimit && stats.assetBytes <= stats.assetLimit, 'material budget');
        const reloaded = pending.frame(actor, pose);
        assert(reloaded !== first, 'old pose stayed cached');
        compare(reloaded, first, 'evicted pose');
        await frame(pending, actor, {...pose, source: 2});
        for (let k = 1; k <= 800; k++) {
          assert(pending.frame(actor, {...pose, source: 2, frame: k, progress: 0}), 'other raster');
        }
        const beforeRecompose = pending.count();
        compare(pending.frame(actor, pose), first, 'evicted raster');
        assert(pending.count() === beforeRecompose + 1, 'raster survived after all its frames were evicted');

        const measure = async code => {
          const sample = renderer(code);
          const sequence = [];
          for (const row of [0, 5]) for (let source = 0; source < 8; source++) {
            for (let frame = 0; frame < 24; frame++) sequence.push({row, source, frame});
          }
          const run = async () => {
            const start = performance.now();
            for (const pose of sequence) assert(await frame(sample, actor, pose), 'benchmark frame');
            return Math.round(performance.now() - start);
          };
          const coldMs = await run(), coldCompositions = sample.count();
          const warmMs = await run();
          return {coldMs, warmMs, coldCompositions, warmCompositions: sample.count() - coldCompositions,
            ...sample.stats()};
        };
        const before = original && await measure(original);
        const after = await measure(candidate);
        if (before) {
          assert(after.coldCompositions < before.coldCompositions, 'benchmark composition count');
          assert(after.bytes === before.bytes && after.frames === before.frames, 'benchmark retained frames');
        }
        assert(after.warmCompositions === 0, 'warm cache recomposed frames');
        return {compared, eligiblePairs, reuse, before, after};
      }, {candidate, original, capture: Boolean(captureDir)});
      if (captureDir) {
        mkdirSync(captureDir, {recursive: true});
        await page.screenshot({path: path.join(captureDir, `${engine.name()}-${viewport.width}x${viewport.height}.png`)});
      }
      console.log(JSON.stringify({browser: engine.name(), viewport, ...result}));
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
