const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { views, makeHeading } = require('./remaining.cjs');

const output = path.resolve(__dirname, '../../game/art/skiff');

async function pack() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    fs.mkdirSync(output, { recursive: true });
    const sources = new Map(['far','near','far-mask','near-mask'].map(name =>
      [name, fs.readFileSync(path.join(__dirname, name + '.svg'), 'utf8')]));
    for (const heading of views) {
      const {hull,mask} = makeHeading(heading);
      sources.set('heading-'+heading,hull);
      sources.set('heading-'+heading+'-mask',mask);
    }
    for (const [name,svg] of sources) {
      const url = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
      const png = await page.evaluate(async ({url, addGrain}) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const paint = canvas.getContext('2d');
        paint.drawImage(image, 0, 0);
        if (addGrain) {
          const pixels = paint.getImageData(0, 0, canvas.width, canvas.height);
          const value = pixels.data;
          for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < canvas.width; x++) {
              const i = 4 * (y * canvas.width + x);
              if (!value[i + 3]) continue;
              const grit = ((Math.imul(x + 73, y + 31) ^ Math.imul(y + 3, x * x + 47)) & 15) - 7.5;
              const fibre = 2.1 * Math.sin((y + x * .53) * .79 + .8 * Math.sin(x * .052));
              const grain = grit * .55 + fibre;
              value[i] += grain;
              value[i + 1] += grain;
              value[i + 2] += grain;
            }
          }
          paint.putImageData(pixels, 0, 0);
        }
        return canvas.toDataURL('image/png').split(',')[1];
      }, {url, addGrain: !name.endsWith('-mask')});
      fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(png, 'base64'));
    }
  } finally {
    await browser.close();
  }
}
pack().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
