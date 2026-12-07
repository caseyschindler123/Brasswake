/* Confirm the working end of the real painted armory item, not just the pose axis. */
require('./browser-path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
  const output=path.resolve(process.argv[2]||'../work/human-combat-proof/orientation');
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:720},hasTouch:true});
    await page.goto((process.env.BW_PROOF_URL||'http://localhost:8781')+'/__visual?scene=tallyport');
    await page.locator('body[data-ready=tallyport]').waitFor({timeout:45000});
    const game=page.frames().find(frame=>frame.url().includes('visual_test=1'));
    const results=await game.evaluate(async()=>{
      const headings=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
      const ids=[7,31,2,4,6,8,27], armory=ArtData.reviewedArmory;
      const drawImage=CanvasRenderingContext2D.prototype.drawImage;
      const geometry=new Map(), readouts=[], failures=[];
      let active;
      function endpoints(image,sx,sy,sw,sh) {
        const key=[sx,sy,sw,sh].join('/');
        if(geometry.has(key))return geometry.get(key);
        const canvas=document.createElement('canvas');
        canvas.width=sw;canvas.height=sh;
        const context=canvas.getContext('2d',{willReadFrequently:true});
        drawImage.call(context,image,sx,sy,sw,sh,0,0,sw,sh);
        const rgba=context.getImageData(0,0,sw,sh).data;
        function end(start,step) {
          for(let y=start; y>=0&&y<sh; y+=step) {
            let total=0,count=0;
            for(let x=0;x<sw;x++)if(rgba[(y*sw+x)*4+3]>=120){total+=x+.5;count++;}
            if(count)return [total/count/sw,(y+.5)/sh];
          }
          throw Error('No painted endpoint '+key);
        }
        const pixels=[];
        for(let y=0;y<sh;y++)for(let x=0;x<sw;x++)
          if(rgba[(y*sw+x)*4+3]>=120)pixels.push([(x+.5)/sw,(y+.5)/sh]);
        const value={ends:[end(0,1),end(sh-1,-1)],pixels};
        geometry.set(key,value);
        return value;
      }
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(active && String(image.src).endsWith(armory.file) && args.length===8){
          const [sx,sy,sw,sh,x,y,w,h]=args;
          if(active.entry.views.some(({rect})=>rect[0]===sx&&rect[1]===sy&&rect[2]===sw&&rect[3]===sh)){
            const transform=this.getTransform();
            const painted=endpoints(image,sx,sy,sw,sh);
            const projected=([u,v])=>{
              const point=transform.transformPoint(new DOMPoint(x+u*w,y+v*h));
              return [point.x,point.y];
            };
            const [head,butt]=painted.ends.map(projected);
            const gripDistance=active.requireGrip?active.palms.map(([hx,hy])=>{
              let nearest=Infinity;
              for(const normalized of painted.pixels){
                const [px,py]=projected(normalized);
                nearest=Math.min(nearest,Math.hypot(px-hx,py-hy));
              }
              return nearest;
            }):null;
            active.geometry={head,butt,gripDistance};
          }
        }
        return drawImage.call(this,image,...args);
      };
      try {
        for(const actor of ['player','npc'])for(const combo of [1,6])for(const wpn of ids)for(let source=0;source<8;source++)
        for(const phase of ((wpn===2||wpn===4)&&(source===4||source===5)?[4,5,6,7]:[6])){
          const thrust=wpn===7||wpn===31,crossbow=wpn===27;
          const state=thrust?'thrusttwo':crossbow?'crossbow':'swingtwo',row=thrust||crossbow?13:10;
          const appearance={key:'signed:'+actor+':'+combo+':'+wpn,combo,build:0,skinTone:'standard',
            hairstyle:combo===1?'short':'ponytail',wpn,wkind:wpn===8?'staff':crossbow?'bow':'long',
            style:thrust||crossbow?'thrust':'swing',
            hat:-1,shield:-1};
          const scene=Scene.debug();
          const packed=PaintedTwoBody.illustratedAction(ArtData.illustratedHumanActions,appearance,state,source,phase);
          if(!packed)throw Error('No illustrated orientation source '+[actor,combo,wpn,source].join('/'));
          const palms=['rightPalm','leftPalm'].map(side=>packed.sockets[side].p);
          active={entry:armory.entries['w'+wpn],palms,
            requireGrip:(wpn===2||wpn===4)&&(source===4||source===5)};
          const deadline=performance.now()+5000;
          let sprite;
          do {
            const hero=actor==='player'?scene.humanSprite(appearance):null;
            sprite=hero?hero.attack8[source][phase]:scene.npcFrame(appearance,{row,source,frame:phase});
            if(sprite?.illustratedAction&&sprite.gaitFrame===phase&&active.geometry)break;
            if(performance.now()>=deadline)throw Error('Missing painted item '+JSON.stringify({actor,combo,wpn,source}));
            await new Promise(resolve=>requestAnimationFrame(resolve));
          } while(true);
          const {head,butt,gripDistance}=active.geometry,length=Math.hypot(head[0]-butt[0],head[1]-butt[1]);
          const direction=headings[source], facing=Math.hypot(...direction);
          const shaft=head.map((value,i)=>(value-butt[i])/length);
          const forward=shaft.reduce((d,v,i)=>d+v*direction[i]/facing,0);
          const positions=palms.map(hand=>shaft.reduce((d,v,i)=>d+(hand[i]-butt[i])*v,0));
          const distances=palms.map(([x,y])=>Math.abs(shaft[0]*(y-butt[1])-shaft[1]*(x-butt[0])));
          const key={actor,combo,wpn,source,phase,forward,front:positions.indexOf(Math.max(...positions)),
            extension:length-Math.max(...positions),rear:Math.min(...positions),distances,gripDistance};
          const axialThrust=thrust && (source===0 || source===4);
          if(forward<(axialThrust?.6:.001) ||
            (thrust && (key.extension<=2 || key.rear<-.9 || Math.max(...distances)>2.5)) ||
            (gripDistance&&Math.max(...gripDistance)>=4.5))failures.push(key);
          if((wpn===7&&combo===1&&source===5)||(wpn===31&&combo===6&&source===4)||
            (wpn===2&&combo===1&&source===4&&phase===4)||(wpn===4&&combo===6&&source===6))key.image=sprite.toDataURL();
          readouts.push(key);
        }
      } finally {CanvasRenderingContext2D.prototype.drawImage=drawImage;}
      return {readouts,failures};
    });
    for(const record of results.readouts) {
      if(!record.image)continue;
      const name=[record.actor,record.combo,record.wpn,record.source].join('-')+'.png';
      fs.writeFileSync(path.join(output,name),Buffer.from(record.image.split(',')[1],'base64'));
      delete record.image;
    }
    fs.writeFileSync(path.join(output,'measurements.json'),JSON.stringify(results,null,2));
    for (const actor of ['player','npc']) {
      for (const [combo,wpn,source] of [[1,7,5],[6,31,4],[1,2,4],[6,4,6]]) {
        assert(results.readouts.some(row=>row.actor===actor && row.combo===combo &&
          row.wpn===wpn && row.source===source), 'Missing painted control '+[actor,combo,wpn,source].join('/'));
      }
    }
    assert.equal(results.readouts.length,272);
    assert.deepEqual(results.failures,[]);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
