const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const House = require('../src/casino');
const Wheel = require('../src/menu_roulette_wheel');

function fixture({ reduced = false } = {}) {
  let pending = new Map(), frameId = 0;
  const doc = {
    defaultView: {
      matchMedia: () => ({ matches: reduced }),
      requestAnimationFrame(callback) {
        pending.set(++frameId, callback);
        return frameId;
      },
      cancelAnimationFrame(id) { pending.delete(id); }
    },
    createElementNS: (_namespace, tag) => node(tag)
  };
  function node(tag) {
    return {
      tag, ownerDocument: doc, attrs: {}, children: [],
      setAttribute(k, v) { this.attrs[k] = String(v); },
      append(child) { child.parent = this; this.children.push(child); },
      remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); }
    };
  }
  const slot = node('div');
  const wheel = Wheel.mount(slot);
  const center = slot.children[0].children[1];
  const [rotor, ball] = center.children.slice(-2);
  const pockets = rotor.children.filter(node => 'data-roulette-pocket' in node.attrs);
  function frame(time) {
    const batch = pending;
    pending = new Map();
    for (const callback of batch.values()) callback(time);
  }
  return { slot, wheel, rotor, ball, pockets, frame, pending: () => pending.size };
}

function angle(node) { return Number(node.attrs.transform.slice(7, -1)); }
function position(node) { return node.attrs.transform.slice(10, -1).split(' ').map(Number); }

test('all 37 single-zero pockets use House colors and place the ball at the exact settled number', () => {
  const { wheel, rotor, ball, pockets, frame } = fixture();
  assert.equal(ball.attrs.visibility, 'hidden');
  const seen = pockets.map(node => Number(node.attrs['data-roulette-pocket']));
  assert.deepEqual(seen.slice(0, 5), [0, 32, 15, 19, 4]);
  assert.deepEqual([...seen].sort((a, b) => a - b), Array.from({ length: 37 }, (_, index) => index));
  for (const [i, pocket] of seen.entries()) {
    const spinId = i + 1;
    let finishes = 0;
    wheel.update({ spinId, pocket, animate: true, onFinish: () => finishes++ });
    frame(0);
    frame(3300);
    const radians = (angle(rotor) + i * 360 / 37) * Math.PI / 180;
    const [x, y] = position(ball);
    assert.ok(Math.abs(x - Math.sin(radians) * 127) < 1e-8);
    assert.ok(Math.abs(y + Math.cos(radians) * 127) < 1e-8);
    assert.deepEqual(pockets.filter(node => node.children[2].attrs.visibility === 'visible'), [pockets[i]]);
    assert.equal(pockets[i].children[1].textContent, String(pocket));
    assert.equal(pockets[i].children[0].attrs.fill,
      { green: '#176341', red: '#912e2c', black: '#221e1e' }[House.rouletteColor(pocket)]);
    assert.equal(finishes, 1);
  }
});

test('duplicate updates keep a spin, suspension pauses it, and disposal cancels the next one', () => {
  const { wheel, frame, pending, slot, rotor, ball } = fixture();
  let finishes = 0;
  const settled = { spinId: 1, pocket: 15, animate: true, onFinish: () => finishes++ };
  wheel.update(settled);
  frame(0);
  frame(110);
  assert.ok(angle(rotor) > 0);
  assert.ok(position(ball)[0] < 0);
  wheel.suspend();
  assert.equal(pending(), 0);
  wheel.update(settled);
  wheel.resume();
  frame(10000);
  assert.equal(finishes, 0);
  frame(13300);
  assert.equal(finishes, 1);
  wheel.update(settled);
  assert.equal(pending(), 0);
  wheel.update({ ...settled, spinId: 2 });
  assert.equal(pending(), 1);
  wheel.dispose();
  frame(14000);
  assert.equal(finishes, 1);
  assert.equal(slot.children.length, 0);
});

test('reopening displays the saved result immediately and reduced motion completes a new spin once', () => {
  const { wheel, pending, pockets, ball } = fixture({ reduced: true });
  let finishes = 0;
  const onFinish = () => finishes++;
  wheel.update({ spinId: 4, pocket: 36, animate: false, onFinish });
  assert.equal(finishes, 0);
  wheel.update({ spinId: 5, pocket: 0, animate: true, onFinish });
  wheel.update({ spinId: 5, pocket: 0, animate: true, onFinish });
  assert.equal(finishes, 1);
  assert.equal(pending(), 0);
  assert.equal(pockets[0].children[2].attrs.visibility, 'visible');
  wheel.update({ spinId: null, pocket: null });
  assert.equal(ball.attrs.visibility, 'hidden');
  assert.equal(pockets[0].children[2].attrs.visibility, 'hidden');
});

test('the package loads House, the wheel, and then the workspace owner', () => {
  const build = fs.readFileSync(require.resolve('../build'), 'utf8');
  const ids = ["'casino.js'", "'menu_roulette_wheel.js'", "'menu_activity_games.js'"];
  let previous = -1;
  for (const id of ids) {
    const index = build.indexOf(id);
    assert.ok(index > previous);
    assert.equal(build.lastIndexOf(id), index);
    previous = index;
  }
  assert.ok(build.indexOf("r('menu_roulette.css')") > build.indexOf("r('menu_components.css')"));
});

test('felt CSS allocates complete number grids and keeps the three chips at touch size', () => {
  const css = fs.readFileSync(require.resolve('../src/menu_roulette.css'), 'utf8');
  const numberColumns = [...css.matchAll(/\.roulette-numbers\s*\{[^}]*grid-template-columns:\s*repeat\((\d+), minmax\(44px, 1fr\)\)/g)]
    .map(match => Number(match[1]));
  assert.deepEqual(numberColumns, [7, 4, 13]);
  assert.equal((numberColumns[0] - 1) * 6, 36);
  assert.equal((numberColumns[2] - 1) * 3, 36);
  assert.match(css, /\.roulette-chips\s*\{[^}]*grid-template-columns:\s*repeat\(3, 44px\)/);
  assert.match(css, /\.roulette-table \.roulette-chip\s*\{[^}]*inline-size:\s*44px;[^}]*block-size:\s*44px/);
  assert.match(css, /"wheel status" 1fr "wheel chips" auto "felt felt" auto/);
  assert.match(css, /"wheel felt" auto "status felt" auto "chips felt"/);
  assert.doesNotMatch(css, /\[data-roulette-bet\^="dozen:"\][^}]*span 2/);
});
