const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { isSHA, isAncestor, publishedSource, site } = require('./deployment-baseline');

const root = path.resolve(__dirname, '../..');
const work = path.join(root, 'work');
const verifiedRef = 'refs/tags/brasswake-fully-verified';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const isHash = value => /^[a-f0-9]{64}$/.test(value || '');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const trailer = key => git('show', '-s', '--format=%(trailers:key=Brasswake-' + key + ',valueonly)', 'HEAD');
const commit = () => git('rev-parse', 'HEAD');
const rollbackSafe = file => /^game\/art\//.test(file) ||
  /^game\/src\/(?:style\.css|art(?:landscape|architecture|cartography)\.js|audio\.js)$/.test(file);

function saveSourcesHash(source) {
  if (!isSHA(source)) throw Error('An exact SHA is required for save provenance.');
  const sources = git('ls-tree', '--full-tree', '-r', source, '--', 'game/src', 'game/vendor',
    'game/build.js', 'game/retired-art.js', 'game/package.json', 'game/package-lock.json');
  return hash(sources.split('\n').filter(line => !rollbackSafe(line.split('\t')[1])).join('\n'));
}

function rollbackFiles(target, live) {
  if (!isSHA(target) || !isSHA(live) || !isAncestor(target, live) || target === live)
    throw Error('Recovery target must be an older verified release.');
  const paths = git('diff', '--no-renames', '--name-only', '-z', target, live, '--', ':(top)game/src',
    ':(top)game/art', ':(top)game/vendor', ':(top)game/build.js', ':(top)game/retired-art.js',
    ':(top)game/package*').split('\0').filter(Boolean);
  if (!paths.length || paths.some(file => !rollbackSafe(file)))
    throw Error('Automatic recovery has no proven lossless save/cache path for: ' +
      (paths.filter(file => !rollbackSafe(file)).join(', ') || 'unchanged game'));
  return paths;
}

function localManifest(directory, expected) {
  const read = name => fs.readFileSync(path.join(directory, name));
  const release = JSON.parse(read('release.json'));
  const manifest = read('offline-manifest.json');
  const { files, version, bytes } = JSON.parse(manifest);
  if (!isSHA(expected) || release.commit !== expected || !isHash(version) ||
      !Array.isArray(files) || !files.length || new Set(files.map(file => file.url)).size !== files.length ||
      !files.some(file => file.url === 'index.html' && file.sha256 === release.htmlSha256) ||
      bytes !== files.reduce((total, file) => total + file.bytes, 0))
    throw Error('Malformed publication artifact.');
  for (const file of files) {
    if (!/^(?:[\w.-]+\/)*[\w.-]+$/.test(file.url) || file.url.split('/').some(part => part === '..' || part === '.'))
      throw Error('Unsafe path in publication artifact.');
    const data = read(file.url);
    if (data.length !== file.bytes || hash(data) !== file.sha256)
      throw Error('Publication artifact failed integrity: ' + file.url);
  }
  if (!files.some(file => /^vendor\/game-[a-f0-9]{64}\.js$/.test(file.url) && file.url.includes(file.sha256)))
    throw Error('Publication artifact is missing its hashed game bundle.');
  return { ...release, version, manifestSha256: hash(manifest), workerSha256: hash(read('service-worker.js')) };
}

async function hostedManifest(commit) {
  const fetchBytes = async file => {
    const response = await fetch(new URL(file + '?commit=' + commit + '&t=' + Date.now(), site),
      { signal: AbortSignal.timeout(15000), cache: 'no-store' });
    if (!response.ok) throw Error('Cannot read hosted ' + file + ': HTTP ' + response.status);
    return Buffer.from(await response.arrayBuffer());
  };
  const [manifest, worker] = await Promise.all([fetchBytes('offline-manifest.json'), fetchBytes('service-worker.js')]);
  const { version, files } = JSON.parse(manifest);
  if (!isHash(version) || !Array.isArray(files)) throw Error('Invalid hosted offline manifest.');
  return { version, manifestSha256: hash(manifest), workerSha256: hash(worker),
    htmlSha256: files.find(file => file.url === 'index.html')?.sha256 };
}

function readVerified(remoteGit = git) {
  const line = remoteGit('ls-remote', '--refs', 'origin', verifiedRef);
  if (!line) return null;
  const [oid] = line.split(/\s/);
  if (!isSHA(oid)) throw Error('Malformed fully verified ref.');
  remoteGit('fetch', '--no-tags', 'origin', oid);
  const tag = git('cat-file', 'tag', oid);
  const data = JSON.parse(tag.slice(tag.indexOf('\n\n') + 2));
  if (!isSHA(data.commit) || git('rev-parse', oid + '^{commit}') !== data.commit ||
      !isHash(data.htmlSha256) || !isHash(data.manifestSha256) || !isHash(data.workerSha256) ||
      !isHash(data.version) || data.saveSourcesSha256 !== saveSourcesHash(data.commit) ||
      !/^\d+$/.test(data.run) || !/^\d+$/.test(data.attempt))
    throw Error('Malformed fully verified receipt.');
  return { ...data, oid };
}

