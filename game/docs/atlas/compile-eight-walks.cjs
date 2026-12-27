// Compile the approved atlas into the runtime register. Keep survey data in the atlas.
const fs = require('node:fs');
const path = require('node:path');
const input = path.join(__dirname, '2026-12-05-eight-walks.html');
const output = path.join(__dirname, '../../src/regional_walks.js');
const atlas = JSON.parse(fs.readFileSync(input, 'utf8').match(/id="survey">([^<]+)<\/script>/)[1]);
function cells(positions) {
  return positions.map(([x, y, z]) => z === undefined ? x + y * 768 : [x + y * 768, z]);
}
const districts = atlas.map(({ r, buildings, concept }) => ({
  r,
  buildings: Object.fromEntries(buildings.filter(b => b.enter && (r !== 1 || b.num === 'A')).map(b => {
    const { id, w, h, grid, beforeX, beforeGrid, x, y, form, height, eave, counter, screens, talk, bevel, trade, keeper, stockId, upperGrid, doors, points } = b;
    const upper = b.form && !points && upperGrid ? upperGrid : undefined;
    return [id, { x, y, w, h, grid, beforeX, legacy:beforeX===undefined?undefined:beforeGrid||grid, form, height, eave, counter, screens, talk, bevel, trade, keeper, stockId, upper, surveyed: !!points,
      doors: doors.map(d => ({ side: d.side, offset: d.offset, span: d.span || 1 })) }];
  })),
  street: cells(concept.street),
  main: cells(concept.paths.flatMap(p => p.cells)),
  wet: cells(concept.wet),
  heights: cells(concept.heights),
  grades: concept.grades,
  zones: concept.zones.filter(z => z.type !== 'level' && z.type !== 'wet'),
  clear: concept.clear,
  joins: concept.joins.map(([a, b, seam]) => [buildings.find(q => q.num === a).id, buildings.find(q => q.num === b).id, seam])
}));
const text = '// Generated from the approved atlas by docs/plans/compile-eight-walks.cjs.\n' +
  'const RegionalWalks = [null,\n' + districts.map(d => '  ' + JSON.stringify(d)).join(',\n') + '\n];\n' +
  "if (typeof module !== 'undefined') module.exports = RegionalWalks;\n";
if (process.argv.includes('--check')) {
  require('node:assert/strict').equal(fs.readFileSync(output, 'utf8'), text);
} else fs.writeFileSync(output, text);
