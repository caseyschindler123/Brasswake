const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const scene = readFileSync(require.resolve('../src/scene_b'), 'utf8');
function section(start, end) {
  const first = scene.indexOf(start);
  const last = scene.indexOf(end, first);
  assert(first >= 0 && last > first);
  return scene.slice(first, last);
}

function canvas(commands, layer) {
  return new Proxy({}, {
    get(_, key) {
      if (key === 'createRadialGradient') return (...args) => {
        commands.push([layer, key, ...args]);
        return {addColorStop: (...stop) => commands.push([layer, 'stop', ...stop])};
      };
      if (key === 'drawImage') return (image, ...args) => commands.push([layer, key, image.id, ...args]);
      return (...args) => commands.push([layer, key, ...args]);
    },
    set(_, key, value) {
      commands.push([layer, key, typeof value === 'object' ? 'gradient' : value]);
      return true;
    },
  });
}

test('lighting preserves projected positions, flicker, blending and order with fewer projections', t => {
  const body = section('    if (amb > .03)', '    if (fade > 0)');
  // The original projection schedule, with the same gradient and blend commands.
  const baseline = body.slice(0, body.indexOf('      const projectedLights')) + `
    const lights = map.lights.filter(l => {
      const [x,y] = sceneGroundPoint(l.x,l.y);
      return x > -60 && y > -60 && x < vw + 60 && y < vh + 60;
    }).concat(vl);
    hole(...tallyEffectPoint(P.fx,P.fy,4,ox0,oy0),58,.92);
    for (const l of lights) {
      hole(...sceneGroundPoint(l.x,l.y),l.r * (l.fl ? 1 + Math.sin(now / 90 + l.x) * .05 : 1),.85);
    }
    g.imageSmoothingEnabled = true;
    g.drawImage(L, 0, 0);
    g.imageSmoothingEnabled = false;
    g.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      const [x,y] = sceneGroundPoint(l.x,l.y);
  ` + body.slice(body.indexOf('        const gr=g.createRadialGradient'));

  function render(source, diagonal, amb) {
    const commands = [];
    let projections = 0;
    const lg = canvas(commands, 'light');
    runInNewContext(source, {
      amb, g: canvas(commands, 'world'), lightCv: {id: 'light buffer', getContext: () => lg},
      map: {dungeon: diagonal, lights: [
        {x: 20, y: 20, r: 28, fl: true},
        {x: 30, y: -180, r: 24, c: 3},
        {x: 22, y: 22, r: 32, c: 2},
        {x: 450, y: 10, r: 40},
      ]},
      vl: [{x: 14, y: 17, r: 22, c: 3}, {x: 18, y: 24, r: 34, c: 2}],
      lava: !diagonal, now: 927, vw: 390, vh: 720, P: {fx: 5, fy: 4}, ox0: 3, oy0: 9,
      tallyEffectPoint: () => [194.5, 356],
      sceneGroundPoint: (x, y) => {
        projections++;
        return diagonal ? [1.2 * (x-y) + 23, .7 * (x+y) - 1] : [x-3, y-9];
      },
    });
    return {commands, projections};
  }
  for (const diagonal of [false, true]) {
    for (const amb of [.02, .36]) {
      const before = render(baseline, diagonal, amb), after = render(body, diagonal, amb);
      assert.deepEqual(after.commands, before.commands);
      assert.equal(after.projections, amb > .03 ? 6 : 0);
      assert.equal(before.projections, amb > .03 ? (diagonal ? 12 : 14) : 0);
    }
  }
  t.diagnostic('Lit fixtures: 12–14 → 6 ground projections per frame with identical canvas commands.');
});

