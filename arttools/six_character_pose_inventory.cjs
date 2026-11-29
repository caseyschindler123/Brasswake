/* Enumerate the exact packed body frames that need six-character fittings. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const game = path.resolve(__dirname, '../game');
const context = vm.createContext({ ArtData: {}, atob });
for (const name of ['artpainted.js', 'artpaintedtwo.js', 'artpaintedcuts.js']) {
  const file = path.join(game, 'src', name);
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
}
const art = context.ArtData.twoBodyMovement;
const rig = context.ArtData.painted;
const headings = art.heading;
const authored = ['S', 'SE', 'E', 'NE', 'N'];
const reflected = { NW: 'NE', W: 'E', SW: 'SE' };
const styles = { man: ['shoulder', 'short', 'shaggy'], woman: ['long', 'ponytail', 'braid'] };
const actionStates = ['swing', 'swingtwo', 'thrust', 'thrusttwo', 'cast', 'bow', 'crossbow', 'book', 'block', 'hit', 'fall'];
const poses = [];
const assets = new Map();

function add(actor, style, outfit, state, heading, phase, flipped, raw, registration) {
  assert(raw, 'Missing pose: ' + [actor, style, outfit, state, heading, phase].join('/'));
  const { file, r, m, offset, crown, palms, soles } = raw;
  assert(file && r?.length === 4 && m?.length === 4, 'Incomplete atlas entry for ' + file);
  const asset = [file, ...r].join(':');
  if (!assets.has(asset)) assets.set(asset, { file, color: r, mask: m, offset, crown, palms, soles });
  poses.push({ actor, style, outfit, state, heading, phase, flipped, asset, registration });
}

for (const [actor, currentStyles] of Object.entries(styles)) {
  const body = actor === 'woman' ? 1 : 0;
  for (const style of currentStyles) {
    const base = style === 'shaggy' ? 'short' : style === 'braid' ? 'ponytail' : style;
    const cut = art.cuts[base];
    for (const outfit of Object.keys(art.banks)) {
      for (const heading of headings) {
        for (const state of ['walk', 'run']) {
          const phases = art.frames[[actor, state, heading].join('/')];
          assert.equal(phases.length, 8);
          phases.forEach(([index, flipped], phase) => add(actor, style, outfit, state, heading, phase,
            flipped, cut?.banks[outfit]?.[index] || art.banks[outfit][index]));
        }
        for (const state of ['idle', 'sit']) {
          const index = body * 64 + authored.indexOf(reflected[heading] || heading);
          const raw = cut?.static[outfit]?.[state]?.[index] || art.static[outfit][state][index];
          add(actor, style, outfit, state, heading, 0, Boolean(reflected[heading]), raw);
        }
      }
      add(actor, style, outfit, 'doll', 'doll', 0, false, cut?.dolls[outfit] || art.dolls[outfit][body]);
    }
    for (const state of actionStates) {
      const slots = cut?.actions?.[state];
      assert(slots, 'Missing action bank for ' + style + '/' + state);
      for (let direction = 0; direction < headings.length; direction++) {
        // Authored action paintings retain the rotation and head/hand sockets
        // of the first fitted body profile. The runtime uses that same rig.
        const original = rig.combos[1 + body * 15].states[state].frames[
          rig.sourceDirections.indexOf(direction)
        ];
        for (let phase = 0; phase < 12; phase++) {
          const raw = slots[direction * 12 + phase];
          const frame = original[phase % original.length];
          const registration = { head: frame.head, angle: frame.angle,
            collar: frame.sockets.collar?.p, palms: [frame.sockets.rightPalm?.p, frame.sockets.leftPalm?.p] };
          assert(registration.head?.every(Number.isFinite) && Number.isFinite(registration.angle));
          add(actor, style, 'base action', state, headings[direction], phase, Boolean(frame.mirror), raw, registration);
        }
      }
    }
  }
}

const output = process.argv[2];
assert(output, 'Usage: node arttools/six_character_pose_inventory.cjs OUTPUT.json');
const packet = { sourceScale: art.scale, sourceOrigin: art.origin, delays: art.delays,
  poses, assets: Object.fromEntries(assets) };
fs.writeFileSync(output, JSON.stringify(packet, null, 2) + '\n');
console.log(poses.length + ' rendered pose entries and ' + assets.size + ' distinct atlas cells');
