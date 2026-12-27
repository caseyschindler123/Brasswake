/* A short distance-driven cycle for the creatures painted as individual bearings.
   Authored walk sheets, human rigs and the native horse keep their own animation. */
const CreatureMotion = (() => {
  const cycle = [0, .66, 1, .66, 0, -.66, -1, -.66];
  const length = { stride:1.2, trot:1.45, scuttle:.85, flap:.85, hop:1.15, slither:1.3, paddle:1.25, pulse:1.4, float:1.65 };
  const vector = { f:[0,1], dl:[-.707,.707], l:[-1,0], ul:[-.707,-.707],
    b:[0,-1], ur:[.707,-.707], s:[1,0], dr:[.707,.707] };
  const cache = new Map(), budget = 12*1024*1024;
  let bytes = 0;
  const unit = n => Math.max(0, Math.min(1, n));
  const ease = n => { const t=unit(n); return t*t*(3-2*t); };
  const stride = id => length[CreatureGaits.at[id]];

  // Find separated toes or hooves below the belly. In a front view the near
  // pair can hide the far pair, so use the contacts visible in this painting.
  function supports(rig) {
    const {left,top,w,h,width,pixels,type}=rig;
    const columns=[], bottom=Math.min(rig.height-1,Math.floor(top+h));
    const band=type==='scuttle'?.69:.78;
    const counts=[];
    for(let x=left;x<=left+w;x++){
      let count=0;
      for(let y=Math.ceil(top+h*band);y<=bottom;y++) {
        if(pixels[(y*width+x)*4+3]<=64)continue;
        // A blade tip or a floor-length staff is not a planted foot.
        if(rig.pins.some(([px,py,r])=>(x-px)**2+(y-py)**2<(r*.8)**2))continue;
        count++;
      }
      counts.push(count);
    }
    let start=0;
    while(start<counts.length) {
      if(!counts[start]) { start++; continue; }
      let end=start,total=0,weighted=0;
      while(end<counts.length && counts[end]) {
        total+=counts[end]; weighted+=(left+end)*counts[end]; end++;
      }
      if(total>=2) columns.push(weighted/total);
      start=end;
    }
    if(columns.length<2) {
      const first=counts.findIndex(n=>n>0), last=counts.findLastIndex(n=>n>0);
      const lo=first<0?left+w*.25:left+first, hi=last<0?left+w*.75:left+last;
      return [lo+(hi-lo)*.22,hi-(hi-lo)*.22];
    }
    return columns;
  }

  function register(id,key,source) {
    const width=source.width,height=source.height;
    const pixels=source.getContext('2d').getImageData(0,0,width,height).data;
    let left=width,right=0,top=height,bottom=0;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      if(pixels[(y*width+x)*4+3]<=45)continue;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    const w=Math.max(1,right-left), h=Math.max(1,bottom-top), type=CreatureGaits.at[id];
    const rig={width,height,pixels,left,top,w,h,type,dir:vector[key],frames:new Map(),bytes:pixels.byteLength,
      originX:source.originX,originY:source.originY};
    rig.hinge=CreatureGaits.hinge?.[id] ?? (type==='stride'?.58:type==='scuttle'?.51:.55);
    rig.pins=(CreatureGaits.pins?.[id]?.[key] || []).map(([x,y,r])=>[left+x*w,top+y*h,r*h]);
    if(type==='stride'||type==='trot'||type==='scuttle') {
      const feet=supports(rig),rightFacing=rig.dir[0]>0;
      const parity=rightFacing && feet.length%2===0 ? -1 : 1;
      // Cap sideways travel for overlapping feet so the two legs never fuse.
      const feetHeight=(1-rig.hinge)*h;
      rig.legs=Array.from({length:width},(_,x)=>{
        let i=0;
        while(i+1<feet.length-1 && x>feet[i+1])i++;
        const gap=Math.max(1,feet[i+1]-feet[i]);
        const side=parity*(i%2?-1:1)*(1-2*ease((x-feet[i])/gap));
        return {side,reach:Math.min(feetHeight*.32,gap*.27)};
      });
    }
    return rig;
  }

  // Displace the painted anatomy around a fixed joint. Heads and held items
  // can stay registered while a foot lifts, a membrane folds or a tail turns.
  function offset(r,x,y,beat,out) {
    const u=(x-r.left)/r.w,v=(y-r.top)/r.h,[vx,vy]=r.dir;
    let dx=0,dy=0;
    if(r.legs) {
      const t=unit((v-r.hinge)/(1-r.hinge));
      if(t>0) {
        const leg=r.legs[Math.max(0,Math.min(r.width-1,Math.round(x)))];
        const shift=beat*leg.side, swing=Math.max(0,shift);
        dx=vx*leg.reach*shift*t;
        dy=-r.h*(r.type==='scuttle'?.075:.105)*swing*t;
        if(!vx)dx=(u<.5?-1:1)*swing*t*r.w*.028;
      }
    }else if(r.type==='flap'){
      // The bat turns its head to the leading edge in profile. Fold the
      // trailing membrane about the shoulder while the ears stay still.
      const profile=Math.abs(vx), tailward=vx<0?u:1-u;
      const outer=ease((Math.abs(u-.5)-.12)/.31);
      const trailing=ease((tailward-.32)/.55);
      const wing=(outer*(1-profile)+trailing*profile)*ease((v-.32)/.44);
      const outward=(u<.5?-1:1)*(1-profile)-vx;
      dx=outward*r.w*.085*wing*beat;
      dy=-r.h*.135*wing*beat;
    }else if(r.type==='hop'){
      const tuck=ease((v-.5)/.5),lift=Math.max(0,beat);
      dx=-vx*r.h*.11*tuck*beat;
      dy=-r.h*(.12*tuck*lift+.035*lift);
    }else if(r.type==='paddle'){
      const stroke=beat*Math.cos(Math.PI*u)*ease((v-.47)/.48);
      dx=r.w*.095*stroke;
      dy=-r.h*.09*Math.max(0,stroke);
    }else if(r.type==='pulse'){
      const arm=ease((v-.38)/.57);
      dx=r.w*.09*Math.sin((u-.5)*Math.PI*2.6)*arm*beat;
      dy=-r.h*.08*Math.cos((u-.5)*Math.PI*2.6)*arm*beat;
    }else if(r.type==='float'){
      const hem=ease((v-.38)/.62);
      dx=r.w*.09*hem*beat;
      dy=r.h*.055*Math.sin(2*Math.PI*u)*hem*beat;
    }else{
      // Even in a frontal view the head is above the coil or trailing tail.
      const side=Math.abs(vx);
      const body=unit((vx<0?u:1-u)*side+v*(1-side));
      const wave=beat*ease((v-.18)/.34)*ease((body-.15)/.69)*Math.sin((body-.12)*Math.PI*1.65);
      dx=-vy*r.w*.14*wave;
      dy=vx*r.h*.14*wave;
    }
    for(const [px,py,radius] of r.pins) {
      const dist=Math.hypot(x-px,y-py);
      const free=ease((dist-radius*.7)/(radius*.5));
      dx*=free;dy*=free;
    }
    // A contact on the border has room to travel inward only.
    out[0]=Math.max(-Math.max(0,x),Math.min(Math.max(0,r.width-1-x),dx));
    out[1]=Math.max(-Math.max(0,y),Math.min(Math.max(0,r.height-1-y),dy));
  }

  function paint(r,beat) {
    const {width,height,pixels}=r, canvas=document.createElement('canvas');
    canvas.width=width; canvas.height=height; canvas.hr=1;
    canvas.originX=r.originX;canvas.originY=r.originY;
    const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height),out=image.data;
    // Inverse-map a small lattice, then interpolate between lattice points.
    // Sampling in premultiplied alpha keeps fine fur and transparent edges clean.
    const tile=3, nx=Math.ceil((width-1)/tile)+1, ny=Math.ceil((height-1)/tile)+1;
    const gx=new Float32Array(nx*ny),gy=new Float32Array(nx*ny),move=[0,0];
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const x=i*tile,y=j*tile,p=j*nx+i;
      let sx=x,sy=y;
      for(let n=0;n<3;n++){
        offset(r,sx,sy,beat,move);
        sx=x-move[0]; sy=y-move[1];
      }
      gx[p]=sx-x; gy[p]=sy-y;
    }
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=Math.min(nx-2,Math.floor(x/tile)),j=Math.min(ny-2,Math.floor(y/tile)),p=j*nx+i;
      const a=x/tile-i,b=y/tile-j,tl=(1-a)*(1-b),tr=a*(1-b),bl=(1-a)*b,br=a*b;
      const sx=x+tl*gx[p]+tr*gx[p+1]+bl*gx[p+nx]+br*gx[p+nx+1];
      const sy=y+tl*gy[p]+tr*gy[p+1]+bl*gy[p+nx]+br*gy[p+nx+1];
      if(sx<0||sy<0||sx>width-1||sy>height-1)continue;
      const xx=Math.floor(sx),yy=Math.floor(sy),at=(y*width+x)*4;
      const c=(yy*width+xx)*4,d=xx+1<width?c+4:c;
      const e=yy+1<height?c+4*width:c,f=yy+1<height?d+4*width:d;
      const fx=sx-xx,fy=sy-yy;
      const ac=pixels[c+3]*(1-fx)*(1-fy),ad=pixels[d+3]*fx*(1-fy);
      const ae=pixels[e+3]*(1-fx)*fy,af=pixels[f+3]*fx*fy,alpha=ac+ad+ae+af;
      if(!alpha)continue;
      for(let k=0;k<3;k++)out[at+k]=(pixels[c+k]*ac+pixels[d+k]*ad+pixels[e+k]*ae+pixels[f+k]*af)/alpha;
      out[at+3]=alpha;
    }
    ctx.putImageData(image,0,0);
    return canvas;
  }

  function frame(id,key,source,distance) {
    const beat=cycle[Math.floor((distance||0)/stride(id)*8)%8];
    if(!beat)return source;
    let rig=cache.get(source);
    if(!rig){rig=register(id,key,source);bytes+=rig.bytes;}
    else cache.delete(source);
    cache.set(source,rig);
    let canvas=rig.frames.get(beat);
    if(!canvas) {
      canvas=paint(rig,beat);rig.frames.set(beat,canvas);
      const size=canvas.width*canvas.height*4;rig.bytes+=size;bytes+=size;
      while(bytes>budget && cache.size>1) {
        const oldest=cache.keys().next().value;
        bytes-=cache.get(oldest).bytes;cache.delete(oldest);
      }
    }
    return canvas;
  }
  // Pose offsets affect the upper body while the painted ground contact stays fixed.
  // Four cached steps per phase keep the phone renderer out of the pixel loop.
  const poses=new Map(), poseBudget=5*1024*1024;
  let poseBytes=0;
  const heavyBodies=new Set(['l12','l19','l20','l23','b501','b604','b804','slag-ram']);
  const dragonBodies=new Set(['cinder-drake','ashwing-dragon','bellows-drake','l14']);
  function pose(source,key,combat,id,flip) {
    if(!combat)return source;
    const winding=combat.windup>0;
    const beating=winding?.4+.6*(1-combat.windup/(combat.windupTotal||combat.profile.windup)):combat.striking/.34;
    if(!Number.isFinite(beating)||beating<=0)return source;
    const gait=CreatureGaits.at[id], cast=combat.chargedAttack?.magic??combat.profile.magic;
    const heavy=heavyBodies.has(id)||combat.config.drole==='brute';
    const leap=gait==='trot'||gait==='hop'||id==='a3';
    const style=dragonBodies.has(id)?'dragon':cast?'cast':heavy?'heavy':leap?'leap':'strike';
    const phase=Math.max(1,Math.min(4,Math.round(beating*4)));
    const tag=[key,flip,style,winding,phase].join('/');
    let bank=poses.get(source);
    if(bank){
      poses.delete(source);poses.set(source,bank);
      if(bank.frames.has(tag))return bank.frames.get(tag);
    }else{
      const pixels=source.getContext('2d').getImageData(0,0,source.width,source.height).data;
      let top=source.height,bottom=0;
      for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++)if(pixels[(y*source.width+x)*4+3]>64){
        if(y<top)top=y;
        if(y>bottom)bottom=y;
      }
      bank={frames:new Map(),top,bottom,bytes:0};poses.set(source,bank);
    }
    const canvas=document.createElement('canvas'),width=source.width,height=source.height;
    canvas.width=width;canvas.height=height;
    canvas.hr=source.hr;canvas.originX=source.originX;canvas.originY=source.originY;
    const ctx=canvas.getContext('2d'), [vx,vy]=vector[key]||vector.f;
    ctx.imageSmoothingEnabled=true;
    const sign=flip?-1:1, weight=phase/4;
    const span=Math.max(1,bank.bottom-bank.top);
    const reach=winding?{dragon:-.13,cast:-.065,heavy:-.15,leap:-.125,strike:-.09}[style]:.16;
    const rise=winding?{dragon:.08,cast:.05,heavy:.12,leap:-.16,strike:-.06}[style]:leap?.085:-.045;
    const place=y=>{
      const torso=ease((bank.bottom-y)/span);
      return y-weight*span*(rise-vy*reach*.28)*torso;
    };
    for(let y=0;y<height;y++){
      const torso=ease((bank.bottom-y)/span);
      const dx=sign*vx*reach*span*torso*weight;
      const py=place(y),h=place(y+1)-py;
      ctx.drawImage(source,0,y,width,1,dx,py,width,h+.12);
    }
    const size=width*height*4;
    bank.frames.set(tag,canvas);bank.bytes+=size;poseBytes+=size;
    while(poseBytes>poseBudget&&poses.size>1){
      const first=poses.keys().next().value;
      poseBytes-=poses.get(first).bytes;poses.delete(first);
    }
    return canvas;
  }
  return {stride,frame,pose};
})();
