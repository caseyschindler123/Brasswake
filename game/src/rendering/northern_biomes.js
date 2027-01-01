/* Presentation only. Never change a region, habitat, or physical footprint. */
const NorthernBiomes = (() => {
  const landscape=typeof Landscape==='undefined'?require('./landscape'):Landscape;
  const regions=[8,7,6], period=4;
  const pine=[64,79,49], shaleTones=[[88,98,123],[66,75,100],[111,116,137]],
    frostTones=[[219,232,239],[165,180,185],[171,185,197]];
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>{const u=clamp(n);return u*u*(3-2*u);};
  const mix=(a,b,t)=>a+(b-a)*t;
  const northern=r=>r>=6&&r<=8;

  // For southern mainland joins, use the same ground patch for the field,
  // trees and both chart scales. Keep only eight-tile blocks near a join.
  // The gap between the closest two anchors changes by at most twice the
  // travel distance. A coarse pass can exclude entire blocks cheaply.
  function mainland(w,h,anchors,atlas){
    const ids=[1,3,4,6,7,8],cols=Math.ceil(w/8),rows=Math.ceil(h/8);
    const cells=new Uint16Array(cols*rows),patches=[];
    if(ids.some(id=>!anchors[id]))return {cells,patches};
    const distances=new Float64Array(9),weights=new Float64Array(9);
    for(let v=0;v<rows;v++)for(let u=0;u<cols;u++){
      const x=u*8+4,y=v*8+4;
      let first=Infinity,second=Infinity,south=Infinity;
      for(const id of ids){
        const dx=x-anchors[id][0],dy=y-anchors[id][1],d=Math.sqrt(dx*dx+dy*dy);
        if(id<6&&d<south)south=d;
        if(d<first){second=first;first=d;}else if(d<second)second=d;
      }
      if(second-first>104||south-first>104)continue;
      const patch=new Uint8Array(64);
      let active=false;
      for(let i=0;i<64;i++){
        const a=x-4+(i&7),b=y-4+(i>>3);
        let best=Infinity;
        for(const id of ids){
          const dx=a-anchors[id][0],dy=b-anchors[id][1];
          distances[id]=Math.sqrt(dx*dx+dy*dy);
          best=Math.min(best,distances[id]);
        }
        const spread=40+40*landscape.field(a/37,b/37,825);
        let total=0,low=0,count=0;
        for(const id of ids){
          const k=smooth(1-(distances[id]-best)/spread);
          weights[id]=k;
          if(k>0){total+=k;count++;if(id<6)low+=k;}
        }
        if(count<2||!low)continue;
        const wet=atlas?.moisture(a,b)??.5,height=atlas?.altitude(a,b)??.5;
        const grove=landscape.field(a/8,b/8,826),detail=landscape.field(a/3,b/3,827);
        const roll=clamp(.5+(grove-.5)*1.14+(detail-.5)*.65+(wet-.5)*.21+(height-.5)*.15);
        let point=roll*total;
        for(const id of ids)if(weights[id]&&(point-=weights[id])<=1e-8){
          patch[i]=id;active=true;break;
        }
      }
      if(active){patches.push(patch);cells[v*cols+u]=patches.length;}
    }
    return {cells,patches};
  }

  function create(w,h,anchors,atlas) {
    const cols=Math.ceil(w/period)+1, rows=Math.ceil(h/period)+1;
    const cache=new Uint32Array(cols*rows);
    const boundaries=regions.map(r=>regions.filter(s=>s!==r).map(s=>{
      const [x,y]=anchors[r], [u,v]=anchors[s], length=Math.hypot(u-x,v-y);
      return [(x+u)/2,(y+v)/2,(u-x)/length,(v-y)/length];
    }));
    const field=landscape.field;
    function grid(cx,cy) {
      const i=cy*cols+cx;
      if(cache[i])return cache[i]-1;
      const x=cx*period, y=cy*period;
      const wx=x+15*(field(x/29,y/29,774)-.5), wy=y+15*(field(x/31,y/31,775)-.5);
      const half=15+10*field(x/43,y/43,776);
      const support=boundaries.map(sides=>smooth(.5+Math.min(...sides.map(([u,v,dx,dy])=>
        (u-wx)*dx+(v-wy)*dy))/(2*half)));
      const total=support[0]+support[1]+support[2];
      const frost=support[1]/total, kell=support[2]/total, alder=support[0]/total;
      // Needles cluster near the northern approaches and thin around the south
      // side of Aldermoot. The grove remains tied to the same registered trunks.
      const north=smooth((anchors[8][1]+66-y)/220);
      const copse=smooth((field(x/10,y/10,778)-.25)/.54);
      const outskirts=smooth((anchors[8][1]+180-y)/130);
      const evergreen=alder*copse*outskirts*(.22+.78*north);
      const drift=smooth((frost-.13)/.70+(field(x/3.6,y/3.6,779)-.5)*.36);
      const packed=Math.round(frost*255)|(Math.round(kell*255)<<8)|
        (Math.round(evergreen*255)<<16)|(Math.round(drift*255)<<24);
      cache[i]=(packed+1)>>>0;
      return packed>>>0;
    }
    function at(x,y,out={}) {
      const gx=Math.max(0,Math.min(w-1,x))/period, gy=Math.max(0,Math.min(h-1,y))/period;
      const cx=Math.floor(gx),cy=Math.floor(gy), fx=gx-cx,fy=gy-cy;
      const a=grid(cx,cy),b=grid(cx+1,cy),c=grid(cx,cy+1),d=grid(cx+1,cy+1);
      const read=shift=>mix(mix(a>>>shift&255,b>>>shift&255,fx),mix(c>>>shift&255,d>>>shift&255,fx),fy)/255;
      out.highwatch=read(0);out.kell=read(8);
      out.aldermoot=Math.max(0,1-out.highwatch-out.kell);
      out.evergreen=read(16);out.snow=read(24);
      return out;
    }
    const {cells,patches}=mainland(w,h,anchors,atlas), stride=Math.ceil(w/8);
    function border(x,y,reg){
      if(!reg||reg===2||reg===5)return 0;
      const block=cells[(y>>3)*stride+(x>>3)];
      return block?patches[block-1][(y&7)*8+(x&7)]:0;
    }
    // A chart pixel can cover many ground patches. Blend their pigments
    // continuously, including all three neighbours at a watershed. Compute
    // only near a bisector and share scratch across the chart scan.
    const ids=[1,3,4,6,7,8],dist=new Float64Array(9),ink=[0,0,0];
    const limits=ids.every(id=>anchors[id])?ids.map(id=>{
      const [a,b]=anchors[id];
      return ids.filter(j=>j!==id).map(j=>{
        const [u,v]=anchors[j],d=Math.hypot(u-a,v-b);
        return [(a+u)/2,(b+v)/2,(u-a)/d,(v-b)/d];
      });
    }):null;
    function chart(x,y,r,base,colours,k){
      const sides=limits&&limits[ids.indexOf(r)];
      if(!sides)return base;
      let edge=Infinity;
      for(const p of sides)edge=Math.min(edge,(p[0]-x)*p[2]+(p[1]-y)*p[3]);
      if(edge>=112)return base;
      const u=x+58*(field(x/49,y/49,836)-.5)+14*(field(x/12,y/12,838)-.5);
      const v=y+56*(field(x/53,y/53,837)-.5)+16*(field(x/14,y/14,839)-.5);
      let closest=Infinity,total=0;
      for(const id of ids){
        const a=u-anchors[id][0],b=v-anchors[id][1];
        dist[id]=Math.sqrt(a*a+b*b);
        closest=Math.min(closest,dist[id]);
      }
      ink.fill(0);
      for(const id of ids){
        const weight=smooth(1-(dist[id]-closest)/164);
        if(!weight)continue;
        total+=weight;
        const c=colours[id][k];
        for(let j=0;j<3;j++)ink[j]+=weight*c[j];
      }
      const strength=smooth((112-edge)/68);
      for(let j=0;j<3;j++)ink[j]=mix(base[j],ink[j]/total,strength);
      return ink;
    }
    return {at,border,chart,cacheBytes:cache.byteLength+cells.byteLength+patches.length*64};
  }

  function natural(m,i) {
    const t=m.t[i];
    const family=m.north?.border?.(i%m.w,Math.floor(i/m.w),m.reg[i])||m.reg[i];
    if(!northern(family))return false;
    if(t<2||t===9)return true;
    if(t!==5||m.surface?.[i])return false;
    const w=m.w, x=i%w;
    if(x<2||x>=w-2)return false;
    return ![i-2,i-1,i+1,i+2,i-w,i+w,i-2*w,i+2*w].some(j=>m.t[j]===4||m.t[j]===6);
  }

  function foliage(x,y,reg,biome,climate) {
    const {highwatch,kell,evergreen}=climate;
    const shade=landscape.hash(x,y,783), species=landscape.hash(x,y,784);
    const pine=highwatch+evergreen*.86;
    if(shade<pine) return {region:7, snowless:species>smooth((highwatch-.14)/.67)};
    if(shade<pine+kell) {
      // Birch establishes before the large fungal canopy.
      const mushroom=species<.57*smooth((kell-.28)/.58);
      return {region:6,species:mushroom?0:1};
    }
    return {region:reg===7||reg===6?8:landscape.family(reg,biome)};
  }

  function weather({highwatch,kell,aldermoot}) {
    return {snow:highwatch,mote:kell+aldermoot*.32,ambient:.20*kell+.02*aldermoot};
  }

  function tone(out,base,climate,wooded,stone) {
    const {evergreen,kell,snow}=climate;
    const kind=stone?2:wooded?1:0, shale=shaleTones[kind], ice=frostTones[kind];
    for(let channel=0;channel<3;channel++){
      const warm=mix(base[channel],pine[channel],evergreen*(wooded?.78:.56));
      out[channel]=mix(mix(warm,shale[channel],kell),ice[channel],snow);
    }
    return out;
  }
  // A full sample of padding remains after this one-tile filter. Adjacent
  // chunks use identical world samples, even at diagonal trail corners.
  function featherFloor(field,side,scratch,raw,wetRank){
    const last=side-4;
    for(let y=0;y<side;y++)for(let x=4;x<last;x++){
      const i=y*side+x;
      let sum=5*field[i];
      for(let d=1;d<=4;d++)sum+=(5-d)*(field[i-d]+field[i+d]);
      scratch[i]=sum/25;
    }
    for(let y=4;y<last;y++)for(let x=4;x<last;x++){
      const i=y*side+x;
      if(raw[i]<wetRank){field[i]=0;continue;}
      let sum=5*scratch[i];
      for(let d=1;d<=4;d++)sum+=(5-d)*(scratch[i-side*d]+scratch[i+side*d]);
      field[i]=Math.round(sum/25);
    }
  }
  return {create,northern,natural,foliage,weather,tone,featherFloor};
})();
if(typeof module!=='undefined')module.exports=NorthernBiomes;
