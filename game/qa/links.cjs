'use strict';
const path=require('node:path').posix;
function anchors(text){
  const ids=new Set();
  for(const match of text.matchAll(/^#{1,6}\s+(.+)$/gm)){
    const title=match[1].trim().replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');
    const slug=title.toLowerCase().replace(/[^\p{L}\p{N}\p{M} _-]/gu,'').replace(/ /g,'-');
    let id=slug;
    for(let n=1;ids.has(id);n++)id=slug+'-'+n;
    ids.add(id);
  }
  for(const m of text.matchAll(/<a\s+(?:name|id)=["']([^"']+)["']/gi))ids.add(m[1]);
  return ids;
}
function links(files,read){
  const errors=[],memo=new Map();
  for(const file of files){
    if(!/^(?:README\.md|AGENTS\.md|game\/docs\/(?:pilgrimage\/|character-assets\/)?[^/]+\.md|\.agents\/skills\/[^/]+\/SKILL\.md)$/.test(file))continue;
    if(/(?:RELEASE_HISTORY|PATH_PLAYTHROUGH_AUDIT|STORY_COVERAGE)\.md$/.test(file))continue;
    const md=read(file).replace(/^\x60\x60\x60[^]*?^\x60\x60\x60/gm,'').replace(/\x60[^\x60\n]+\x60/g,'');
    for(const m of md.matchAll(/\[[^\]\n]*\]\(([^()\s]+)\)/g)){
      if(/^([a-z]+:|\/\/)/i.test(m[1]))continue;
      const [url,anchor]=m[1].split('#').map(decodeURIComponent);
      const dest=url?path.normalize(url.startsWith('/')?url.slice(1):path.join(path.dirname(file),url)):file;
      if(!files.has(dest)){
        if(![...files].some(f=>f.startsWith(dest.replace(/\/$/,'')+'/')))errors.push(file+' -> '+m[1]);
      }else if(anchor && dest.endsWith('.md')){
        if(!memo.has(dest))memo.set(dest,anchors(read(dest)));
        if(!memo.get(dest).has(anchor))errors.push(file+' -> '+m[1]);
      }
    }
  }
  if(errors.length)throw Error('Missing local documents or headings:\n'+errors.join('\n'));
}
module.exports=links;
