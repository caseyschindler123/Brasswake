const { openOwnedDeed, estatePreview, cancelEstatePreview } = require('./estate-site-fixture');
const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot } = require('./flow');
const { drivePath } = require('./movement');

module.exports = ({surface}) => {
  // Compare entire windows and rooflines on the original fixed-scale canvas.
  // Only these composition tests opt out of the player's default zoom.
  async function useCatalogScale(page) {
    await page.addInitScript(()=>localStorage.setItem('brasswake.visibility', JSON.stringify({zoom:100})));
  }
  test('household windows show moving residents on the actual furnished floor',async({page},info)=>{
    test.setTimeout(125000);
    const phone=info.project.name.startsWith('phone');
    await useCatalogScale(page);
    // The desktop frame checks all three floors together. Keep enough height
    // for the top windows when the exploration HUD is present.
    if(!phone)await page.setViewportSize({width:1280,height:1050});
    const frame=await surface(page);
    const site=await frame.evaluate(()=>{
      const blueprint=Estates.plan('8-manor'),{world,movementTile,movementClear}=Scene.debug();
      const eligible=[];
      for(const [x,y] of estateFixtureSites(1,230,2)){
        const q=Scene.estateFits({kind:'house',blueprint,x,y});
        if(q.why)continue;
        const gate=Estates.xy(q.entrance),[gx,gy]=gate;
        const observer=[x+blueprint.w-1,y+blueprint.h+3];
        // Keep the original camera offset and require a dry walking route to the door.
        const frontage=[gate,[gx,gy+1],[gx,gy+2],[gx,gy+3]];
        const step=Math.sign(observer[0]-gx);
        for(let px=gx;px!==observer[0];){
          px+=step;
          frontage.push([px,observer[1]]);
        }
        if(frontage.some(([ax,ay],i)=>{
          const cell=ay*world.w+ax,previous=frontage[i-1]||frontage[i];
          return world.t[cell]>1||!world.seen[cell]||movementTile(ax,ay)||!movementClear(...previous,ax,ay);
        }))continue;
        const clutter=world.props.filter(p=>p.x>=x-1&&p.x<=x+blueprint.w+4&&p.y>=y-1&&p.y<=y+blueprint.h+4).length;
        eligible.push({x,y,q,observer,clutter});
        if(clutter===0||eligible.length===30)break;
      }
      const site=eligible.sort((a,b)=>a.clutter-b.clutter)[0];
      if(!site)throw Error('No dry window fixture site with a walkable entrance and south frontage near Tallyport');
      const {x,y,q,observer}=site,{w,h}=blueprint;
      Scene.addHome({id:'window-house',blueprint:blueprint.id,layout:2,householdLayout:1,x,y,w,h,
        r:Scene.estateRegion(x,y),land:q.cells,gate:q.gate,chest:[],cleared:Object.fromEntries(q.objects.map(o=>[o.id,o]))});
      Scene.hop(...observer);
      const look={fx:x+w-4,fy:y+h-5};
      Scene.FX.viewport({},look);
      return {x,y,w,h,look,observer};
    });
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(site.observer);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    const empty=await frame.evaluate(look=>{
      Scene.FX.viewport({},look);
      Scene.debug().draw();return Scene.debug().householdWindows();
    },site.look);
    if(info.project.name==='desktop-chromium')expect(new Set(empty.samples.map(s=>s.floor))).toEqual(new Set([0,1,2]));
    expect(new Set(empty.samples.map(s=>s.side))).toEqual(new Set(['east','south']));
    expect(empty.samples.every(s=>s.actors===0&&s.furnishings>0)).toBe(true);
    expect(empty.bytes).toBeGreaterThan(0);
    expect(empty.bytes).toBeLessThanOrEqual(3*1024*1024);
    // Keep the live renderer from continuously redrawing while WebKit
    // composites each proof, including the two distinct motion frames.
    const capture=async(name,focus=null,edges={})=>{
      await frame.evaluate(({focus,edges})=>{Scene.pause();if(focus)Scene.FX.viewport(edges,focus);Scene.debug().draw();},{focus,edges});
      try{await screenshot(page,info,name);}
      finally{await frame.evaluate(()=>Scene.resume());}
    };
    await capture('empty-windows-both-faces',site.look);
    const closeup=async({bounds,floor},side,view,label)=>{
      const png=await frame.evaluate(({bounds,floor,side,view})=>{
        // A HUD layout frame can reset the manual proof camera between calls.
        // Draw and read the original aperture under the same camera in one turn.
        Scene.FX.viewport(view.edges,view.focus);
        const {draw,zoom,householdWindows}=Scene.debug();
        draw();
        if(!householdWindows().samples.some(s=>s.side===side&&s.floor===floor&&s.actors>0&&
          s.bounds.every((value,i)=>Math.abs(value-bounds[i])<.01)))throw Error('Resident missing from the selected window aperture');
        const cv=document.querySelector('#stage canvas.game'),stage=document.querySelector('#stage');
        const k=cv.width/Math.ceil(stage.clientWidth/zoom);
        const [l,t,r,b]=bounds;
        const thumb=document.createElement('canvas');
        thumb.width=Math.ceil((r-l+12)*5);thumb.height=Math.ceil((b-t+12)*5);
        const g=thumb.getContext('2d');g.imageSmoothingEnabled=false;
        g.drawImage(cv,(l-6)*k,(t-6)*k,(r-l+12)*k,(b-t+12)*k,0,0,thumb.width,thumb.height);
        return thumb.toDataURL('image/png').split(',')[1];
      },{bounds,floor,side,view});
      require('node:fs').writeFileSync(info.outputPath(label+'.png'),Buffer.from(png,'base64'));
      return require('node:crypto').createHash('sha256').update(png).digest('hex');
    };
    for(const side of ['east','south']){
      const view=phone?await frame.evaluate(({side,x,y,w,h})=>{
        const {P}=Scene.debug();
        const fx=x+w*(side==='east'?.96:.62),fy=y+h*(side==='south'?.96:.53);
        P.fx=side==='east'?x+w+.6:fx;P.fy=side==='south'?y+h+.6:fy;
        return {edges:{top:66},focus:{fx:2*fx-P.fx,fy:2*fy-P.fy}};
      },{side,...site}):{edges:{},focus:site.look};
      const motion=await frame.evaluate(async ({side,site:{x,y,w,h},phone,view})=>{
        Scene.FX.viewport(view.edges,view.focus);
        const {world,draw,zoom}=Scene.debug(),template=world.ents.find(e=>e.npcLook&&!e.hidden);
        const stage=document.querySelector('#stage');
        const shown=s=>s.bounds[0]>8&&s.bounds[1]>8&&s.bounds[2]<stage.clientWidth/zoom-8&&s.bounds[3]<stage.clientHeight/zoom-8;
        const old=world.ents.findIndex(e=>e.id==='window-resident');
        if(old>=0)world.ents.splice(old,1);
        const b=world.blds.find(b=>b.home?.id==='window-house');
        const levels=side==='east'?[1,0,2]:[0,1,2];
        const actor={...template,id:'window-resident',kind:'folk',solid:0,sv:0,hidden:false,ax:0,ay:0,
          venueFloor:null,tx:null,ty:null,busy:false,wander:0,chase:0};
        world.ents.push(actor);
        // The synchronous search cannot load a cold outfit between poses.
        const {npcPose,npcFrame}=Scene.debug();
        const pose=npcPose(actor,true);
        for(let i=0;i<12&&!npcFrame(actor.npcLook,pose);i++)await CharacterBank.wait();
        if(!npcFrame(actor.npcLook,pose))throw Error('Window resident did not load');
        Scene.FX.viewport(view.edges,view.focus);
        const inspectPose=(floor,dx,dy)=>{
          const flight=floor?b.estateStairs[floor-1]:null;
          if(flight&&!flight.room)return null;
          actor.venueFloor=flight;
          const solid=(ax,ay)=>flight?flight.room.solid[(Math.round(ay)-y)*w+Math.round(ax)-x]:world.solid[Math.round(ay)*world.w+Math.round(ax)];
          const ax=x+dx,ay=y+dy, next=[ax+(side==='south'?.22:0),ay+(side==='east'?.22:0)];
          if(solid(ax,ay)||solid(...next))return null;
          Object.assign(actor,{x:ax,y:ay,fx:ax,fy:ay});
          draw();
          const opening=Scene.debug().householdWindows().samples.find(s=>s.floor===floor&&s.side===side&&s.upperBody&&shown(s));
          if(!opening)return null;
          Object.assign(actor,{fx:next[0],fy:next[1]});
          draw();
          if(!Scene.debug().householdWindows().samples.some(s=>s.floor===floor&&s.side===side&&s.actors&&shown(s)&&
            s.bounds.every((value,i)=>Math.abs(value-opening.bounds[i])<.01)))return null;
          Object.assign(actor,{fx:ax,fy:ay});
          draw();
          return {from:[ax,ay],next,bounds:opening.bounds,floor,blocked:!Scene.debug().householdWindowReach(actor)};
        };
        // Include sub-tile positions close to each sill. The W34 torso
        // can miss the aperture between the coarse grid's last two samples.
        for(const offset of side==='east'?[[10.4,1.16],[10.2,1.1]]:[[6.1,6.46],[6,6.35]]){
          const pose=inspectPose(1,...offset);
          if(pose)return pose;
        }
        for(const floor of levels){
          for(let dy=.75;dy<h-1;dy+=.35)for(let dx=.75;dx<w-1;dx+=.35){
            const pose=inspectPose(floor,dx,dy);
            if(pose)return pose;
          }
        }
        throw Error('No visible walkable route for '+side);
      },{side,site,phone,view});
      expect(motion.blocked).toBe(true);
      await capture(side+'-resident-start',view.focus,view.edges);
      const first=await closeup(motion,side,view,side+'-window-start-detail');
      await frame.evaluate(async ({from,next})=>{
        const {world,draw}=Scene.debug(),actor=world.ents.find(e=>e.id==='window-resident');
        actor.tx=next[0];actor.ty=next[1];
        await new Promise(resolve=>{
          const start=performance.now();
          function tick(now){
            const p=Math.min(1,(now-start)/420);
            actor.fx=from[0]+(next[0]-from[0])*p;actor.fy=from[1]+(next[1]-from[1])*p;
            actor.wd=(actor.wd||0)+.06;
            draw();
            if(p<1)requestAnimationFrame(tick);else resolve();
          }
          requestAnimationFrame(tick);
        });
        actor.tx=actor.ty=null;
      },motion);
      expect(await frame.evaluate(side=>Scene.debug().householdWindows().samples.some(s=>s.side===side&&s.actors>0),side)).toBe(true);
      await capture(side+'-resident-after-420ms',view.focus,view.edges);
      expect(await closeup(motion,side,view,side+'-window-after-420ms-detail')).not.toBe(first);
    }
    if(phone)await frame.evaluate(({x,y,w,h,look})=>{
      const {P,draw}=Scene.debug();
      P.fx=x+w-1;P.fy=y+h+3;
      Scene.FX.viewport({},look);
      draw();
    },site);
    const startZoom=await frame.evaluate(()=>Scene.debug().zoom);
    await frame.evaluate(()=>{
      const canvas=document.querySelector('#stage canvas.game'), rect=canvas.getBoundingClientRect();
      canvas.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY:-36,
        clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2}));
    });
    await expect.poll(()=>frame.evaluate(()=>Scene.debug().zoom)).not.toBe(startZoom);
    await capture('occupied-fractional-zoom');
    const profile=await frame.evaluate(async()=>{
      const samples=await new Promise(resolve=>{
        const ticks=[];
        function measure(now){ticks.push(now);if(ticks.length===46)resolve(ticks);else requestAnimationFrame(measure);}
        requestAnimationFrame(measure);
      });
      const frames=samples.slice(1).map((t,i)=>t-samples[i]).sort((a,b)=>a-b);
      return {medianMs:frames[Math.floor(frames.length/2)],p95Ms:frames[Math.floor(frames.length*.95)],
        ...(({bytes,entries})=>({bytes,entries}))(Scene.debug().householdWindows())};
    });
    expect(profile.bytes).toBeLessThanOrEqual(3*1024*1024);
    require('node:fs').writeFileSync(info.outputPath('window-profile.json'),JSON.stringify(profile,null,2));
    await capture('same-room-exterior');
    const drift=await frame.evaluate(({x,y,w,h,look})=>{
      const {world,P,draw}=Scene.debug(), b=world.blds.find(o=>o.home?.id==='window-house'),d=b.plan.doors[0];
      // Saving and layout refreshes can reset the fixture's manual focus.
      // Compare both measurements under an explicitly set camera focus.
      Scene.FX.viewport({},look);
      draw();
      const exterior=[(P.fx+look.fx)/2,(P.fy+look.fy)/2], before=Scene.projectGround(x+w,y+h);
      P.x=P.fx=x+d.inside.x;P.y=P.fy=y+d.inside.y;
      Scene.FX.viewport({}, {fx:2*exterior[0]-P.fx,fy:2*exterior[1]-P.fy});
      draw();
      const after=Scene.projectGround(x+w,y+h);
      return Math.hypot(after[0]-before[0],after[1]-before[1]);
    },site);
    if(info.project.name==='desktop-chromium')expect(drift).toBeLessThan(3);
    expect(await frame.evaluate(()=>Scene.debug().householdWindows().samples.length)).toBe(0);
    await capture('same-room-cutaway');
    if(phone){
      await page.setViewportSize({width:390,height:720});
      await frame.evaluate(({x,y,w,h,look})=>{
        const {P,draw}=Scene.debug();
        P.x=P.fx=x+w-1;P.y=P.fy=y+h+3;
        Scene.FX.viewport({},look);
        draw();
      },site);
      await capture('portrait-390x720-window-frontage');
    }
  });
  test('estate shutters keep solid edges on both street faces at native and fractional zoom',async({page},info)=>{
    test.setTimeout(155000);
    const frame=await surface(page);
    const errors=observeErrors(page);
    const take=async(item,name)=>{
      const png=await frame.evaluate(({bounds:[l,t,r,b]})=>{
        const {zoom}=Scene.debug(),stage=document.querySelector('#stage'),game=stage.querySelector('canvas.game');
        const scale=game.width/Math.ceil(stage.clientWidth/zoom), pad=12;
        const width=r-l+pad*2,height=b-t+pad*2;
        const brush=document.createElement('canvas');brush.width=Math.ceil(width*4);brush.height=Math.ceil(height*4);
        const g=brush.getContext('2d');g.imageSmoothingEnabled=false;
        g.drawImage(game,(l-pad)*scale,(t-pad)*scale,width*scale,height*scale,0,0,brush.width,brush.height);
        return brush.toDataURL().split(',')[1];
      },item);
      require('node:fs').writeFileSync(info.outputPath(name+'.png'),Buffer.from(png,'base64'));
    };
    const zoomBy=deltaY=>frame.evaluate(deltaY=>{
      const canvas=document.querySelector('#stage canvas.game'),r=canvas.getBoundingClientRect();
      canvas.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY,
        clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
    },deltaY);
    const homeZoom=await frame.evaluate(()=>Scene.debug().zoom);
    const proof=[];
    for(const [blueprint,mount] of [['8-manor','open'],['2-manor','rain'],['5-manor','partly']]){
      await frame.evaluate(blueprint=>{
        Scene.dropHome('shutter-proof');
        const {world,draw}=Scene.debug(),plan=Estates.plan(blueprint);
        const sites=Array.from(estateFixtureSites(1,140,6));
        const candidates=sites.flatMap(([x,y])=>{
          const quote=Scene.estateFits({kind:'house',blueprint:plan,x,y});
          if(quote.why)return [];
          const nearby=world.props.filter(p=>p.x>=x-4&&p.x<=x+plan.w+8&&p.y>=y-3&&p.y<=y+plan.h+9);
          return [{x,y,quote,clutter:nearby.length}];
        }).sort((a,b)=>a.clutter-b.clutter);
        if(!candidates.length)throw Error('No dry shutter proof site');
        const {x,y,quote}=candidates[0];
        Scene.addHome({id:'shutter-proof',blueprint,layout:2,householdLayout:1,x,y,w:plan.w,h:plan.h,
          r:Scene.estateRegion(x,y),land:quote.cells,gate:quote.gate,chest:[],
          cleared:Object.fromEntries(quote.objects.map(o=>[o.id,o]))});
        Scene.hop(x+plan.w-1,y+plan.h+3);
        Scene.FX.viewport({}, {fx:x+plan.w-4,fy:y+plan.h-5});
        draw();
      },blueprint);
      await frame.waitForFunction(()=>Scene.debug().viewSettled);
      for(const magnification of ['normal','fractional']){
        const previousZoom=await frame.evaluate(()=>Scene.debug().zoom);
        for(const side of ['east','south']){
          const capture=await frame.evaluate(({side,mount})=>{
            const {zoom,draw,world,P}=Scene.debug();
            const home=world.blds.find(b=>b.home?.id==='shutter-proof');
            const stage=document.querySelector('#stage'),width=stage.clientWidth/zoom,height=stage.clientHeight/zoom;
            function inspect(along,rise){
              const x=home.x+home.w*(side==='east'?.96:along)-rise;
              const y=home.y+home.h*(side==='south'?.96:along)-rise;
              // Keep the observer just outside this frontage so the tighter
              // camera can follow the secondary focus without raising a cutaway.
              P.fx=side==='east'?home.x+home.w+.65:x;
              P.fy=side==='south'?home.y+home.h+.65:y;
              Scene.FX.viewport({}, {fx:2*x-P.fx,fy:2*y-P.fy});
              draw();
              return Scene.debug().householdWindows().shutters.filter(s=>s.id==='shutter-proof'
                &&s.side===side&&s.mount===mount&&(mount!=='open'||s.large)
                &&s.bounds[0]>12&&s.bounds[1]>12&&s.bounds[2]<width-12&&s.bounds[3]<height-12);
            }
            // A wider view can crop the edge-on leaf on one side of a bay.
            for(const rise of [0,2.4,4.8,-1.5])for(const along of [.54,.34,.72,.18,.83]){
              const leaves=inspect(along,rise);
              if(leaves.some(s=>mount!=='open'||s.faceWidth/s.edgeWidth<3.2))return {zoom,leaves};
            }
            return {zoom,leaves:[]};
          },{side,mount});
          const leaves=capture.leaves.filter(s=>s.side===side&&s.mount===mount&&(mount!=='open'||s.large));
          const item=leaves.sort((a,b)=>a.faceWidth/a.edgeWidth-b.faceWidth/b.edgeWidth||a.floor-b.floor)[0];
          if(!item&&mount==='partly')continue;
          expect(item,blueprint+' '+side+' '+magnification).toBeTruthy();
          expect(item.edgeWidth*capture.zoom).toBeGreaterThan(1.3);
          if(mount==='open')expect(item.faceWidth/item.edgeWidth).toBeLessThan(3.2);
          await take(item,[mount,side,magnification].join('-'));
          proof.push({blueprint,magnification,zoom:capture.zoom,...item});
        }
        if(magnification==='normal'){
          if(blueprint!=='5-manor')await screenshot(page,info,blueprint+'-street');
          await zoomBy(-36);
          await expect.poll(()=>frame.evaluate(()=>Scene.debug().zoom)).not.toBe(previousZoom);
        }else{
          await zoomBy(36);
          await expect.poll(()=>frame.evaluate(()=>Scene.debug().zoom)).toBeCloseTo(homeZoom,4);
        }
      }
    }
    expect(proof.some(p=>p.mount==='partly')).toBe(true);
    expect(new Set(proof.filter(p=>p.mount==='open').map(p=>p.side)).size).toBe(2);
    require('node:fs').writeFileSync(info.outputPath('shutter-depth.json'),JSON.stringify(proof,null,2));
    expect(errors).toEqual([]);
  });
  test('estate roofs follow parcel climate and match the site preview',async({page},info)=>{
    test.setTimeout(155000);
    const frame=await surface(page);
    const errors=observeErrors(page);
    for(const [blueprint,region,snow,wet] of [['7-homestead',7,true,false],['7-homestead',1,false,false],
      // On the first spring day both northern regions still carry winter snow.
      ['1-cottage',7,true,false],['2-cottage',2,false,true],['8-homestead',8,true,false]]){
      const site=await frame.evaluate(({blueprint,region})=>{
        Scene.dropHome('climate-roof');
        const plan=Estates.plan(blueprint),[cx,cy]=Scene.towns()[region],{world,movementTile}=Scene.debug();
        const safeEntrance=([ex,ey])=>{
          if(movementTile(ex,ey))return false;
          const patrol=world.terr.some(t=>t.agg&&
            Math.hypot(t.x-ex,t.y-ey)<(t.camp?2:(t.rad||7)+2)+8);
          const hostile=world.ents.some(e=>!e.dead&&!e.hidden&&(e.agg||e.chase>0)&&
            Math.hypot(e.fx-ex,e.fy-ey)<10);
          return !patrol&&!hostile;
        };
        const sites=[];
        for(let radius=16;radius<(region===2?205:145)&&sites.length<30;radius+=2){
          for(let off=-radius;off<=radius;off+=2)for(const [x,y] of
            [[cx-radius,cy+off],[cx+radius,cy+off],[cx+off,cy-radius],[cx+off,cy+radius]]){
            if(Scene.estateRegion(x,y)!==region)continue;
            const quote=Scene.estateFits({kind:'house',blueprint:plan,x,y});
            // Keep the roof observer on a walkable entrance outside hostile patrol reach.
            const entrance=quote.why?null:Estates.xy(quote.entrance);
            if(!entrance||!safeEntrance(entrance))continue;
            const clutter=world.props.filter(p=>p.x>=x-3&&p.x<x+plan.w+7&&p.y>=y-3&&p.y<y+plan.h+8).length;
            sites.push({x,y,quote,clutter,entrance});
          }
        }
        sites.sort((a,b)=>a.clutter-b.clutter||a.quote.price-b.quote.price);
        if(!sites.length)throw Error('No roof proof parcel with a safe entrance in region '+region);
        const {x,y,quote,entrance}=sites[0];
        const hp=__bw.S.hp;
        Scene.hop(...entrance);
        const {P}=Scene.debug();
        Scene.FX.viewport({}, {fx:2*(x+plan.w*.51)-P.fx,fy:2*(y+plan.h*.44)-P.fy});
        return {x,y,quote,entrance,hp};
      },{blueprint,region});
      await frame.waitForFunction(()=>Scene.debug().viewSettled);
      expect(await frame.evaluate(()=>Scene.pos())).toEqual(site.entrance);
      const sample=await frame.evaluate(({blueprint,site:{x,y,quote}})=>{
        const plan=Estates.plan(blueprint),{draw}=Scene.debug();
        Scene.ghost({kind:'house',blueprint:plan,x,y,w:plan.w,h:plan.h});
        draw();
        return Scene.debug().householdWindows().roofs.find(r=>r.id==='site-preview');
      },{blueprint,site});
      expect(sample).toEqual({id:'site-preview',blueprint,snow,wet});
      if(info.project.name==='desktop-chromium')await screenshot(page,info,blueprint+'-region-'+region+'-preview');
      const occupied=await frame.evaluate(({blueprint,region,site:{x,y,quote}})=>{
        const plan=Estates.plan(blueprint),{draw}=Scene.debug();
        Scene.ghost(null);
        Scene.addHome({id:'climate-roof',blueprint,layout:2,householdLayout:1,x,y,w:plan.w,h:plan.h,
          r:region,land:quote.cells,gate:quote.gate,chest:[],
          cleared:Object.fromEntries(quote.objects.map(o=>[o.id,o]))});
        draw();
        return Scene.debug().householdWindows().roofs.find(r=>r.id==='climate-roof');
      },{blueprint,region,site});
      expect(occupied).toEqual({...sample,id:'climate-roof'});
      await frame.waitForFunction(()=>Scene.debug().viewSettled);
      await screenshot(page,info,blueprint+'-region-'+region+'-built');
      expect(await frame.evaluate(()=>__bw.S.hp)).toBe(site.hp);
    }
    await frame.evaluate(()=>{Scene.ghost(null);Scene.dropHome('climate-roof');});
    expect(errors).toEqual([]);
  });
  test('Brackwater timber homes use the raised sill during native entry and exit',async({page},info)=>{
    test.setTimeout(110000);
    const frame=await surface(page);
    const site=await frame.evaluate(()=>{
      const blueprint=Estates.plan('2-cottage'), candidates=estateFixtureSites(1);
      for(const [x,y] of candidates){
        const q=Scene.estateFits({kind:'house',blueprint,x,y});
        if(q.why)continue;
        const home={id:'raised-home',name:'Brackwater cottage',blueprint:blueprint.id,layout:2,householdLayout:1,
          x,y,w:blueprint.w,h:blueprint.h,r:Scene.estateRegion(x,y),land:q.cells,gate:q.gate,chest:[],
          cleared:Object.fromEntries(q.objects.map(o=>[o.id,o]))};
        __bw.S.homes.push(home);
        Scene.addHome(home);
        const b=Scene.debug().world.blds.find(b=>b.home?.id===home.id);
        const d=b.plan.doors[0],global=p=>[x+p.x,y+p.y];
        Scene.hop(...global(d.outside));
        __bw.save();
        return {outside:global(d.outside),door:global(d),inside:global(d.inside),height:b.householdEntry.deck};
      }
      throw Error('No raised estate fixture site');
    });
    const elevation=()=>frame.evaluate(()=>Scene.debug().householdHeight());
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    expect(await elevation()).toBeLessThan(site.height);
    await screenshot(page,info,'brackwater-timber-approach');
    await drivePath(frame,[site.door,site.inside],false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(site.inside);
    expect(await elevation()).toBeCloseTo(site.height,2);
    await screenshot(page,info,'brackwater-raised-sill-interior');
    await drivePath(frame,[site.door,site.outside],false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(site.outside);
    expect(await elevation()).toBeLessThan(site.height);
    expect(await frame.evaluate(()=>Scene.venueState())).toBeNull();
    expect(await frame.evaluate(()=>{
      const account=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
      return account?.v===10&&account.worlds[account.world].homes.some(home=>home.id==='raised-home'&&home.layout===2);
    })).toBe(true);
  });
  test('a legacy deed uses its street doorstep and returns through the interior exit',async({page},info)=>{
    const errors=observeErrors(page),frame=await surface(page);
    const {lot,restored,doorstep,approach}=await frame.evaluate(()=>{
      const {world,movementClear,movementTile}=Scene.debug();
      const lot=Array.from(estateFixtureSites(1)).find(([x,y])=>{
        const doorX=x+1,doorY=y+3;
        // Keep the doorstep test outside patrol reach so the contact is the cottage.
        const patrol=world.terr.some(t=>Math.hypot(t.x-doorX,t.y-doorY)<(t.camp?2:(t.rad||7)+2)+8);
        const visitor=world.ents.some(e=>(e.wander||e.adventurer||e.agg)&&Math.hypot(e.x-doorX,e.y-doorY)<10);
        return !patrol&&!visitor&&!Scene.homeFits(x,y,3,2)&&!movementTile(doorX,doorY)&&
          movementClear(doorX,doorY,doorX,doorY-1);
      });
      if(!lot)throw Error('No clear, quiet legacy cottage fixture lot');
      const [x,y]=lot,id='legacy-door-proof',r=Scene.estateRegion(x,y);
      const home={id,name:'Legacy Cottage',x,y,r,w:3,h:2,shape:0,mat:0,chest:[]};
      __bw.S.homes.push(home);
      Scene.restoreHomes(__bw.S.homes);
      const doorstep=Scene.homeDoor(id);
      const approach=[x+1,y+3];
      Scene.hop(...approach);
      return {lot,restored:[home.x,home.y],doorstep,approach};
    });
    expect(restored).toEqual(lot);
    expect(doorstep).toEqual(approach);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(doorstep);
    await screenshot(page,info,'legacy-deed-doorstep');
    const contact=frame.locator('#world-contact');
    await expect(contact).toHaveAccessibleName('Legacy Cottage');
    await contact.click();
    const manage=frame.locator('[data-menu-page="estate.manage"]');
    await manage.getByRole('button',{name:'Enter house',exact:true}).click();
    await frame.waitForFunction(()=>Scene.debug().map.estateRoom?.id==='legacy-door-proof');
    await manage.getByRole('button',{name:'Close',exact:true}).click();
    await expect(manage).toBeHidden();
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    const interior=await frame.evaluate(()=>{
      const {map}=Scene.debug();
      return {entry:map.entry,at:Scene.pos(),fittings:map.blds[0].furniture.map(item=>item.p.split('_').at(-1))};
    });
    expect(interior.at).toEqual(interior.entry);
    expect(interior.fittings).toEqual(expect.arrayContaining(['chest','rtable','stool','rug','bed']));
    const [x,y]=interior.entry, floor=[x,y-1];
    await drivePath(frame,[floor],false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(floor);
    await drivePath(frame,[interior.entry],false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(interior.entry);
    await expect(contact).toHaveAccessibleName('Exit house');
    await screenshot(page,info,'legacy-deed-interior-exit');
    await contact.click();
    await expect.poll(()=>frame.evaluate(()=>{
      const {map,world}=Scene.debug();
      const account=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
      const saved=account.worlds[account.world];
      return {street:map===world,at:Scene.pos(),interior:saved.slots[saved.cur].interior??null,
        era:account.era,home:saved.homes.some(home=>home.id==='legacy-door-proof')};
    })).toEqual({street:true,at:doorstep,interior:null,era:1,home:true});
    expect(errors).toEqual([]);
  });
  test('household wall material is continuous across depth slices at native and fractional zoom',async({page},info)=>{
    const frame=await surface(page);
    const results=await frame.evaluate(async()=>{
      const results=[];
      for(const brick of [false,true])for(const scale of [1,.83,1.26]){
        const canvas=document.createElement('canvas');
        canvas.width=280;canvas.height=210;
        const proof=await Scene.householdSeamProof(canvas,scale,brick);
        results.push({scale,brick,proof,png:canvas.toDataURL('image/png').split(',')[1]});
      }
      return results;
    });
    for(const {scale,brick,proof,png} of results){
      if(info.project.name==='desktop-chromium')require('node:fs').writeFileSync(
        info.outputPath('continuous-'+(brick?'brick':'wall')+'-'+scale+'.png'),Buffer.from(png,'base64'));
      expect(proof.samples).toBeGreaterThan(100);
      expect(proof.missing).toBe(0);
      expect(proof.mean).toBeLessThanOrEqual(2);
      expect(proof.max).toBeLessThanOrEqual(24);
    }
  });
  test('diagonal households render all 33 blueprints and assemble every furnished floor', async ({page},info)=>{
    test.skip(info.project.name!=='desktop-chromium','The catalog uses a fixed desktop canvas and scale.');
    test.setTimeout(process.env.BW_HOUSEHOLD_EVIDENCE==='1'?420000:240000);
    const errors=observeErrors(page);
    await useCatalogScale(page);
    const frame=await surface(page);
    await page.setViewportSize({width:3150,height:2500});
    const {catalog,site}=await frame.evaluate(()=>{
      const candidates=Array.from(estateFixtureSites(1));
      const site=candidates.find(([x,y])=>Estates.catalog.every(blueprint=>!Scene.estateFits({kind:'house',blueprint,x,y}).why));
      if(!site)throw Error('No common site for all estate blueprints');
      return {catalog:Estates.catalog.map(blueprint=>({id:blueprint.id,floors:blueprint.floors,
        quote:Scene.estateFits({kind:'house',blueprint,x:site[0],y:site[1]})})),site};
    });
    await frame.evaluate(([x,y])=>Scene.warp(x+7,y+15),site);
    await frame.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:40000});
    const records=[];
    for(const {id,floors,quote} of catalog){
      const record=await frame.evaluate(({id,site:[x,y],quote:q})=>{
        const blueprint=Estates.plan(id);
        if(q.why)throw Error(id+': '+q.why);
        const h={id:'diagonal-catalog',name:id,layout:2,householdLayout:1,blueprint:id,x,y,
          w:blueprint.w,h:blueprint.h,shape:blueprint.shape,r:Scene.estateRegion(x,y),
          land:q.cells,gate:q.gate,chest:[],cleared:Object.fromEntries(q.objects.map(o=>[o.id,o]))};
        Scene.addHome(h);
        const b=Scene.debug().world.blds.find(candidate=>candidate.home?.id===h.id);
        if(!b.foundation?.edges.some(edge=>edge.door))throw Error(id+' is missing its doorway trace');
        return {id,width:h.w,depth:h.h,door:b.plan.doors[0].x,stairs:b.estateStairs.length};
      },{id,site,quote});
      expect(record.stairs).toBe(floors-1);
      await frame.evaluate(({site:[x,y],width,depth})=>{
        const {P,draw}=Scene.debug();
        P.x=P.fx=x+Math.floor(width/2);P.y=P.fy=y+depth+3;
        draw();
      },{site,width:record.width,depth:record.depth});
      const clip=await frame.evaluate(({site:[x,y],width,depth,floors})=>{
        const zoom=Scene.debug().zoom, viewport=document.querySelector('#stage').getBoundingClientRect();
        if(zoom!==3)throw Error('The estate catalog needs the 100% desktop camera.');
        const points=[[x,y],[x+width,y],[x+width,y+depth],[x,y+depth]].map(p=>Scene.projectGround(...p));
        const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
        const left=Math.floor(viewport.left+Math.min(...xs)-5*zoom);
        const top=Math.floor(viewport.top+Math.min(...ys)-(28+(floors-1)*38+depth*7)*zoom);
        const right=Math.ceil(viewport.left+Math.max(...xs)+5*zoom);
        const bottom=Math.ceil(viewport.top+Math.max(...ys)+7*zoom);
        return {x:left,y:top,width:right-left,height:bottom-top};
      },{site,width:record.width,depth:record.depth,floors});
      const windows=await frame.evaluate(()=>{
        const {samples,shutters}=Scene.debug().householdWindows();
        const opened=[...samples,...shutters].filter(w=>w.id==='diagonal-catalog');
        return [...new Set(opened.map(w=>[w.floor,w.side].join(':')))].sort();
      });
      expect(new Set(windows.map(w=>Number(w[0])))).toEqual(new Set(Array.from({length:floors},(_,i)=>i)));
      expect(windows.some(w=>w.endsWith('south'))).toBe(true);
      expect(windows.some(w=>w.endsWith('east'))).toBe(true);
      record.windows=windows;
      if(id==='8-castle'){
        record.upperLights=await frame.evaluate(()=>{
          const samples=Scene.debug().householdWindows().samples.filter(w=>w.id==='diagonal-catalog'&&w.floor>0&&w.light);
          return [...new Set(samples.map(w=>[w.floor,w.side,w.light].join(':')))].sort();
        });
        for(const floor of [1,2])for(const side of ['south','east']){
          const face=record.upperLights.filter(key=>key.startsWith(floor+':'+side+':'));
          expect(face.length).toBeGreaterThanOrEqual(2);
        }
        for(const light of ['lancet','paired','gallery'])
          expect(record.upperLights.some(key=>key.endsWith(':'+light))).toBe(true);
      }
      expect(clip.x).toBeGreaterThan(0);
      expect(clip.y).toBeGreaterThan(0);
      expect(clip.x+clip.width).toBeLessThan(page.viewportSize().width-190);
      expect(clip.y+clip.height).toBeLessThan(page.viewportSize().height);
      const png=await frame.evaluate(({x,y,width,height})=>{
        const game=document.querySelector('#stage canvas.game'), bounds=game.getBoundingClientRect();
        const dx=game.width/bounds.width, dy=game.height/bounds.height;
        const capture=document.createElement('canvas');
        capture.width=width;capture.height=height;
        const ctx=capture.getContext('2d');
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(game,(x-bounds.left)*dx,(y-bounds.top)*dy,width*dx,height*dy,0,0,width,height);
        return capture.toDataURL('image/png').split(',')[1];
      },clip);
      require('node:fs').writeFileSync(info.outputPath(id+'-closed.png'),Buffer.from(png,'base64'));
      await frame.evaluate(()=>Scene.dropHome('diagonal-catalog'));
      records.push({...record,quote});
    }
    await page.setViewportSize({width:1060,height:760});
    for(const record of records){
      const {id,quote}=record;
      const floors=record.stairs+1;
      const captureFloors=process.env.BW_HOUSEHOLD_EVIDENCE==='1';
      const result=await frame.evaluate(async ({id,quote,site:[x,y],floors,captureFloors})=>{
        const plan=Estates.plan(id);
        Scene.addHome({id:'diagonal-catalog',name:id,layout:2,householdLayout:1,blueprint:id,x,y,w:plan.w,h:plan.h,
          shape:plan.shape,r:Scene.estateRegion(x,y),land:quote.cells,gate:quote.gate,chest:[],
          cleared:Object.fromEntries(quote.objects.map(o=>[o.id,o]))});
        const {world,P,draw}=Scene.debug(), b=world.blds.find(candidate=>candidate.home?.id==='diagonal-catalog');
        const previous=[P.x,P.y,P.fx,P.fy,P.venueFloor];
        const counts=[], images=[], paving=[];
        const stage=document.querySelector('#stage canvas.game');
        for(let floor=0;floor<floors;floor++){
          const flight=floor?b.estateStairs[floor-1]:null;
          const door=b.plan.doors[0].inside;
          const [px,py]=flight?.landing||[x+door.x,y+door.y];
          P.x=P.fx=px;P.y=P.fy=py;P.venueFloor=flight;
          if(Scene.estateFloor()!==floor)throw Error(id+' is missing floor '+floor);
          draw();
          counts.push(flight?flight.room.blds[0].furniture.length:b.furniture.length);
          if(id==='8-castle'&&floor){
            // Sample the route-side paving itself, away from rugs and stair treads.
            const rect=stage.getBoundingClientRect();
            const pixels=stage.getContext('2d');
            const levels=[],warm=[];
            for(let v=4.1;v<7.6;v+=.29)for(let u=4.05;u<7.0;u+=.31){
              const [sx,sy]=Scene.projectGround(x+u,y+v);
              const px=Math.floor(sx*stage.width/rect.width),py=Math.floor(sy*stage.height/rect.height);
              if(px<1||py<1||px>=stage.width||py>=stage.height)continue;
              const [r,g,b,a]=pixels.getImageData(px,py,1,1).data;
              if(!a)continue;
              levels.push((r+g+b)/3);
              warm.push(r-b);
            }
            levels.sort((a,b)=>a-b);warm.sort((a,b)=>a-b);
            const percentile=(values,p)=>values[Math.floor((values.length-1)*p)];
            paving.push({count:levels.length,light:percentile(levels,.9),
              range:percentile(levels,.9)-percentile(levels,.1),warm:percentile(warm,.5)});
          }
          if(captureFloors){
            const canvas=document.createElement('canvas'), width=Math.min(stage.width,800);
            canvas.width=width;canvas.height=Math.round(width*stage.height/stage.width);
            canvas.getContext('2d').drawImage(stage,0,0,canvas.width,canvas.height);
            images.push(canvas.toDataURL('image/png').split(',')[1]);
          }
        }
        [P.x,P.y,P.fx,P.fy,P.venueFloor]=previous;
        Scene.dropHome(b.home.id);
        return {counts,images,paving};
      },{floors,site,id,quote,captureFloors});
      const finished=result.counts;
      result.images.forEach((png,floor)=>require('node:fs').writeFileSync(
        info.outputPath(id+'-floor-'+(floor+1)+'.png'),Buffer.from(png,'base64')));
      expect(finished.every(n=>n>=3)).toBe(true);
      if(id==='8-castle'){
        expect(result.paving).toHaveLength(2);
        for(const sample of result.paving){
          expect(sample.count).toBeGreaterThan(65);
          expect(sample.light).toBeLessThan(203);
          expect(sample.range).toBeGreaterThan(4);
          expect(sample.warm).toBeGreaterThan(12);
        }
        record.paving=result.paving;
      }
      record.furnishings=finished;
      delete record.quote;
    }
    expect(records).toHaveLength(33);
    expect(records.flatMap(r=>r.furnishings)).toHaveLength(59);
    const finishPreviews=await frame.evaluate(async()=>{
      const canvas=document.createElement('canvas');canvas.width=440;canvas.height=360;
      const output={};
      for(const id of ['1-cottage','2-manor','4-homestead','5-manor','7-homestead','8-castle']){
        await Scene.householdThumb(canvas,id);
        const first=canvas.toDataURL();
        await Scene.householdThumb(canvas,id);
        if(first!==canvas.toDataURL())throw Error('Roof finish changed between previews for '+id);
        output[id]=first.split(',')[1];
      }
      return output;
    });
    for(const [id,png] of Object.entries(finishPreviews))
      require('node:fs').writeFileSync(info.outputPath(id+'-roof-preview.png'),Buffer.from(png,'base64'));
    const catalogFile=info.outputPath('household-catalog.json');
    require('node:fs').writeFileSync(catalogFile,JSON.stringify(records,null,2));
    await info.attach('household-catalog', {path:catalogFile,contentType:'application/json'});
    expect(errors).toEqual([]);
  });

  test('an unfenced blueprint preview can move and cancel without spending',async({page},info)=>{
    test.setTimeout(115000);
    const frame=await surface(page);
    const site=await frame.evaluate(()=>{
      const blueprint=Estates.plan('1-cottage'),{world}=Scene.debug();
      for(const [x,y] of estateFixtureSites(1)){
        const q=Scene.estateFits({kind:'house',blueprint,x,y});
        if(q.why||q.objects.length)continue;
        // Keep the footprint and its setback clear while the native placement UI opens.
        const distanceToSite=(px,py)=>Math.hypot(
          Math.max(x-1-px,0,px-(x+blueprint.w)),
          Math.max(y-1-py,0,py-(y+blueprint.h)));
        const patrol=world.terr.some(t=>distanceToSite(t.x,t.y)<(t.camp?2:(t.rad||7)+2)+8);
        const visitor=world.ents.some(e=>(e.wander||e.adventurer||e.agg)&&distanceToSite(e.x,e.y)<10);
        if(patrol||visitor)continue;
        const [a,b]=Estates.xy(q.entrance),front=[a,b+2];
        if(world.solid[front[1]*world.w+front[0]])continue;
        __bw.S.deeds=[{blueprint:blueprint.id,uid:'unfenced-cottage'}];
        __bw.S.gold=5000;
        Scene.warp(...front);
        return [x,y];
      }
      throw Error('No valid unfenced placement fixture');
    });
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    await frame.locator('#nav [data-t=bag]').click();
    const coach=frame.locator('#coach [data-a=coachok]');
    if(await coach.isVisible())await coach.click();
    await openOwnedDeed(frame,'unfenced-cottage');
    // The default preview can already be at the selected site, so move it away and back.
    for(const target of [[site[0],site[1]-1],site]){
      const point=await frame.evaluate(([x,y])=>{
        Scene.debug().draw();
        return Scene.projectGround(x+2.63,y+2.63);
      },target);
      const stage=await frame.locator('#stage').boundingBox(),px=stage.x+point[0],py=stage.y+point[1];
      if(info.project.use.hasTouch)await page.touchscreen.tap(Math.round(px),Math.round(py));
      else await page.mouse.click(px,py);
      await expect.poll(()=>frame.evaluate(()=>[Scene.ghostNow().x,Scene.ghostNow().y])).toEqual(target);
    }
    const bar=estatePreview(frame);
    await expect(bar).toContainText('Site · 0 gold');
    await expect(bar.getByRole('button',{name:'Build here'})).toBeEnabled();
    await expect(bar.getByRole('button',{name:'Set fence'})).toHaveCount(0);
    expect(await frame.evaluate(()=>({
      tiles:Scene.ghostNow().quote.cells.length,gates:!!Scene.ghostNow().quote.gate,
    }))).toEqual({tiles:25,gates:false});
    await screenshot(page,info,'diagonal-open-ground-quote');
    await cancelEstatePreview(frame);
    await expect(bar).toHaveCount(0);
    expect(await frame.evaluate(()=>({gold:__bw.S.gold,homes:__bw.S.homes.length,
      deeds:__bw.S.deeds.map(deed=>deed.uid),ghost:!!Scene.ghostNow()})))
      .toEqual({gold:5000,homes:0,deeds:['unfenced-cottage'],ghost:false});
  });
};
