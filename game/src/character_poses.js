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
    if(paper && !['tunic','leather'].includes(outfit))return null;
    if(!paper && !['tunic','plate','knight'].includes(outfit))return null;
    const name=paper?'carry-paper':outfit==='tunic'?'carry-turn':'carry-plate';
    const turn=headings[direction],i=paper?man*4+(outfit==='leather'?2:0):(2+man)*5+turn;
    return {name,man,direction,image:source(name),rect:CharacterPoseRects[name][i],turn,paper};
  }
  function drawCarry(ctx,pose,frame) {
    const {rect,image,paper,turn}=pose;
    if(!image)return;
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
  return {whenReady,rider,carryPose,drawCarry};
})();
