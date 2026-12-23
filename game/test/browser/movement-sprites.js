'use strict';
const {test,expect}=require('@playwright/test');

// The suite registry shares one Playwright file with unrelated tests.
async function prepareSpriteProbe(page) {
  await page.goto('/index.html?visual_test=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof CharacterField!=='undefined'&&CharacterBank.data('mounts'));
  await page.evaluate(()=>{
    window.spriteProbe={
      actor:(combo,skinTone='standard',suit='tunic')=>({
        combo,skinTone,hairstyle:'short',hat:-1,wpn:-1,shield:-1,armorGear:'armor-'+suit
      }),
      async draw(make){
        for(let i=0;i<12;i++){
          const frame=make();
          if(frame)return frame;
          if(!CharacterBank.status().pending)break;
          await CharacterBank.wait();
        }
        throw Error('Missing field sprite '+CharacterBank.status().failed.join(','));
      }
    };
  });
}

test('movement sprites · horse contact and rider fit',async({page})=>{
  await prepareSpriteProbe(page);
  const result=await page.evaluate(async()=>{
    const {actor,draw}=window.spriteProbe;
    // Follow the opaque center at the bottom of the supporting shoe.
    // Two shoes touch at once on the first half of the walk.
    function shoe(c,back){
      const {width:w,height:h}=c;
      const pixels=c.getContext('2d').getImageData(0,0,w,h).data;
      for(let y=h-1;y>=c.originY-3;y--){
        let start=-1;
        const shoes=[];
        for(let x=0;x<=w;x++){
          const solid=x<w&&pixels[4*(y*w+x)+3]>127;
          if(solid&&start<0)start=x;
          if(!solid&&start>=0){shoes.push((start+x)/2-c.originX);start=-1}
        }
        if(shoes.length)return back?shoes[0]:shoes.at(-1);
      }
      return null;
    }
    const spreads=[],heights=[];
    for(const combo of [1,6]){
      const look=CharacterIdentity.resolve(actor(combo));
      for(const run of [false,true]){
        const step=48*(run?MountArt.stride.gallop:MountArt.stride.walk)/32;
        const positions=[];
        for(let i=0;i<32;i++){
          const c=await draw(()=>CharacterField.mount(look,'highwatch-black',6,true,run,0,(i+.5)/32));
          const x=shoe(c,!run&&i>=8&&i<16);
          if(run&&i>=8&&i<12){
            if(x!==null)throw Error('lost gallop suspension');
            continue;
          }
          if(x===null)throw Error('missing shoe at '+i);
          positions[i]=x+i*step;
          if(!run&&i===0)heights.push(c.originY-c.anchor[0]);
        }
        for(const start of [0,run?12:8,16,24]){
          const window=positions.slice(start,start===12?16:start+8);
          spreads.push(Math.max(...window)-Math.min(...window));
        }
      }
    }
    return {spreads,heights};
  });
  expect(result.spreads).toHaveLength(16);
  for(const spread of result.spreads)expect(spread).toBeLessThanOrEqual(2);
  for(const height of result.heights){
    expect(height).toBeGreaterThan(100);
    expect(height).toBeLessThan(120);
  }
});

test('movement sprites · swimming and rescue remain independent',async({page})=>{
  await prepareSpriteProbe(page);
  const result=await page.evaluate(async()=>{
    const {actor,draw}=window.spriteProbe;
    let checked=0;
    for(const combo of [1,6])for(let d=0;d<8;d++){
      const a=actor(combo,['dark','standard','light'][d%3],['tunic','robe','plate','chain','knight','leather'][d%6]);
      const keys=new Set();
      for(let k=0;k<4;k++){
        const phase=(k+.5)/4;
        const play=()=>CharacterField.swim(a,d,phase);
        const ship=()=>CharacterField.rescue(a,d,phase);
        await draw(d%2?play:ship);
        const c=await draw(play),r=await draw(ship);
        if(c===r||c!==CharacterField.swim(a,d,phase+3)||r!==ship())throw Error('water cache collision');
        const scale=(c.originY-c.anchor[0])/(r.originY-r.anchor[0]);
        if(Math.abs(scale-(combo===1?.726:.786))>.04)throw Error('water scale '+[combo,d,k,scale]);
        if(!Number.isInteger(c.originY)||!Number.isInteger(c.originX))throw Error('unstable water pivot');
        keys.add(c);checked++;
      }
      if(keys.size!==4)throw Error('dropped swim key');
      for(const t of [2.19,2.2,3.69]){
        const c=await draw(()=>CharacterField.rescue(a,d,t));
        if(c.gait!==(t<2.2?'swim':'rescue'))throw Error('scripted recovery changed');
      }
    }
    return checked;
  });
  expect(result).toBe(64);
});

test('movement sprites · turns and cache recovery',async({page})=>{
  await prepareSpriteProbe(page);
  const result=await page.evaluate(async()=>{
    const {actor,draw}=window.spriteProbe;
    const man=CharacterIdentity.resolve(actor(1)),woman=CharacterIdentity.resolve(actor(6,'dark','robe'));
    // Hold the decoder for three successive draws on each switch. The audit
    // path must still report missing artwork and the player must stay seated.
    const highwatch='highwatch-black',original=CharacterBank.image;
    const ride=(d,run,k)=>CharacterField.riding(man,highwatch,d,true,run,0,k/32);
    let prior=await draw(()=>ride(7,false,31));
    for(const [d,run] of [[7,true],[6,true],[2,false]]){
      try{
        CharacterBank.image=()=>null;
        for(let k=0;k<3;k++){
          if(CharacterField.mount(man,highwatch,d,true,run,0,k/32))throw Error('unexpected ready pose');
          if(ride(d,run,k)!==prior)throw Error('unmounted during decode');
        }
      }finally{CharacterBank.image=original}
      const next=await draw(()=>CharacterField.mount(man,highwatch,d,true,run,0,3/32));
      if(next===prior||ride(d,run,3)!==next)throw Error('stale mounted pose after decode');
      prior=next;
    }
    try{
      CharacterBank.image=()=>null;
      if(CharacterField.riding(woman,highwatch,7,true,true,0,0))throw Error('previous rider leaked');
      ride(2,false,3);
      if(CharacterField.riding(man,'cinder-draft',7,true,true,0,0))throw Error('previous breed leaked');
    }finally{CharacterBank.image=original}
    const initial=()=>CharacterField.mount(man,'brine-coast-cob',6,true,false,0,.125);
    const first=await draw(initial),pixels=first.toDataURL();
    let count=0;
    for(const breed of ['brine-coast-cob','cinder-draft','snow-elk']){
      for(const moving of [false,true])for(let d=0;d<8;d++){
        const at=(look,tack)=>CharacterField.mount(look,breed,d,moving,true,0,.375,tack);
        const wild=await draw(()=>at(null,false)),saddle=await draw(()=>at(null,true));
        const rider=await draw(()=>at(d%2?man:woman,true));
        if(!rider.mounted||new Set([wild,saddle,rider]).size!==3)throw Error('stale mount');
        for(const c of [wild,saddle,rider]){
          if(!Number.isInteger(c.originX)||!Number.isInteger(c.originY))throw Error('fractional ground');
        }
        if(breed==='snow-elk'&&Math.abs(wild.originY-wild.height)>32)throw Error('bareback baseline');
        count++;
      }
    }
    const next=await draw(initial);
    return {count,same:next.toDataURL()===pixels,stats:CharacterField.stats()};
  });
  expect(result.count).toBe(48);
  expect(result.same).toBe(true);
  expect(result.stats.bytes).toBeLessThanOrEqual(result.stats.budgetBytes);
  expect(result.stats.frames).toBeLessThanOrEqual(result.stats.limit);
});
