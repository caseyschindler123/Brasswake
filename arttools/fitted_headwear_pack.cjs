/* Assemble the view-specific headwear painting atlas from its recorded sources. */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('../game/node_modules/playwright');

const root = path.resolve(__dirname, '..');
const registry = require('./fitted_headwear_sources.json');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const file = 'paintedgear/fitted-quarters.png';
const png = path.join(root, 'game/art', file);
const metadata = path.join(root, 'game/src/artfittedheadwear.js');
const manifest = path.join(__dirname, 'packed_manifest.json');
const cap = 128;

function sourceSet(sourceDir) {
  const sources = {};
  for (const row of Object.values(registry.items)) {
    for (const view of row.views) {
      if (sources[view.file]) continue;
      const bytes = fs.readFileSync(path.join(sourceDir, view.file));
      if (digest(bytes) !== view.sha256) throw Error('Headwear source hash changed for ' + view.file);
      sources[view.file] = 'data:image/png;base64,' + bytes.toString('base64');
    }
  }
  return sources;
}

async function bake(page, sources) {
  return page.evaluate(async ({ sources, registry, cap }) => {
    const decoded = {};
    for (const [name, src] of Object.entries(sources)) {
      const image = new Image();
      image.src = src;
      await image.decode();
      decoded[name] = image;
    }
    const canvas = (width, height) => Object.assign(document.createElement('canvas'), {width, height});
    const cursor = cap + 6;
    const atlas = canvas(cursor * Object.keys(registry.items).length, cursor * registry.viewOrder.length);
    const atlasContext = atlas.getContext('2d');
    atlasContext.imageSmoothingQuality = 'high';
    const entries = {};
    for (const [column, [id, row]] of Object.entries(registry.items).entries()) {
      entries[id] = {};
      for (const [index, view] of row.views.entries()) {
        const image = decoded[view.file];
        const cutWidth = view.cell === null ? image.width : Math.floor(image.width / 2);
        const cutStart = view.cell === 1 ? image.width - cutWidth : 0;
        const slice = canvas(cutWidth, image.height);
        const cutter = slice.getContext('2d', {willReadFrequently:true});
        cutter.drawImage(image, cutStart, 0, cutWidth, image.height, 0, 0, cutWidth, image.height);
        const data = cutter.getImageData(0, 0, cutWidth, image.height).data;
        let minX = cutWidth, maxX = -1, minY = image.height, maxY = -1;
        let solid = 0;
        for (let y = 0; y < image.height; y++) {
          for (let x = 0; x < cutWidth; x++) {
            if (data[(x + y * cutWidth) * 4 + 3] < 100) continue;
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
            solid++;
          }
        }
        if (solid < 12000 || minX < 4 || minY < 4 || maxX > cutWidth - 5 || maxY > image.height - 5) {
          throw Error('Missing isolated coverage for ' + id + ' ' + registry.viewOrder[index]);
        }
        const sourceWidth = maxX - minX + 1, sourceHeight = maxY - minY + 1;
        const scale = cap / Math.max(sourceWidth, sourceHeight);
        const width = Math.round(sourceWidth * scale), height = Math.round(sourceHeight * scale);
        const sprite = canvas(width, height);
        const context = sprite.getContext('2d');
        context.imageSmoothingQuality = 'high';
        context.drawImage(slice,minX,minY,sourceWidth,sourceHeight,0,0,width,height);
        if (row.band) {
          context.globalCompositeOperation = 'destination-out';
          const back = new Path2D();
          back.moveTo(width * .07, -1);
          back.lineTo(width * .93, -1);
          back.quadraticCurveTo(width * .97, height * .30, width * .90, height * .53);
          back.quadraticCurveTo(width * .50, height * .61, width * .10, height * .53);
          back.quadraticCurveTo(width * .03, height * .30, width * .07, -1);
          context.fill(back);
        }
        const x = column * cursor + 3;
        const y = index * cursor + 3;
        atlasContext.drawImage(sprite, x, y);
        const [dx, dy, span, heightScale] = view.placement;
        entries[id][registry.viewOrder[index]] = {rect:[x,y,width,height], dx, dy, span, heightScale};
      }
    }
    return {image:atlas.toDataURL('image/png').split(',')[1], dimensions:[atlas.width, atlas.height], entries};
  }, {sources, registry, cap});
}

async function main() {
  const [sourceDir, flag] = process.argv.slice(2);
  if (!sourceDir || flag && flag !== '--check') throw Error('Usage node arttools/fitted_headwear_pack.cjs SOURCE_DIR [--check]');
  const sources = sourceSet(sourceDir);
  const browser = await chromium.launch();
  let result;
  try {
    result = await bake(await browser.newPage(), sources);
  } finally {
    await browser.close();
  }
  const bytes = Buffer.from(result.image, 'base64');
  const generated = '/* Generated by arttools/fitted_headwear_pack.cjs. */\nArtData.fittedHeadwear = ' +
    JSON.stringify({file, entries:result.entries}) + ';\n';
  const art = JSON.parse(fs.readFileSync(manifest,'utf8'));
  const record = {path:'art/' + file, size:bytes.length, sha256:digest(bytes), dimensions:result.dimensions};
  if (flag === '--check') {
    if (!fs.readFileSync(png).equals(bytes) || fs.readFileSync(metadata,'utf8') !== generated ||
        JSON.stringify(art.find(item => item.path === record.path)) !== JSON.stringify(record)) {
      throw Error('Headwear replay differs from packed assets');
    }
  } else {
    fs.writeFileSync(png, bytes);
    fs.writeFileSync(metadata, generated);
    const next = art.filter(item => item.path !== record.path).concat(record)
      .sort((left, right) => left.path < right.path ? -1 : left.path > right.path ? 1 : 0);
    fs.writeFileSync(manifest, JSON.stringify(next, null, 2) + '\n');
  }
  console.log(Object.keys(result.entries).length * registry.viewOrder.length + ' headwear views, ' + bytes.length + ' bytes');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