async function record(candidate) {
  const receipt = JSON.parse(fs.readFileSync(path.join(work, 'verified-receipt/work/live-playable.json'), 'utf8'));
  if (!isSHA(candidate) || receipt.commit !== candidate || receipt.playable !== true ||
      !isHash(receipt.htmlSha256) || !/^\d+$/.test(process.env.GITHUB_RUN_ID) ||
      !/^\d+$/.test(process.env.GITHUB_RUN_ATTEMPT))
    throw Error('Exact playable proof is required.');
  const previous = readVerified();
  if (previous?.commit === candidate) return console.log('This playable build is already fully verified.');
  if (previous && !isAncestor(previous.commit, candidate))
    return console.log('The verification record already covers a newer or divergent release.');
  if ((await publishedSource()).commit !== candidate) return console.log('Hosted build changed during verification.');
  const artifact = await hostedManifest(candidate);
  const latest = await publishedSource();
  if (latest.commit !== candidate) return console.log('Hosted build changed before recording verification.');
  if (artifact.htmlSha256 !== latest.htmlSha256 || receipt.htmlSha256 !== latest.htmlSha256)
    throw Error('Hosted manifest disagrees with the playable receipt.');
  if (artifact.manifestSha256 !== process.env.BW_PACKAGE_SHA256 || artifact.workerSha256 !== process.env.BW_WORKER_SHA256)
    throw Error('Hosted offline package differs from the exact source verified by core.');
  const data = { ...artifact, commit: candidate, run: process.env.GITHUB_RUN_ID,
    saveSourcesSha256: saveSourcesHash(candidate), attempt: process.env.GITHUB_RUN_ATTEMPT,
    verifiedAt: new Date().toISOString() };
  const identity = 'Brasswake verification <brasswake-verification@users.noreply.github.com>';
  const input = 'object ' + candidate + '\ntype commit\ntag brasswake-fully-verified\ntagger ' +
    identity + ' ' + Math.floor(Date.now() / 1000) + ' +0000\n\n' + JSON.stringify(data) + '\n';
  const tag = execFileSync('git', ['mktag'], { cwd: root, input, encoding: 'utf8' }).trim();
  git('push', '--force-with-lease=' + verifiedRef + ':' + (previous?.oid || ''), 'origin', tag + ':' + verifiedRef);
  console.log(JSON.stringify(data));
}

async function cli(action) {
  if (action === 'pin') {
    let candidate = commit();
    if (candidate !== process.env.GITHUB_SHA) throw Error('Workflow checkout changed.');
    const event = process.env.GITHUB_EVENT_NAME;
    const inputs = event === 'workflow_dispatch'
      ? JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).inputs || {} : {};
    if (event === 'schedule' || inputs.source) {
      if (inputs.source && (inputs.publish === 'true' || inputs.publish === true ||
          inputs.scope !== 'full' || process.env.GITHUB_REF !== 'refs/heads/main'))
        throw Error('An explicit validation SHA requires non-publishing full verification on main.');
      candidate = inputs.source || (await publishedSource()).commit;
      if (!isSHA(candidate) || !isAncestor(candidate, process.env.GITHUB_SHA))
        throw Error('Validation source is outside the workflow main history.');
      git('checkout', '--detach', candidate);
      fs.appendFileSync(process.env.GITHUB_ENV, 'BW_DIFF_BASE=' + candidate + '\n');
    }
    fs.appendFileSync(process.env.GITHUB_OUTPUT, 'candidate=' + candidate + '\n');
  } else if (action === 'artifact') {
    const artifact = localManifest('dist', process.env.BW_SOURCE);
    const restore = trailer('Restore');
    if (trailer('Mode') === 'rollback' &&
        (!isSHA(restore) || artifact.manifestSha256 !== trailer('Recovery-Manifest') ||
          artifact.workerSha256 !== trailer('Recovery-Worker')))
      throw Error('Rollback package differs from the verified playable copy.');
    console.log(JSON.stringify(artifact));
  } else if (action === 'nightly-live') {
    if ((await publishedSource()).commit !== process.env.BW_EXPECT_COMMIT)
      return console.log('Exact nightly suite finished after a newer publication. Hosted verification superseded.');
    try {
      execFileSync(process.execPath, [path.join(__dirname, 'live.js')], { stdio: 'inherit' });
      fs.appendFileSync(process.env.GITHUB_OUTPUT, 'playable=true\n');
    }
    catch (error) {
      const current = await publishedSource().catch(() => null);
      if (!current || current.commit === process.env.BW_EXPECT_COMMIT) throw error;
      console.log('Hosted build was superseded during the nightly browser check.');
    }
  } else if (action === 'record') {
    await record(process.env.BW_SOURCE);
  } else throw Error('Unknown verification action.');
}

if (require.main === module) cli(process.argv[2]).catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { hostedManifest, localManifest, readVerified, rollbackFiles, saveSourcesHash, trailer, verifiedRef };
