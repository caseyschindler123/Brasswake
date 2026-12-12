/* Painted seated bodies and item-specific support poses. The face, horse and equipment remain independent layers. */
const CharacterPoses = (() => {
  const headings = [0,1,2,3,4,3,2,1];
  const images = new Map();
  function asset(name) {
    let entry = images.get(name);
    if (!entry) {
      const image = new Image();
      image.src = 'art/character-poses/'+name+'.webp';
      entry = {image, decoded:false};
      // A loaded WebP may still be decoding on the first canvas draw in WebKit.
      entry.ready = image.decode().then(() => entry.decoded = true, () => false);
      images.set(name,entry);
    }
    return entry;
  }
  function source(name) {
    const entry = asset(name);
    return entry.decoded ? entry.image : null;
  }
  function whenReady(name) {
    return asset(name).ready;
  }
  const family = a => PaintedTwoBody.outfit(a);
  const seatX = [.50,.35,.22,.38,.50];
  // Plate frontal fit. Source points are local to the atlas tile, and the
  // resting-arm mask and palm target are native 300 × 450 paper-doll pixels.
  const plateOrbPaper = [
    {source:[61,75], target:[185,188], scale:[1.99,2.13],
      erase:[[193,154],[186,166],[188,179],[192,191],[194,210],[194,224],[191,264],[222,264],[222,175],[219,154]],
      clip:[[58,58],[73,58],[78,65],[78,92],[52,93],[49,89],[47,80],[49,72],[55,65]]},
    {source:[69,70], target:[185,177], scale:[1.86,2.05],
      erase:[[196,147],[190,163],[191,174],[196,185],[198,199],[197,218],[198,264],[229,264],[229,171],[224,147]],
      clip:[[69,56],[85,55],[94,63],[94,90],[63,91],[60,86],[57,82],[57,73],[62,64]]},
  ];
  const plateOrbFinishes = new Map();

  function rider(g,figure,position,x,y,foreground) {
    const a=figure.riderAppearance, identity=figure.riderIdentity;
    if (!a || !identity) return false;
    const name='rider-'+family(a),image=source(name);
    if (!image) return false;
    const {facing,row,flip,lean}=position,turn=headings[facing],mirror=facing>0&&facing<4;
    const index=Number(a.combo<=5)*5+turn,rect=CharacterPoseRects[name][index];
    const [neckX,grips]=SeatedAttachments[name][index];
    const h=(a.combo>5?68:71),w=h*rect[2]/rect[3],side=mirror?-1:1;
    const left=-w*seatX[turn],top=-h*.55;
    const point=([u,v])=>[x+lean+side*(left+u*w),y+top+v*h];
    g.save();
    g.translate(x+lean,y);g.scale(side,1);
    g.beginPath();g.rect(left,top+h*.17,w,h*.84);g.clip();
    // The opposite boot passes behind the barrel in front and rear quarters.
    if(turn===1||turn===3){
      g.beginPath();g.rect(left,top,w,h);
      g.rect(left+(turn===1?.57:0)*w,top+h*.60,w*(turn===1?.43:.35),h*.41);
      g.clip('evenodd');
    }
    g.drawImage(image,...rect,left,top,w,h);g.restore();
    const crown=point([neckX,.17]);
    const fit={...identity,x:crown[0],angle:0,movingSide:false};
    fit.top=crown[1]-(fit.source.neckTop-fit.source.crown[1])*fit.scale;
    PaintedIdentity.drawFace(g,fit,a,0,true);
    PaintedIdentity.drawFace(g,fit,a);
    const hat=a.gear?.head;
    if(hat)PaintedIdentity.draw(g,fit,PaintedIdentity.layer(fit,hat));
    const fingers=grips.map(point);
    const attachment = position.unsaddled ? null : MountArt.registration[row][position.column];
    const muzzleX = attachment && (flip ? g.canvas.width-attachment[2] : attachment[2]);
    const muzzleY = attachment && y+attachment[3]-attachment[1];
    const rein=(hand,offset)=>{
      const [hx,hy]=hand,bx=muzzleX+offset,by=muzzleY;
      g.beginPath();g.moveTo(hx,hy);
      g.quadraticCurveTo((hx+bx)/2,(hy+by)/2+3,bx,by);
      g.lineWidth=1.05;g.strokeStyle='#433024';g.stroke();
    };
    if(attachment&&turn>=3)rein(fingers[0],-1);
    foreground();
    if(attachment&&turn<3){rein(fingers[0],-1);rein(fingers[1],1);}
    return {x:fit.x,top:fit.top};
  }

  function carryPose(a,paper,direction,state) {
    const id=a.gear?.shield;
    if(id!=='off-orb' || !['idle','walk','run'].includes(state))return null;
    const outfit=family(a),man=Number(a.combo<=5);
    const platePaper=paper&&outfit==='plate'&&!['w25','w26'].includes(a.gear.weapon);
    if(paper && !platePaper && !['tunic','leather'].includes(outfit))return null;
    if(!paper && !['tunic','plate','knight'].includes(outfit))return null;
    const name=paper&&!platePaper?'carry-paper':outfit==='tunic'?'carry-turn':'carry-plate';
    const turn=paper?0:headings[direction];
    const i=paper&&!platePaper?man*4+(outfit==='leather'?2:0):(2+man)*5+turn;
    return {name,man,direction,image:source(name),rect:CharacterPoseRects[name][i],turn,paper,platePaper,
      ...(platePaper?{appearance:a}:{})};
  }
  function polygon(ctx,points) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x,y));
    ctx.closePath();
  }
  function erasePlateOrbRest(ctx,pose) {
    ctx.save();
    polygon(ctx,plateOrbPaper[pose.man].erase);
    ctx.globalCompositeOperation='destination-out';
    ctx.fill();
    ctx.restore();
  }
  function plateOrbPart(ctx,pose,u,v) {
    const {appearance:a,rect,image}=pose;
    if(!a.armorMaterial&&!a.handMaterial&&!a.metal)return {image,rect};
    const key=[pose.man,a.armorMaterial?.id,a.handMaterial?.id,a.metal].join('|');
    if(plateOrbFinishes.has(key))return plateOrbFinishes.get(key);
    const [, ,w,h]=rect, canvas=ctx.canvas.ownerDocument.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    g.drawImage(image,...rect,0,0,w,h);
    const pixels=g.getImageData(0,0,w,h), mask=new Uint8ClampedArray(pixels.data.length);
    const radius=pose.man?10.9:10.3;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      if(!pixels.data[i+3]||Math.hypot(x+.5-u,y+.5-v)<radius)continue;
      const id=y>v+6&&Math.abs(x-u)<13?8:3;
      mask[i]=mask[i+2]=24*id;mask[i+3]=255;
    }
    PaintedCharacterView.tintPixels(pixels.data,mask,a,false);
    g.putImageData(pixels,0,0);
    const part={image:canvas,rect:[0,0,w,h]};
    if(plateOrbFinishes.size>=12)plateOrbFinishes.delete(plateOrbFinishes.keys().next().value);
    plateOrbFinishes.set(key,part);
    return part;
  }
  function drawPlateOrbPaper(ctx,pose,frame) {
    const {source:[u,v],target:[x,y],scale:[sx,sy],clip}=plateOrbPaper[pose.man];
    const bodyScale=frame.bodyScale||1;
    const {image,rect}=plateOrbPart(ctx,pose,u,v);
    ctx.save();
    ctx.translate(150+(x-150)*bodyScale,y);
    ctx.scale(sx*bodyScale,sy);
    ctx.translate(-u,-v);
    polygon(ctx,clip);
    ctx.clip();
    ctx.drawImage(image,...rect,0,0,rect[2],rect[3]);
    ctx.restore();
  }
  function drawCarry(ctx,pose,frame) {
    const {rect,image,paper,turn}=pose;
    if(!image)return;
    if(pose.platePaper)return drawPlateOrbPaper(ctx,pose,frame);
    const [top,cx,headWidth]=frame.head, palm=frame.sockets.leftPalm.p;
    const s=paper?frame.height:headWidth/.118, shoulderY=top+s*.18;
    const armSide=paper?1:[1,1,-1,-1,-1,-1,1,1][pose.direction];
    const shoulderX=cx+armSide*s*(paper?.095:.085);
    // Erase the relaxed arm outside the chest. Retain the original neck, torso, free arm and legs.
    ctx.save();ctx.beginPath();
    if(paper){
      // Trace the inner edge of the relaxed arm on the original 300 × 450 doll.
      const inner=pose.man?[[184,102],[187,135],[188,153],[193,175],[196,194],[201,217],[196,230],[195,254],[193,272]]
        :[[178,115],[179,147],[181,165],[184,181],[189,202],[194,224],[191,244],[190,259],[189,268]];
      const widen=x=>cx+(x-150)*(frame.bodyScale||1);
      inner.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](widen(x),y));
      ctx.lineTo(260,inner.at(-1)[1]);ctx.lineTo(260,inner[0][1]);
    }else{
      const hand=[frame.sockets.leftPalm,frame.sockets.rightPalm].map(h=>h.p).sort((a,b)=>armSide*(b[0]-a[0]))[0];
      const endY=Math.max(frame.sockets.leftPalm.p[1],frame.sockets.rightPalm.p[1])+s*.105;
      ctx.moveTo(shoulderX,shoulderY);
      ctx.lineTo(cx+armSide*s*.081,shoulderY+s*.15);
      ctx.lineTo(cx+armSide*s*.096,endY);ctx.lineTo(hand[0]+armSide*s*.22,endY);
      ctx.lineTo(shoulderX+armSide*s*.30,shoulderY);
    }
    ctx.closePath();ctx.globalCompositeOperation='destination-out';ctx.fill();ctx.restore();
    const profile=turn===2, rear=turn>=3;
    const partSide=paper||!rear?1:-1;
    const targetH=paper?s:s*.58,targetW=targetH*rect[2]/rect[3];
    const root=paper?.77:turn===0?.78:turn===1?.80:profile?.76:turn===3?.24:.19;
    const shoulderV=paper?.17:.31;
    ctx.save();ctx.translate(shoulderX,shoulderY);ctx.scale(armSide*partSide,1);
    ctx.scale(targetW,targetH);ctx.translate(-root,-shoulderV);
    const points=paper?[[.68,.162],[1,.162],[1,.435],[.56,.435],[.56,.393],[.51,.33],[.58,.285],[.66,.24]]
      :[[.66,.28],[1,.28],[1,.86],[.52,.86],[.51,.69],[.47,.57],[.62,.49]];
    ctx.beginPath();points.forEach(([u,v],i)=>ctx[i?'lineTo':'moveTo'](partSide<0?1-u:u,v));ctx.closePath();ctx.clip();
    ctx.drawImage(image,...rect,0,0,1,1);ctx.restore();
  }
  return {whenReady,rider,carryPose,drawCarry,erasePlateOrbRest};
})();
