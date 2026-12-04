/* The frontal equipped grip. All geometry here uses the native 300 by 450 doll. */
const PaperHand = (() => {
  const bare = { rect:[0,0,96,102], native:[32,34], wrist:11.5, width:13,
    socket:[19.89286,18], lean:.188287 };
  const plate = { rect:[0,102,39,39], native:[39,39], wrist:14, width:17,
    socket:[20.51,21.84], lean:.1791 };
  function fit(appearance, frame) {
    const catalog=ArtData.paperHand;
    const equipped=appearance.gear ? appearance.gear.weapon : 'w'+appearance.wpn;
    const item=catalog?.weapons[equipped];
    if(!item)return null;
    const outfit=PaintedTwoBody.outfit(appearance);
    const registered=catalog.fits[[outfit,Number(appearance.combo>5),item.side].join('-')];
    const gloves=appearance.gear?.hands;
    const armored=gloves?['hands-plated','hands-gilded','dojo-5'].includes(gloves):['plate','knight'].includes(outfit);
    const model=armored?plate:bare;
    const mirror=item.side?-1:1;
    const sex=Number(appearance.combo>5);
    // A flared sleeve and a plated cuff have more width than the wrist inside.
    const width=outfit==='robe'?(sex?11:13):registered.width;
    const factor=width/model.width;
    const scale=frame.bodyScale||1;
    const origin=registered.wrist, localX=px=>origin[0]+mirror*(px-model.wrist)*factor;
    const socket=[150+(localX(model.socket[0]+model.lean*model.socket[1])-150)*scale,origin[1]+model.socket[1]*factor];
    return {model,registered,mirror,factor,scale,
      side:item.side?'leftPalm':'rightPalm',p:socket,height:item.cm*2.25,
      angle:0,pivot:item.pivot};
  }
  function stamp(ctx, image, fit, rect) {
    const {registered,mirror,factor,model}=fit;
    ctx.save();ctx.translate(...registered.wrist);ctx.scale(mirror*factor,factor);
    // Straighten the photographed channel about the cuff. Mirroring and build
    // width then preserve its vertical axis on either hand.
    ctx.transform(1,0,model.lean,1,0,0);
    ctx.drawImage(image,...rect,-model.wrist,0,...model.native);ctx.restore();
  }
  // Read the actual dyed wrist after any gauntlet or glove is fitted. Use the same
  // channel gain for the palm and fingers so the two contact edges stay continuous.
  function wristColor(data,w,cx,cy,radius){
    const samples=[];
    for(let y=cy;y<cy+3;y++)for(let x=cx-radius;x<=cx+radius;x++){
      const i=(y*w+x)*4;
      if(data[i+3]>210)samples.push([...data.slice(i,i+3)]);
    }
    samples.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);
    return samples[Math.floor(samples.length/2)];
  }
  function apply(body, atlas, fit) {
    const {registered,model}=fit;
    const [left,top,sx,sy]=registered.erase,w=52,h=56;
    const q=body.getContext('2d'),orig=q.getImageData(left,top,w,h);
    const tile=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
    const palm=tile(),fingers=tile();
    for(const [index,canvas] of [palm,fingers].entries()){
      const ctx=canvas.getContext('2d'),rect=model.rect.slice();
      rect[0]+=index*rect[2];ctx.translate(-left,-top);stamp(ctx,atlas,fit,rect);
    }
    const ctx=palm.getContext('2d'),rear=ctx.getImageData(0,0,w,h);
    const center=Math.floor(registered.wrist[0]-left),sampleRadius=Math.max(1,Math.floor(registered.width*.2));
    const before=wristColor(orig.data,w,center,1,sampleRadius),after=wristColor(rear.data,w,center,1,sampleRadius);
    const gain=[0,1,2].map(i=>before&&after?Math.min(2,Math.max(.22,before[i]/Math.max(1,after[i]))):1);
    for(const canvas of [palm,fingers]){
      const g=canvas.getContext('2d'),ink=canvas===palm?rear:g.getImageData(0,0,w,h);
      for(let i=0;i<ink.data.length;i+=4){
        if(!ink.data[i+3])continue;
        for(let c=0;c<3;c++)ink.data[i+c]*=gain[c];
      }
      g.putImageData(ink,0,0);
    }
    q.save();q.globalCompositeOperation='destination-out';
    q.drawImage(atlas,sx,sy,w,h,left,top,w,h);q.restore();
    q.drawImage(palm,left,top);
    // Keep the original painted cuff at the join and ease into the curled hand.
    const join=q.getImageData(left,top,w,4);
    for(let y=0;y<4;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4, mix=(y+.5)/4;
      const original=orig.data[i+3]*(1-mix), current=join.data[i+3]*mix;
      const alpha=original+current;
      for(let c=0;c<3;c++)join.data[i+c]=alpha?(orig.data[i+c]*original+join.data[i+c]*current)/alpha:0;
      join.data[i+3]=alpha;
    }
    q.putImageData(join,left,top);
    return {image:fingers,rect:[0,0,w,h],offset:[150+(left-150)*fit.scale,top],size:[w*fit.scale,h]};
  }
  return {fit,apply};
})();
