'use strict';
// Render the existing providers and menu component in isolation. No game boot or save.
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {screens}=require('./guide-vendors.cjs');
const root=path.join(__dirname,'..');
const source=file=>fs.readFileSync(path.join(root,'src',file),'utf8');
async function preview(){
  const {BW_OUTPUT:output,BW_SCRATCH:scratch}=process.env;
  assert(output&&scratch,'Run through game/qa/temporary.cjs from a registered workspace');
  const views=screens(),findings=[];
  const css=JSON.parse(source('bundle.json')).styles.map(source).join('\n');
  for(const [engine,width,height] of [['webkit',390,720],['chromium',844,390],['chromium',1280,800]]){
    const browser=await require('playwright')[engine].launch({headless:true,downloadsPath:scratch});
    try{
      const page=await browser.newPage({viewport:{width,height}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin!=='https://preview.invalid')return route.abort();
        if(url.pathname==='/')return route.fulfill({contentType:'text/html',
          body:'<!doctype html><meta charset="utf-8"><div id="app"><div id="registered-menu" class="menu-ui-host"></div></div>'});
        if(!/^\/(?:art|fonts)\/[\w./-]+\.(?:webp|png|jpg|woff2)$/.test(url.pathname))return route.abort();
        const file=path.join(root,url.pathname);
        if(!fs.existsSync(file))return route.abort();
        return route.fulfill({path:file});
      });
      await page.goto('https://preview.invalid/');
      await page.addStyleTag({content:css});
      await page.addScriptTag({content:source('artdata.js')});
      await page.addScriptTag({content:source('interface/menu_components.js')});
      for(const [name,item]of Object.entries(views)){
        // Functions stay in Node. Only the public declaration and projected view cross into the fixture.
        await page.evaluate(async({page,view})=>{
          const host=document.getElementById('registered-menu');
          if(host.firstChild)MenuComponents.dispose(host.firstChild);
          host.replaceChildren();
          MenuComponents.render(document,page,view,{
            attachRoot:root=>host.append(root),hasParent:true,onBack(){},onClose(){},
            renderArt(slot,key){
              const img=document.createElement('i');
              img.className='ico';
              const [x,y]=ArtData.icons.at[key==='hide'?'hide':'w_swords_2'];
              img.style.backgroundPosition=(-44*x)+'px '+(-44*y)+'px';
              slot.append(img);
            }
          });
          await document.fonts.ready;
          await Promise.all([...document.images].map(image=>image.decode()));
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        },JSON.parse(JSON.stringify(item)));
        const file=path.join(output,'shots','guide-'+width+'-'+name+'.png');
        await page.screenshot({path:file});
        const result=await page.locator('.menu-ui-page').evaluate(panel=>{
          const r=panel.getBoundingClientRect();
          const clipped=[...panel.querySelectorAll('button')].filter(b=>b.clientWidth&&b.scrollWidth>b.clientWidth+1)
            .map(b=>b.dataset.menuAction);
          return {title:panel.getAttribute('aria-label'),clipped,overflow:panel.scrollWidth>panel.clientWidth+1,
            fits:r.width>0&&r.height>0&&r.top>=-1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1};
        });
        assert(result.title===item.view.title,'Wrong screen '+file);
        if(!result.fits||result.overflow||result.clipped.length)findings.push({engine,width,height,name,...result});
        assert.deepEqual(errors,[]);
      }
      console.log(engine,width,height,Object.keys(views).join(' '));
    }finally{await browser.close();}
  }
  if(findings.length){
    console.error('Inspect the following captures',findings);
    process.exitCode=1;
  }
}
if(require.main===module)preview().catch(error=>{console.error(error);process.exitCode=1;});