test('charge collection retains candidate order, retained poses and final visibility', t => {
  const collect = section('      if(e.combat?.windup', '      if(e.hidden||e.furnishingAnchor)');
  const draw = section('  function drawCreatureCharges(', '  function illustratedMouth(');
  const combat = {windup: .6, windupTotal: 1, chargedAttack: {magic: true, style: 'fire', burst: true}};
  const pose = x => ({headX: x, topY: 38, left: x-5, right: x+5});
  function render(shortlist) {
    const actors = Array.from({length: 2048}, (_, fx) => ({fx, fy: 2}));
    Object.assign(actors[7], {combat, chase: 1, hidden: true, rendered: pose(38)});
    Object.assign(actors[91], {combat, chase: 1, rendered: pose(17)});
    Object.assign(actors[202], {combat, chase: 1, rendered: pose(22), blocked: true});
    Object.assign(actors[301], {combat, chase: 1});
    Object.assign(actors[404], {combat, chase: 1, rendered: pose(71)});
    const commands = [];
    const context = {
      actors, g: canvas(commands, 'world'), DIRV: {f: [1,0]},
      Effects: {creatureSpell: () => ({light: '#fff', color: '#f40'})},
      sight: e => !e.blocked, tallyEffectPoint: x => [x+1,60],
    };
    const visits = runInNewContext(draw + `
      const chargeActors = [];
      for (const e of actors) {
        ${shortlist ? collect : ''}
        if(e.hidden)continue;
        if(e.fx === 91)e.rendered = {headX: 55, topY: 38, left: 50, right: 60};
        if(e.fx === 404)e.rendered = null;
      }
      const candidates = ${shortlist ? 'chargeActors' : 'actors'};
      drawCreatureCharges(g,candidates,0,0);
      candidates.length;
    `, context);
    return {commands, visits};
  }
  const before = render(false), after = render(true);
  assert.deepEqual(after.commands, before.commands);
  assert.equal(after.commands.filter(([, command]) => command === 'createRadialGradient').length, 2);
  assert.equal(before.visits, 2048);
  assert.equal(after.visits, 5);
  t.diagnostic('2,048 actor fixture: 2,048 → 5 charge pass visits with identical effect commands.');
});

test('combat plates save one text measurement and ordinary labels retain their tap area', () => {
  const branch = section('      if ((plate || d <', "        if ((e.kind === 'mon' || e.kind === 'rival')");
  const baseline = "o.measureText('⚠ Gilded Gull');\n" + branch;
  function render(source, plate) {
    const plates = [], measurements = [], labelTargets = [], commands = [];
    const o = {font: '600 24px', measureText(text) {
      measurements.push([text, this.font]);
      return {width: 23.4 + text.length * 2};
    }, strokeText: (...args) => commands.push(args), fillText: (...args) => commands.push(args)};
    const e = {name: 'Gull', kind: 'mon', agg: true, inst: {elite: true}};
    runInNewContext(source + '}', {e, o, plates, plate, dpr: 2, dojoWin: 2, commands, labelTargets,
      sx: 125, sy: 165, d: 3, selected: true, host: {encounterCircle: () => 3},
      gather: false, loot: false, mark: false, locked: false, bars: [], z: 2.2,
      tallyLabelY: (_, y) => y, combatLabelTraits: () => ({mark: true})});
    return {plates: plates.map(plate => ({...plate})), labels: labelTargets.map(label => ({...label})),
      measurements, commands, font: o.font};
  }
  const before = render(baseline, true), after = render(branch, true);
  assert.deepEqual(after.plates, before.plates);
  assert.equal(after.font, before.font);
  assert.deepEqual(after.measurements, before.measurements.slice(1));
  const ordinary = render(branch, false);
  assert.deepEqual(ordinary.commands, [['⚠ Gilded Gull',125,159],['⚠ Gilded Gull',125,159]]);
  assert.deepEqual(ordinary.labels.map(({x,y,width}) => [x,y,width]), [[62.5,79.5,30.7]]);
});

