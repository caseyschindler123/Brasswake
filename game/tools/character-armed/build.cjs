'use strict';
// Rebuild the self-contained painters from W30-940f105eb2791a, as preserved
// in the private W32 viewer. The runtime has no module loader or network API.
const fs=require('node:fs'), path=require('node:path');
const root=process.argv[2];
const read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const parts=['blade29','forward30','far30','haft29','guard30','bow30','edge29','shield29','force28','force29','range28'];
const out=path.join(__dirname,'../../src/character_armed.js');
if(JSON.parse(read(path.join(root,'bearing.json'))).revision!=='W30-940f105eb2791a') throw Error('Unexpected bearing revision');
function adapt(part){
 const js=read(path.join(root,'folio',part,'render.js'))
  .replaceAll('export ','').replaceAll('async ','').replace(/\bawait\s*/g,'')
  .replaceAll('Promise.all(','(')
  .replaceAll("import('../force28/render.js')",'painters.force28')
  .replace(/fetch\(new URL\(([^,]+),import.meta.url\)\).then\(r=>r.json\(\)\)/g,(_,name)=>"metadata('"+part+"',"+name+")")
  .replace(/\b(ctx|g)\.drawImage\((body|sheet|sprite|image),/g,'cell($1,$2,');
 if(/import\.meta|fetch\(|\bawait\b|\basync\b|Promise|import\(/.test(js)||part!=='range29'&&!js.includes('cell('))throw Error('Unadapted painter '+part);
 return 'painters.'+part+'=(()=>{\n'+js+'return {prepare};\n})();\n';
}
const finish=read(path.join(root,'folio/cloth/render.js')).split('export async function prepare')[0];
const code=read(path.join(__dirname,'runtime.js')).replace('/* W30 PAINTERS */',()=>parts.map(adapt).join('\n')+'\n'+finish);
new (require('node:vm').Script)(code);
if(process.argv.includes('--check'))require('node:assert/strict').equal(read(out),code);
else fs.writeFileSync(out,code);
