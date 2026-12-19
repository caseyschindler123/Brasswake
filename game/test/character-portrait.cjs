'use strict';
// Run against the assembled game source and the original W32 folio, never an external site.
const {chromium}=require('playwright');
const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict');
const game=path.resolve(__dirname,'..'), src=path.join(game,'src');
const rows=JSON.parse(fs.readFileSync(path.join(process.argv[2],'folio.json'),'utf8')).rows;
const out=path.resolve(process.argv[3]);
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.origin!=='http://portrait.local')return route.abort();
      if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;background:#cfbea5;font:12px system-ui}canvas{vertical-align:top}.ico{display:inline-block;width:44px;height:44px}</style><body>'});
      const file=path.resolve(game,'.'+u.pathname);
      if(!file.startsWith(game+path.sep+'art'+path.sep))return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto('http://portrait.local/');
    for(const module of ['painted_gear','painted_character_view','character_roster','character_identity','character_data','character_bank','character_portrait'])
      await page.addScriptTag({path:path.join(src,module+'.js')});
    const result=await page.evaluate(async rows=>{
      const api=CharacterPortrait,bank=CharacterBank;
      const cv=(w=300,h=450)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
      const assert=(ok,why)=>{if(!ok)throw Error(why);};
      const half=async (look,c=cv())=>{
        api.drawDoll(c,look);
        await bank.wait();
        assert(api.drawDoll(c,look),JSON.stringify({look,failed:bank.status().failed}));
        return c;
      };
      const sample=(suit,sex,weapon,shield,extra={})=>({
        combo:sex?6:1,skin:1,armorGear:suit,gear:{weapon,shield,...extra}
      });
      const proofs=[], comparisons=[];
      for(const r of rows.filter(r=>r.n>=4053&&r.n<=4064)){
        const suit=r.key.slice(6), f=+(r.body==='Woman'), staff=r.action.startsWith('Staff');
        const a=sample(suit==='storm'?'tunic':suit,f,staff?'w8':'arming',
          r.action.endsWith('shield')?'shield-wooden':r.action.endsWith('book')?'off-book':'off-orb',
          suit==='storm'?{cloak:'relic-u_w7'}:{});
        const doll=await half(a,cv(1000,1346)), reference=await bank.load('folio/cloth/'+r.file);
        const pair=cv(340,244),g=pair.getContext('2d');
        g.drawImage(reference,0,0,550,784,0,0,170,242);
        g.drawImage(doll,60,92,880,1254,170,0,170,242);
        g.fillText(String(r.n),4,12);
        proofs.push(pair);
        const patches=[];
        for(const [x,y] of f?[[282,557],[608,555]]:[[270,545],[637,537]]){
          const patch=cv(80,80),q=patch.getContext('2d',{willReadFrequently:true});
          const get=(img,xx,yy,scale)=>{
            q.clearRect(0,0,80,80);
            q.drawImage(img,(xx+x-64)*scale,(yy+y-64)*scale,128*scale,128*scale,0,0,80,80);
            return q.getImageData(0,0,80,80).data;
          };
          const p=get(reference,0,0,.625), d=get(doll,60,92,1);
          let diff=0;
          for(let i=0;i<d.length;i+=4) {
            diff+=Math.abs(p[i+3]-d[i+3]);
            for(let ch=0;ch<3;ch++) diff+=Math.abs(p[i+ch]*p[i+3]-d[i+ch]*d[i+3])/255;
          }
          patches.push(+(diff/d.length).toFixed(2));
        }
        comparisons.push([r.n,...patches]);
      }
      window.proofs=proofs;
      const examples=[];
      const inventory=rows.filter(r=>r.icon);
      let keys=0;
      for(const r of inventory){
        for(const key of [r.id,...r.ids]){
          const art=api.icon(key);
          assert(art.includes(bank.url('folio/goods/'+r.file)) && art.includes('background-position:'+(-44*r.left/128)+'px '+(-44*r.top/128)+'px'),key);
          keys++;
        }
      }
      for(const [store,id,want,item] of [
        ['gear','instance','gear/w0',{slot:'weapon',v:0}],['gear','instance','gear/armor-knight',{slot:'armor',name:"Knight’s Plate"}],
        ['supplies','tonic','tonics'],['tonics',null,'tonics'],['dye','ember','dyes/ember'],['dyes','ember','dyes/ember'],
        ['gear','instance','advancement/mastery/3/taming',{advancement:{kind:'mastery',tier:3,skill:'taming'}}],
        ['mats','sigil','mats/sigil'],['farm','crop:oats','farmGoods/crop:oats'],['unknown','missing','keep']])
        assert(api.iconKey(store,id,'keep',item)===want,store+'/'+id);
      for(const [suit,f,weapon,off,gear,extra] of [
        ['plate',0,'w2','shield-iron',{cloak:'cloak-royal',head:'head-2'}],
        ['robe',1,'w8','off-orb',{cloak:'cloak-wool',head:'head-4'},{cloth:'#7162bb',skinTone:'dark'}],
        ['tunic',1,'w25',null,{ring:'ring-sapphire',charm:'charm-star'},{hairstyle:'bald'}],
        ['leather',0,'w1','off-book',{head:'head-5',charm:'dojo-5'}],
        ['tunic',0,'w27',null,{head:'head-3',cloak:'relic-u_w7'}],
        ['tunic',1,'rod',null,{head:'wool-cap',cloak:'cloak-royal'}]
      ]){
        const a={...sample(suit,f,weapon,off,gear),...extra},d=await half(a);
        const img=new Image();img.src=await api.humanPortrait(a);await img.decode();
        assert(img.width===120&&img.height===120,'bust size');
        const box=cv(280,266),g=box.getContext('2d');
        g.drawImage(d,0,0,176,264);g.drawImage(img,160,16);
        examples.push(box);
      }
      window.examples=examples;
      const kinds=rows.filter(r=>r.action==='Portrait'&&['Weapon portraits','Offhand portraits','Accessories','Outfits','Cloaks'].includes(r.group));
      const border=[];
      for(const r of kinds){
        const f=r.body==='Woman',gear={};
        if(r.wear)gear.relic=r.wear;
        if(r.group==='Cloaks')gear.cloak=r.id.slice(5);
        const a=sample(r.group==='Outfits'?r.key:'tunic',f,r.group==='Weapon portraits'?r.key:null,r.group==='Offhand portraits'?r.key:null,gear);
        const c=await half(a),d=c.getContext('2d').getImageData(0,0,300,450).data;
        let count=0,edge=0;
        for(let i=3;i<d.length;i+=4)if(d[i]>100){
          count++;
          const x=(i-3)/4%300;
          if(x===0||x===299||i<1200||i>=d.length-1200)edge++;
        }
        assert(count>10000,'empty '+r.n);
        if(edge)border.push([r.n,edge]);
      }
      const stale=cv(),old=sample('work',1,'rod'),current=sample('plate',0,'w0');
      old.skinTone='dark';old.hairstyle='shaggy';
      api.drawDoll(stale,old);
      await half(current,stale);
      await bank.wait();
      assert(stale.toDataURL()===(await half(current)).toDataURL(),'stale portrait replaced current appearance');
      return {comparisons,keys,cellCount:inventory.length,all:kinds.length,border,failed:bank.status().failed};
    },rows.filter(r=>r.icon||r.action==='Portrait'||(r.n>=4053&&r.n<=4064)));
    console.log(JSON.stringify(result));
    for (const [width,height,name] of [[1360,800,'desktop'],[390,720,'phone']]){
      await page.setViewportSize({width,height});
      await page.evaluate(width=>{
        document.body.replaceChildren(...window.proofs,...window.examples);
        if(width===390)for(const el of document.querySelectorAll('canvas'))el.style.width='195px';
      },width);
      await page.screenshot({path:path.join(out,name+'.png'),fullPage:true});
    }
    fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(result,null,2));
    assert.equal(result.keys,1088);assert.equal(result.cellCount,808);assert.equal(result.all,168);
    assert.deepEqual(result.failed,[]);assert.deepEqual(errors,[]);assert.deepEqual(result.border,[]);
    assert(result.comparisons.every(([,r,l])=>r<15&&l<15),'hand registration differs from W26');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
