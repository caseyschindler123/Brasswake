const fs = require('fs');
const DIST = process.env.BW_DIST || 'dist';
const {scripts, styles} = require('./src/bundle.json');
const overrides = {'artdata.js': process.env.BW_ART_JS, 'artworld.js': process.env.BW_WORLD_ART_JS};
const read = file => fs.readFileSync(overrides[file] || 'src/' + file, 'utf8');
// Script order includes the shared scene closure. CSS order sets the cascade.
const runtime = scripts.map(read).join('\n');
if (/<\/script/i.test(runtime)) throw new Error('script close in js');
const { execFileSync } = require('node:child_process'), { createHash } = require('node:crypto');
const path = require('node:path');
const hash = data => createHash('sha256').update(data).digest('hex');
const inline = process.env.BW_INLINE === '1';
const bundle = 'vendor/game-' + hash(runtime) + '.js';
const script = inline ? '<script>\n' + runtime + '\n</script>' : '<script defer src="' + bundle + '"></script>';
const raw = read('shell.html')
  .replace('/*CSS*/', () => styles.map(read).join('\n'))
  .replace('<!--GAME-->', () => script);
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name, 'en')).flatMap(e => {
    const file = dir + '/' + e.name;
    return e.isDirectory() ? walk(file) : [file];
  });
}
// Keep the historical source banks for regression comparison only. Neither the
// downloadable package nor the served game can select one of their images.
const {characterAsset}=require('./character-package.cjs');
const EffectFiles = require('./src/audio/effect_files');
const {deflateSync, inflateSync} = require('node:zlib');
const packedCalls = new Map();
const publishedArt = walk('art').filter(characterAsset)
  // Historical directional hulls are retained only for source comparisons.
  .filter(name => !/^art\/(?:skiff|workboats)\//.test(name))
  .filter(name => !name.startsWith('art/fx/s_far_'))
  .map(name => {
    if (!name.startsWith('art/fx/')) return name;
    const id = path.basename(name, '.wav');
    if (!EffectFiles.compressed(id)) return name;
    const pcm = fs.readFileSync(name), packed = deflateSync(pcm);
    if (!inflateSync(packed).equals(pcm)) throw new Error('Lossy effect ' + id);
    packedCalls.set(EffectFiles.path(id), packed);
    return EffectFiles.path(id);
  });

const {isRetiredArt} = require('./retired-art');
const retiredArt = publishedArt.filter(isRetiredArt);
if (retiredArt.length) throw new Error('Superseded game artwork in build: '+retiredArt.join(', '));
const inputs = ['src/manifest.webmanifest', 'src/service-worker.js', ...publishedArt, ...walk('vendor'), require.resolve('sql.js/dist/sql-asm.js')];
const version = hash(raw + inputs.map(f => f.replaceAll('\\', '/').split('/node_modules/').pop() + ':' + hash(packedCalls.get(f) || fs.readFileSync(f))).join('\n'));
const html = raw.replace('/*RELEASE*/', version);
fs.mkdirSync(DIST, { recursive: true });
fs.copyFileSync('src/manifest.webmanifest', DIST + '/manifest.webmanifest');
fs.writeFileSync(DIST + '/index.html', html);
console.log('built', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB HTML');
const commit = process.env.GITHUB_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { cwd: __dirname, encoding: 'utf8' }).trim();
if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Expected a full git commit for release metadata');
fs.writeFileSync(DIST + '/release.json', JSON.stringify({ commit, htmlSha256: createHash('sha256').update(html).digest('hex') }, null, 2) + '\n');
const outputArt = path.join(DIST, 'art');
if (fs.existsSync(outputArt)) {
  const current = new Set(publishedArt);
  for (const file of walk(outputArt)) {
    const url = path.relative(DIST, file).split(path.sep).join('/');
    if (!current.has(url)) fs.unlinkSync(file);
  }
}
const selected = new Set(publishedArt);
fs.cpSync('art', outputArt, { recursive: true, filter: name => selected.has(name.split(path.sep).join('/')) || fs.statSync(name).isDirectory() });
for (const [file, data] of packedCalls) fs.writeFileSync(path.join(DIST, file), data);
console.log('copied art/ to ' + DIST + '/art');
fs.cpSync('vendor', DIST + '/vendor', { recursive: true });
for (const name of fs.readdirSync(path.join(DIST, 'vendor'))) {
  if (/^game-[a-f0-9]{64}\.js$/.test(name) && (inline || 'vendor/' + name !== bundle)) fs.unlinkSync(path.join(DIST, 'vendor', name));
}
if (!inline) fs.writeFileSync(path.join(DIST, bundle), runtime);
fs.copyFileSync(require.resolve('sql.js/dist/sql-asm.js'), DIST + '/vendor/sql-asm.js');
fs.copyFileSync(path.join(path.dirname(require.resolve('sql.js/dist/sql-asm.js')), '../LICENSE'), DIST + '/vendor/SQL-LICENSE');
fs.copyFileSync('src/service-worker.js', DIST + '/service-worker.js');
const files = ['index.html', 'manifest.webmanifest', ...publishedArt, ...walk('vendor'), 'vendor/sql-asm.js', 'vendor/SQL-LICENSE', ...(inline ? [] : [bundle])]
  .map(url => { const data=fs.readFileSync(DIST + '/' + url); return {url, bytes:data.length, sha256:hash(data)}; });
const effectBytes = require('./effect-budget.cjs')(files);
console.log('Published effects:', effectBytes, 'bytes');
fs.writeFileSync(DIST + '/offline-manifest.json', JSON.stringify({version, bytes:files.reduce((n,f)=>n+f.bytes,0), files}) + '\n');
console.log('Offline copy: ' + files.length + ' files, ' + (files.reduce((n,f)=>n+f.bytes,0)/1e6).toFixed(1) + ' MB');
