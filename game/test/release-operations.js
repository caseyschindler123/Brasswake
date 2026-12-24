'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {spawn,execFileSync} = require('node:child_process');
const {once} = require('node:events');
const {createHash} = require('node:crypto');
const MiB = 1024*1024;

// Estimate actual bytes on the destination volume. Include room for working
// files and traces. The warning threshold does not relax the hard minimum.
function budget(stage, copies, free, memory) {
  assert([copies,free,memory].every(n=>Number.isFinite(n) && n>=0));
  const minimum = copies + 512*MiB;
  return {stage,copies,free,memory,minimum,ok:free>=minimum && memory>=512*MiB,
    pressure:free<minimum+2048*MiB || memory<2048*MiB};
}
function measure(stage, copies, directory=os.tmpdir()) {
  const stats = fs.statfsSync(directory);
  return {...budget(stage,copies,stats.bavail*stats.bsize,os.freemem()),directory};
}
function guard(report) {
  if (report.pressure) console.error('Release resource check '+JSON.stringify(report));
  assert(report.ok,'Insufficient free space or memory for safe release work. Preserve evidence and free resources.');
}
function assembly(source) {
  const entries = execFileSync('git',['ls-tree','-r','-l','-z',source],{encoding:'utf8',maxBuffer:32*MiB});
  let bytes=0;
  for (const line of entries.split('\0')) {
    const match = /^\d+ blob \w+\s+(\d+)\t(.+)$/.exec(line);
    if (match) {
      bytes+=Number(match[1]);
      if (/^game\/(art|src|vendor)\//.test(match[2])) bytes+=Number(match[1]);
    }
  }
  return measure('checkout and build',bytes);
}
function browserSpace(directory,profiles) {
  const engines=new Set(profiles.map(p=>p==='phone-webkit'?'webkit':'chromium_headless_shell'));
  let bytes=0;
  for (const name of fs.readdirSync(directory)) {
    if (![...engines].some(engine=>name.startsWith(engine+'-'))) continue;
    const root=path.join(directory,name);
    for (const f of fs.readdirSync(root,{recursive:true})) {
      const info=fs.statSync(path.join(root,f));
      if (info.isFile()) bytes+=info.size;
    }
  }
  return measure('private browser copies',bytes);
}
function scratch(parent, env) {
  const real = fs.realpathSync.native(parent);
  const folder = fs.mkdtempSync(path.join(real,'bw-rehearsal-'));
  const {dev,ino} = fs.lstatSync(folder);
  return {folder, env:{...env,TEMP:folder,TMP:folder,TMPDIR:folder,CHROME_LOG_FILE:path.join(folder,'chrome.log')},
    finish(success, archive) {
      // Never sweep old folders by age or name. Only this invocation's new
      // private directory, after all processes have exited. Keep failure data.
      if (!success) return;
      const stat = fs.lstatSync(folder);
      assert(stat.isDirectory() && stat.dev===dev && stat.ino===ino &&
        fs.realpathSync.native(folder)===folder && path.dirname(folder)===real);
      for (const name of fs.readdirSync(folder)) {
        const file=path.join(folder,name);
        if (!['debug.log','chrome.log','chrome_debug.log'].includes(name) ||
            !fs.lstatSync(file).isFile()) continue;
        fs.copyFileSync(file,path.join(archive,name),fs.constants.COPYFILE_EXCL);
        if (fs.readFileSync(file).equals(fs.readFileSync(path.join(archive,name)))) fs.unlinkSync(file);
      }
      if (!fs.readdirSync(folder).length) fs.rmdirSync(folder);
      else console.error('Preserved unrecognized rehearsal files at '+folder);
    }};
}
async function rehearse(root,revision,store,claim) {
  const game = path.join(root,'game');
  const target = path.join(game,'dist');
  const git = (...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
  const clean = ()=>{
    assert.equal(git('rev-parse','HEAD'),revision);
    assert.equal(git('status','--porcelain'),'','Rehearse a clean candidate.');
  };
  clean();
  const json = file=>JSON.parse(fs.readFileSync(file,'utf8'));
  const release = json(path.join(target,'release.json'));
  assert.equal(release.commit,revision);
  assert.equal(createHash('sha256').update(fs.readFileSync(path.join(target,'index.html'))).digest('hex'),release.htmlSha256);
  guard(measure('production rehearsal',0));
  fs.mkdirSync(store,{recursive:true});
  const releasePool=claim(path.join(store,'browser-pool.lock'));
  let server, session, archive, success=false;
  try {
    archive=fs.mkdtempSync(path.join(store,'rehearsal-'+revision+'-'));
    session=scratch(os.tmpdir(),process.env);
    console.error('Rehearsal scratch '+session.folder+' and archive '+archive);
    const env = session.env;
    for (const key of Object.keys(env)) if (/^BW_/i.test(key)) delete env[key];
    const run=(script,vars,stdio)=>spawn(process.execPath,['test/'+script+'.js'],{
      cwd:game,windowsHide:true,stdio,env:{...env,...vars}});
    server=run('server',{BW_TEST_PORT:'0',BW_DIST:target},['ignore','pipe','inherit']);
    const site=await new Promise((resolve,reject)=>{
      let output='';
      server.stdout.on('data',data=>{
        output=(output+data).slice(-4096);
        const match=output.match(/http:\/\/localhost:(\d+)\s/);
        if (match) resolve('http://127.0.0.1:'+match[1]+'/Brasswake/');
      });
      server.once('error',reject);
      server.once('exit',()=>reject(Error('Local release server exited.')));
    });
    const child=run('live',{BW_BASE_URL:site,BW_EXPECT_COMMIT:revision,BW_LIVE_UI:'1',
      BW_EXPECT_HTML_SHA256:release.htmlSha256},['ignore',2,2]);
    const [status]=await once(child,'close');
    assert.equal(status,0,'Production rehearsal failed.');
    const file=path.join(root,'work/live-playable.json');
    const proof=json(file);
    assert(proof.playable===true && proof.commit===revision && proof.htmlSha256===release.htmlSha256);
    fs.copyFileSync(file,path.join(archive,'local-only.json'),fs.constants.COPYFILE_EXCL);
    clean();
    success=true;
    return {revision,archive,localOnly:true,htmlSha256:release.htmlSha256};
  } finally {
    try {
      if (server?.pid && server.exitCode===null && !server.signalCode) {
        const closed=once(server,'close');
        server.kill();
        await closed;
      }
      if (session) session.finish(success,archive);
    } finally { releasePool(); }
  }
}
module.exports={budget,measure,guard,assembly,browserSpace,scratch,rehearse};