test('world prop culling preserves paint order, sprite requests and special prop setup', t => {
  const loop = section('    const cullWorldProps=', '    if (map.ranges)');
  const baseline = loop.replace('diagonalHouseholds&&!map.layout?.diagonal', 'false');
  assert.notEqual(baseline, loop);

  function render(code, diagonal, upperFloor) {
    const props = [
      {x: 10, y: 10, kind: 'box', r: 2},
      {x: 10, y: 134, kind: 'fence', r: 2},
      {x: 10, y: 134, kind: 'stall', r: 2, measuredBox: [10,134,1,1]},
      {x: 121, y: 134, kind: 'box', r: 2},
      {x: 10, y: 10, kind: 'ship_cog', r: 2},
      {x: 12, y: 11, kind: 'pi_rowboat', r: 2, berth: {x: 122}},
      {x: 13, y: 11, kind: 'pi_hull', r: 2},
      {x: 13, y: 11, kind: 'lamp', r: 2},
      {x: 14, y: 13, kind: 'ship_cog', r: 2}, // Under an estate, even berth setup is skipped.
      {x: 55, y: 131, kind: 'camp_eggs', r: 2}, // In loading range but outside paint bounds.
      {x: 121, y: 135, kind: 'dock_5', r: 1},
      {x: 123, y: 134, kind: 'stall', r: 1, measuredBox: [123,134,1,1]},
      {x: 124, y: 134, kind: 'fence', r: 2},
      {x: 125, y: 134, kind: 'lamp', r: 2},
      {x: 129, y: 136, kind: 'box', r: 2, venueId: 'measured'},
      {x: 130, y: 136, kind: 'box', r: 2, townRoomOwned: true},
    ];
    if (diagonal) props.push({x: 10, y: 10, kind: 'diagonal_fixture', r: 2});
    const list = [], calls = [];
    let estateVisits = 0;
    const map = {props, w: 1000, layout: diagonal ? {diagonal: true} : null,
      blds: [{measured: true, plan: {id: 'measured'}}],
      estates: {building: {has: i => (++estateVisits, i === 13014)}}};
    const clip = {x0: 120, y0: 130, x1: 144, y1: 150};
    runInNewContext(code, {...clip, list, map, world: map, diagonalHouseholds: true, tallyView: {},
      P: {fx: 128, fy: 139}, T: 16, ox0: 1920, oy0: 2080, vw: 320, vh: 320,
      vFloor: upperFloor ? {id: 'upper', floor: 1, building: {x: 125, y: 134}} : null,
      venueRoom: () => (calls.push('upper room'), {blds: [{w: 1, h: 1, plan: {tiles: [1]}}]}),
      Buildings: {FLOOR: 1}, HARBOUR_VESSELS: {ship_cog: true, pi_rowboat: true},
      harbourVesselSite: o => (calls.push('berth ' + o.x), {x: o.x}),
      tallyHarbourVessel: (layers,o) => layers.push(['vessel',o.berth.x]),
      tallyWreck: (layers,o) => layers.push(['wreck',o.x]),
      diagonalPropLayer: (layers,_,o) => layers.push(['diagonal',o.x]),
      regionalStreetProp: (layers,o,x0,y0,x1,y1) => {
        if (o.kind !== 'fence' && (o.kind !== 'stall' || o.r === 1)) return false;
        if (o.x >= x0-3 && o.x <= x1+3 && o.y >= y0-3 && o.y <= y1+3) layers.push(['rail',o.x]);
        return true;
      },
      harbourCargo: (layers,o) => (layers.push(['cargo',o.x]),true),
      tallyStreetLayer: (layers,kind,box) => layers.push([kind,box[0]]),
      spr: kind => (calls.push('sprite ' + kind), {c: kind, ax: 1, ay: 1}),
      lw: () => 16, lh: () => 16,
    });
    return {output: structuredClone({list,calls,props}), estateVisits};
  }

  for (const [diagonal, upperFloor] of [[false,false],[false,true],[true,true]]) {
    const before = render(baseline, diagonal, upperFloor), after = render(loop, diagonal, upperFloor);
    assert.deepEqual(after.output, before.output);
    assert(after.output.calls.includes('sprite camp_eggs'));
    assert(after.output.calls.includes('berth 10'));
    assert(!after.output.calls.includes('berth 14'));
    assert.equal(after.output.calls.includes('upper room'), upperFloor);
    assert.equal(after.estateVisits < before.estateVisits, !diagonal);
  }
  t.diagnostic('Prop-loop draw and asset calls match at ground level, upstairs and with a diagonal layout.');
});
