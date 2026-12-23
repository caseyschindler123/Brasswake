'use strict';
// Local method comparison. Use the base revision of the movement project.
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium,webkit}=require('playwright');
const game=path.resolve(__dirname,'..');
const base=process.argv[2]||'02417690d77264d317e38b87fff0d97f61639a55';
const engine=process.argv[3]==='webkit'?webkit:chromium;
const output=process.env.BW_MOVEMENT_CAPTURES;

async function main(){
  const original=execFileSync('git',['show',base+':game/src/character_field.js'],{cwd:game,encoding:'utf8'});
  const browser=await engine.launch();
  try{
    const page=await browser.newPage();
    await page.route('http://movement.test/**',route=>{
      const {pathname}=new URL(route.request().url());
      if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0">'});
      if(!pathname.startsWith('/art/characters/'))return route.abort();
      return route.fulfill({path:path.join(game,pathname)});
    });
    await page.goto('http://movement.test/');
    for(const name of ['character_data','character_bank','character_sources','painted_gear','painted_character_view',
      'character_roster','character_identity','character_armed','artmount','character_field'])
      await page.addScriptTag({path:path.join(game,'src',name+'.js')});
    const report=await page.evaluate(async code=>{
      const before=new Function(code+';return CharacterField')();
      const dirs=['S','SW','W','NW','N','NE','E','SE'];
      const counts={};
      function check(ok,where){if(!ok)throw Error(where)}
      async function draw(fn){
        for(let k=0;k<12;k++){
          const c=fn();
          if(c)return c;
          if(!CharacterBank.status().pending)break;
          await CharacterBank.wait();
        }
        throw Error('Missing frame '+fn.toString());
      }
      const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      async function same(group,fn,where){
        const old=await draw(()=>fn(before)),fresh=await draw(()=>fn(CharacterField));
        check(old.width===fresh.width&&old.height===fresh.height&&JSON.stringify(old)===JSON.stringify(fresh),where+' metadata');
        const a=pixels(old),b=pixels(fresh);
        for(let i=0;i<a.length;i++)if(a[i]!==b[i])throw Error(where+' RGBA '+i);
        counts[group]=(counts[group]||0)+1;
      }
      const suits=['tunic','robe','leather','chain','plate','knight'];
      function actor(combo,suit,skinTone){
        return {combo,armorGear:'armor-'+suit,skinTone,wpn:-1,shield:-1,hat:-1,hairstyle:'short'};
      }
      for(const combo of [1,6])for(const [j,suit] of suits.entries()){
        const a=actor(combo,suit,['standard','light','dark'][j%3]),look=CharacterIdentity.resolve(a);
        for(const [d,dir] of dirs.entries()){
          const where=[combo,suit,dir].join('/');
          for(const row of [-1,0,5])for(const frame of row<0?[0]:[0,7,13,23]){
            await same(row<0?'clothing':'motion',f=>f.frame(a,{source:d,row,frame}),where+'/'+row+'/'+frame);
          }
          for(let k=0;k<8;k++)await same('fishing',f=>f.fish(look,dir,k),where+'/cast/'+k);
          for(const t of [.125,.375,.625,.875,2.19,2.2,2.6,3,3.4,3.69])
            await same('activities',f=>f.rescue(a,d,t),where+'/ship/'+t);
          for(let k=0;k<4;k++){
            const phase=(k+.5)/4;
            const c=await draw(()=>CharacterField.swim(a,d,phase));
            const held={...a,gear:{weapon:'w0',shield:'off-orb'}};
            const other=await draw(()=>CharacterField.swim(held,d,phase));
            check(c.toDataURL()===other.toDataURL(),where+' held item in water');
            check(c.originY>12&&c.originY<36&&c.gait==='swim',where+' waterline');
            counts.swim=(counts.swim||0)+1;
          }
        }
      }
      const special=CharacterBank.data('activity').find(r=>r.n===8505);
      const look=CharacterIdentity.resolve(actor(special.body==='Woman'?6:1,special.key,'standard'));
      await same('activities',f=>f.activity(look,special.activity,'E',2/special.seq.length),'8505 E frame 3');
      // Independently draw the entire registered source on a 188 × 172
      // grid. Compare interiors to the trimmed field images at their origins.
      const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
      const raw=canvas(564,516),grid=canvas(188,172);
      const g=raw.getContext('2d',{willReadFrequently:true}),q=grid.getContext('2d',{willReadFrequently:true});
      q.imageSmoothingQuality='high';
      for(const [i,row] of CharacterBank.data('mounts').entries()){
        const rider=['m','f'].includes(row.mode)?CharacterIdentity.resolve(actor(row.mode==='f'?6:1,'tunic','standard')):null;
        for(const [d,dir] of dirs.entries()){
          const k=(i+3*d)%row.frames;
          const frame=await draw(()=>CharacterField.mount(rider,row.key,d,row.gait!=='idle',row.gait==='gallop',0,(k+.5)/row.frames,row.mode==='tack'));
          const render=CharacterSources.prepare({...row,custom:!!rider,look:rider},dir,file=>
            CharacterBank.image((row.farm!==undefined&&!file.startsWith('rider')?'folio/mounts/':'horses/')+file));
          g.clearRect(0,0,564,516);render(g,k);
          q.clearRect(0,0,188,172);q.drawImage(raw,0,0,188,172);
          const ground=row.farm===undefined?[121,129,136,127,127,127,136,129][d]:136;
          const control=pixels(grid),actual=pixels(frame),where=[row.key,row.mode,dir,row.gait,k].join('/');
          let matched=0;
          for(let p=0;p<control.length;p+=4){
            if(control[p+3]<192)continue;
            const x=p/4%188-94+frame.originX,y=Math.floor(p/4/188)-ground+frame.originY;
            const j=(y*frame.width+x)*4;
            check(actual[j+3]>160,where+' missing paint at '+x+','+y);
            for(let t=0;t<4;t++)check(Math.abs(control[p+t]-actual[j+t])<=2,where+' registration '+p);
            matched++;
          }
          check(matched>300,where+' empty reference');
          counts.mount=(counts.mount||0)+1;
        }
      }
      window.movementBoard=async width=>{
        document.body.replaceChildren();
        const c=canvas(width,innerHeight),g=c.getContext('2d');
        document.body.append(c);
        g.fillStyle='#ebe3d4';g.fillRect(0,0,width,c.height);
        const cols=width<500?1:width<1000?2:3;
        const rows=width<500?4:width<1000?2:4;
        const w=width/cols,h=c.height/rows;
        for(let i=0;i<cols*rows;i++){
          const a=actor(i%2?6:1,suits[i%6],['standard','dark','light'][i%3]),l=CharacterIdentity.resolve(a);
          const d=[6,1,0,5,4,2,3,7][i%8],b=['highwatch-black','brine-coast-cob','cinder-draft','tideglass-grey'][i%4];
          const x=i%cols*w,y=Math.floor(i/cols)*h;
          g.fillStyle='#3a352c';g.font='12px sans-serif';g.fillText([dirs[d],b,l.sex,l.shade,l.suit].join('   '),x+12,y+18);
          const put=(f,u,v)=>g.drawImage(f,Math.round(x+u-f.originX),Math.round(y+v-f.originY));
          put(await draw(()=>CharacterField.frame(a,{row:5,source:d,frame:4})),50,h-30);
          put(await draw(()=>CharacterField.riding(l,b,d,true,i%3!==0,0,.14)),190,h-30);
          for(let j=0;j<4;j++)put(await draw(()=>CharacterField.swim(a,d,(j+.5)/4)),w-76+j%2*47,72+Math.floor(j/2)*58);
        }
      };
      return {counts,stats:CharacterField.stats(),bank:CharacterBank.status()};
    },original);
    console.log(engine.name(),base,report);
    if(output){
      fs.mkdirSync(output,{recursive:true});
      for(const [width,height] of [[390,720],[844,390],[1280,800]]){
        await page.setViewportSize({width,height});
        await page.evaluate(w=>window.movementBoard(w),width);
        await page.screenshot({path:path.join(output,engine.name()+'-'+width+'x'+height+'.png')});
      }
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
