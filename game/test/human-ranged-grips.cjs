/* Sweep native ranged art against the actual painted weapon and its string/stock. */
require('./browser-path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
  const output=path.resolve(process.argv[2]||'../work/human-combat-proof/ranged-grips.json');
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:720},hasTouch:true});
    await page.goto((process.env.BW_PROOF_URL||'http://localhost:8781')+'/__dev/game?visual_test=1');
    await page.waitForFunction(()=>window.Dev,undefined,{timeout:45000});
    const result=await page.evaluate(async()=>{
      const scene=Scene.debug(),packed=ArtData.illustratedHumanActions;
      const atlas=ArtData.reviewedArmory;
      const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
      const context=canvas.getContext('2d');
      const nativeDraw=CanvasRenderingContext2D.prototype.drawImage;
      const nativeStroke=context.stroke,nativeBegin=context.beginPath;
      const nativeMove=context.moveTo,nativeLine=context.lineTo;
      const sourcePixels=new Map(),recorded=[],failures=[];
      const headings=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
      let active,current;
      context.beginPath=function(){current=[];return nativeBegin.call(this);};
      context.moveTo=function(x,y){current?.push([x,y]);return nativeMove.call(this,x,y);};
      context.lineTo=function(x,y){current?.push([x,y]);return nativeLine.call(this,x,y);};
      context.stroke=function(){
        if(this.strokeStyle==='#ead8ae')active.string=current;
        if(this.strokeStyle==='#cfaa72')active.arrow=current;
        return nativeStroke.call(this);
      };
      context.drawImage=function(image,...args){
        if(active&&String(image.src).endsWith(atlas.file)&&args.length===8){
          const [sx,sy,sw,sh,x,y,width,height]=args,key=[sx,sy,sw,sh].join('/');
          const view=atlas.entries['w'+active.item].views[active.direction];
          if(view.rect.every((value,i)=>value===args[i])){
            if(!sourcePixels.has(key)){
              const guide=document.createElement('canvas');
              guide.width=sw;guide.height=sh;
              const g=guide.getContext('2d',{willReadFrequently:true});
              nativeDraw.call(g,image,sx,sy,sw,sh,0,0,sw,sh);
              const rgba=g.getImageData(0,0,sw,sh).data,points=[];
              for(let py=0;py<sh;py++)for(let px=0;px<sw;px++)
                if(rgba[(py*sw+px)*4+3]>=120)points.push([px+.5,py+.5]);
              if(!points.length)throw Error('Empty painted item '+key);
              const head=points.filter(point=>point[1]===points[0][1]);
              const tail=points.filter(point=>point[1]===points.at(-1)[1]);
              function center(points){return [points.reduce((x,point)=>x+point[0],0)/points.length,points[0][1]];}
              sourcePixels.set(key,{points,head:center(head),tail:center(tail)});
            }
            const map=this.getTransform(),original=sourcePixels.get(key);
            const toWorld=([u,v])=>{
              const point=map.transformPoint(new DOMPoint(x+u*width/sw,y+v*height/sh));
              return [point.x,point.y];
            };
            active.axis=[toWorld(original.head),toWorld(original.tail)];
            const near=active.palms.map(()=>Infinity);
            for(const source of original.points){
              const [px,py]=toWorld(source);
              active.palms.forEach(([hx,hy],i)=>{near[i]=Math.min(near[i],Math.hypot(hx-px,hy-py));});
            }
            active.grips=near;
          }
        }
        return nativeDraw.call(this,image,...args);
      };
      Scene.pause();
      const outcomes=new Map();
      const composed={player:0,npc:0},captures=[];
      for(const body of [0,1])for(const outfit of [1,2,3,4,5,6])for(const item of [25,26,27]){
        const look={key:'range:'+body+':'+outfit+':'+item,combo:body*5+Math.min(outfit,5),
          armorGear:outfit===6?'armor-knights-plate':null,build:0,skinTone:'dark',
          hairstyle:body?'ponytail':'short',wpn:item,wkind:'bow',style:'thrust',
          gear:{weapon:'w'+item},hat:-1,shield:-1};
        const state=item===27?'crossbow':'bow';
        const warmBy=performance.now()+6000;
        while(!scene.npcFrame(look,{row:13,frame:6,source:6})?.illustratedAction){
          if(performance.now()>warmBy)throw Error('Ranged body failed to load');
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        for(const actor of ['player','npc'])for(let direction=0;direction<8;direction++)for(let phase=0;phase<12;phase++){
          const slot=actor==='player'&&item===27?6+Math.min(5,phase):phase;
          if(state==='crossbow'){
            const deadline=performance.now()+5000;
            const hero=actor==='player'?scene.humanSprite(look):null;
            let sprite;
            for(;;){
              sprite=hero?.attack8[direction][phase]??scene.npcFrame(look,{row:13,source:direction,frame:phase});
              if(sprite?.illustratedAction&&!sprite.pendingParts&&sprite.gaitFrame===phase)break;
              if(performance.now()>deadline)throw Error('Missing composed crossbow '+JSON.stringify({actor,body,outfit,direction,phase}));
              await new Promise(resolve=>requestAnimationFrame(resolve));
            }
            composed[actor]++;
            if((body===0&&outfit===4&&direction===4 || body===1&&outfit===5&&direction===0) &&
                (actor==='player'?[0,2,5]:[2,6,10]).includes(phase)){
              captures.push({name:['crossbow',actor,body,outfit,direction,phase].join('-'),png:sprite.toDataURL()});
            }
          }
          const frame=PaintedTwoBody.illustratedAction(packed,look,state,direction,slot);
          if(!frame)throw Error('Missing fitted action '+JSON.stringify({body,outfit,state,direction,phase}));
          const support=frame.archeryGrip==='rightPalm'?'rightPalm':'leftPalm';
          const draw=support==='rightPalm'?'leftPalm':'rightPalm';
          const palms=[frame.sockets[support].p,frame.sockets[draw].p];
          const key=JSON.stringify([item,direction,phase,palms,frame.drawnString]);
          if(!outcomes.has(key)){
            active={item,direction,palms};
            context.clearRect(0,0,256,256);
            for(const layer of ['back','front'])
              PaintedGear.drawWorld(context,look,frame,{direction,state,phase:phase/11,layer});
            if(!active.axis)throw Error('Missing painted armory draw '+JSON.stringify({item,direction,state}));
            const xy=active.arrow||active.axis;
            const [ahead,behind]=state==='bow'&&active.arrow?[xy[1],xy[0]]:xy;
            const dx=ahead[0]-behind[0],dy=ahead[1]-behind[1],dir=headings[direction];
            const forward=(dx*dir[0]+dy*dir[1])/(Math.hypot(dx,dy)*Math.hypot(...dir));
            const middle=active.string?.[1];
            const distance=middle?Math.hypot(middle[0]-palms[1][0],middle[1]-palms[1][1]):null;
            outcomes.set(key,{forward,grips:active.grips,distance});
          }
          const outcome=outcomes.get(key);
          const row={actor,body,outfit,item,direction,phase,slot,...outcome};
          recorded.push(row);
          const aimed=state==='crossbow' && (actor==='player'?phase<=1:phase>=5&&phase<=7);
          const crossbowGap=state==='crossbow'&&Math.max(...row.grips)>=4.5;
          const bowGap=state==='bow'&&(row.grips[0]>=4 || (frame.drawnString&&(!(row.distance<.05)||row.distance===null)));
          const backward=aimed&&row.forward<=.25||state==='bow'&&frame.drawnString&&row.forward<-.12;
          if(crossbowGap||bowGap||backward)failures.push({...row,crossbowGap,bowGap,backward});
        }
      }
      return {recorded,failures,composed,captures};
    });
    for (const capture of result.captures)
      fs.writeFileSync(path.join(path.dirname(output),capture.name+'.png'),Buffer.from(capture.png.split(',')[1],'base64'));
    delete result.captures;
    fs.writeFileSync(output,JSON.stringify(result,null,2));
    assert.equal(result.recorded.length,6912);
    assert.deepEqual(result.composed,{player:1152,npc:1152});
    assert.equal(result.failures.length,0,JSON.stringify(result.failures.slice(0,10)));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
