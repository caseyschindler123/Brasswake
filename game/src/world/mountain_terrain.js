const MountainTerrain = (() => {
  const regions = [
    null,
    { material: 'limestone', widths: [34, 26, 20], art: [10, 1, 3], peaks: .15 },
    { material: 'moss', widths: [20], art: [10, 1], peaks: 0 },
    { material: 'sandstone', widths: [52, 40, 34, 26, 20], art: [9, 8], peaks: .1 },
    { material: 'limestone', widths: [34, 26, 20], art: [10, 3, 1], peaks: .1 },
    { material: 'basalt', widths: [52, 40, 34, 26, 20], art: [7], peaks: .35 },
    { material: 'slate', widths: [52, 40, 34, 26, 20], art: [8, 2, 6], peaks: .25 },
    { material: 'granite', widths: [64, 52, 40, 34, 26, 20], art: [4], peaks: .45 },
    { material: 'marble', widths: [52, 40, 34, 26, 20], art: [10, 1, 3], peaks: .15 }
  ];
  const category = size => size >= 500 ? 'range' : size >= 45 ? 'ridge' : 'outcrop';

  function* plan({ w, h, t, reg }) {
    const ids = new Int32Array(t.length);
    let queue = new Int32Array(Math.min(t.length, 4096));
    const formations = [null];
    for (let y = 0; y < h; y++) {
      if (y % 128 === 0) yield y / h;
      for (let x = 0; x < w; x++) {
        const first = y * w + x;
        if (t[first] !== 9 || ids[first]) continue;
        const id = formations.length;
        let size = 1, left = x, right = x, top = y, bottom = y;
        const counts = new Uint32Array(regions.length);
        queue[0] = first;
        ids[first] = id;
        for (let head = 0; head < size; head++) {
          const i = queue[head], xx = i % w, yy = Math.floor(i / w);
          if (head > 0 && head % 16384 === 0) yield y / h;
          left = Math.min(left, xx);
          right = Math.max(right, xx);
          top = Math.min(top, yy);
          bottom = Math.max(bottom, yy);
          counts[reg[i]]++;
          for (let direction = 0; direction < 4; direction++) {
            const next = direction === 0 ? (xx > 0 ? i - 1 : -1)
              : direction === 1 ? (xx + 1 < w ? i + 1 : -1)
              : direction === 2 ? i - w : i + w;
            if (t[next] !== 9 || ids[next]) continue;
            ids[next] = id;
            if (size === queue.length) {
              const bigger = new Int32Array(Math.min(t.length, queue.length * 2));
              bigger.set(queue);
              queue = bigger;
            }
            queue[size++] = next;
          }
        }
        let region = 1;
        for (let r = 2; r < regions.length; r++) if (counts[r] > counts[region]) region = r;
        formations.push({ id, size, region, material: regions[region].material,
          category: category(size), bounds: [left, top, right, bottom] });
      }
    }
    return { ids, formations };
  }

  // Follow a continuous dry contour, preferring uneven shoulders on either
  // side. A near-water tile must leave room for fractional foot movement.
  function saddle(surface, reachable = surface.seen) {
    const {w,h,t,reg,solid,occ} = surface;
    const left = 1080, top = 190, right = Math.min(1950,w-12), bottom = Math.min(800,h-12);
    const height = bottom-top, width = right-left, length = 49;
    if (height <= 2 || width < length) return null;
    const leg = new Uint8Array(width*height);
    const previous = new Int8Array(leg.length);
    const score = new Uint32Array(leg.length);
    const localRock = i => t[i] === 9 && (!surface.rangeIndex || solid[i]);
    const open = i => reg[i] === 7 && !solid[i] && !occ.has(i)
      && (!reachable || reachable[i]) && [0,1,2,5,9].includes(t[i]);
    let best = 0, finish = -1;
    for (let x = 0; x < width; x++) for (let y = 1; y < height-1; y++) {
      const at = (top+y)*w+left+x, key = x*height+y;
      if (!open(at) || !open(at-w) || !open(at+w)) continue;
      let step = 0, longest = 0, bestPrevious = 0;
      if (x) for (const dy of [0,-1,1]) {
        if (dy && !open(at-w*dy)) continue;
        const neighbor = key-height+dy;
        if (leg[neighbor] > longest || leg[neighbor] === longest && score[neighbor] > bestPrevious) {
          longest = leg[neighbor];
          bestPrevious = score[neighbor];
          step = dy;
        }
      }
      previous[key] = step;
      leg[key] = Math.min(length,longest+1);
      const north = localRock(at-4*w) || localRock(at-6*w) || localRock(at-8*w);
      const south = localRock(at+4*w) || localRock(at+6*w) || localRock(at+8*w);
      const shoulders = Number(north)+Number(south)+Number(north && south)*8;
      const wet = t[at-4*w] === 4 || t[at+4*w] === 4;
      score[key] = Math.round(bestPrevious*.93) + (wet ? 0 : shoulders);
      // Prefer a paired rocky profile near the midpoint of the route.
      const middle = at-24;
      const framed = (localRock(middle-5*w) || localRock(middle-8*w))
        && (localRock(middle+5*w) || localRock(middle+8*w));
      const placement = score[key] + Number(framed)*160;
      if (leg[key] === length && placement > best) {
        best = placement;
        finish = key;
      }
    }
    if (finish < 0) return null;
    const path = [];
    for (let n = 0, key = finish; n < length; n++) {
      const x = left+Math.floor(key/height), y = top+key%height;
      const radius = n < 6 || n >= length-7 ? 4 : n > 16 && n < 28 ? 2 : 3;
      path.push([x,y,radius]);
      key += previous[key]-height;
    }
    return { id:'highwatch-saddle', path:path.reverse() };
  }

  const widths = [64, 52, 40, 34, 26, 20, 15];
  function artFor(region, width, formation) {
    const style = regions[region] || regions[1];
    const available = formation?.category === 'range' ? style.widths
      : formation?.category === 'ridge' ? [20, 15] : [];
    return available.includes(width) ? style.art : [];
  }

  // On the diagonal surface u = x - y and depth = x + y. A tile's
  // front corner is two depth units beyond its back corner. Between
  // adjacent columns the two possible front edges have slopes ±1.
  function contact(cells, stride) {
    let lo=Infinity,hi=-Infinity,back=Infinity,front=-Infinity;
    for(const i of cells){
      const x=i%stride,y=Math.floor(i/stride);
      lo=Math.min(lo,x-y);hi=Math.max(hi,x-y);
      back=Math.min(back,x+y);front=Math.max(front,x+y+2);
    }
    if(!cells.length)return null;
    const edge=new Uint16Array(hi-lo+1);
    for(const i of cells){
      const x=i%stride,y=Math.floor(i/stride),k=x-y-lo;
      edge[k]=Math.max(edge[k],x+y+2);
    }
    return {lo,hi,back,front,edge};
  }

  function frontDepth({lo,edge},u) {
    const k=Math.floor(u)-lo,t=u-Math.floor(u);
    return Math.max((edge[k]||-Infinity)-t,(edge[k+1]||-Infinity)-(1-t),
      t===0&&edge[k-1]?edge[k-1]-1:-Infinity);
  }

  // Visual elevation in canvas pixels. Only the rock footprint is solid.
  const reliefStyles = [
    null,
    { rise: 50, pitch: 21, grain: 9, beds: 2.9, ledge: .22, color: '#8b8067', light:'#dcd2a4', dark:'#403d2c' },
    { rise: 30, pitch: 12, grain: 14, beds: 3.6, ledge: .12, color: '#746f51', light:'#b9b683', dark:'#303927' },
    { rise: 63, pitch: 25, grain: 8, beds: 3.1, ledge: .29, color: '#a17b57', light:'#e0b680', dark:'#563b30' },
    { rise: 36, pitch: 16, grain: 13, beds: 3.8, ledge: .15, color: '#8b8266', light:'#d4c593', dark:'#413d2a' },
    { rise: 66, pitch: 25, grain: 7, beds: 2.6, ledge: .25, color: '#62524a', light:'#ad8d7f', dark:'#261e25' },
    { rise: 65, pitch: 25, grain: 6, beds: 2.3, ledge: .29, color: '#6a6577', light:'#ada5b4', dark:'#272637' },
    { rise: 96, pitch: 31, grain: 12, beds: 3.4, ledge: .21, color: '#85898e', light:'#edf0ec', dark:'#344751' },
    { rise: 54, pitch: 20, grain: 13, beds: 3.6, ledge: .20, color: '#9b907e', light:'#ded1b5', dark:'#4f4240' }
  ];

  function stoneSeed(a,b) {
    let n=Math.imul(a+301,374761393)+Math.imul(b+569,668265263);
    n=Math.imul(n^(n>>>13),1274126177);
    return (n^(n>>>16))>>>0;
  }

  function reliefNoise(x,y,grain) {
    const u=x/grain,v=y/grain,i=Math.floor(u),j=Math.floor(v);
    const ease=t=>t*t*(3-2*t);
    const a=ease(u-i),b=ease(v-j);
    return ((stoneSeed(i,j)*(1-a)+stoneSeed(i+1,j)*a)*(1-b)+
      (stoneSeed(i,j+1)*(1-a)+stoneSeed(i+1,j+1)*a)*b)/4294967296;
  }

  // Spacing and dimensions are in projected field pixels. The existing
  // survey owns the rise limit, rock material, physical cells and passages.
  const profiles = [
    null,
    { pitch:29, step:26, breadth:2.14, bank:45, ground:'meadow',    apron:23 },
    { pitch:34, step:21, breadth:2.32, bank:27, ground:'marsh',     apron:18 },
    { pitch:35, step:33, breadth:1.82, bank:33, ground:'dry',       apron:21 },
    { pitch:42, step:24, breadth:2.23, bank:36, ground:'meadow',    apron:23 },
    { pitch:11, step:23, breadth:1.58, bank:37, ground:'volcanic',  apron:17 },
    { pitch:25, step:32, breadth:1.86, bank:40, ground:'forest',    apron:21 },
    { pitch:47, step:41, breadth:2.10, bank:40, ground:'snow',      apron:19 },
    { pitch:34, step:31, breadth:1.86, bank:32, ground:'lush',      apron:26 }
  ];

  // Select whole painted silhouettes before drawing. The material remains
  // stable as the player moves between neighbouring courses.
  function ridgePiece(region,row,w,h,seed) {
    const kind=seed%13,low=row<0||w<23||h<19;
    if(region===3)return low?(kind<8?'ridge1':'ridge0'):kind<7?'sandstone0':'sandstone1';
    if(region===2)return low&&kind<5?'boulders':kind<8?'ridge1':'ridge0';
    if(region===4&&!low)return kind<5?'cliff':kind<10?'ridge1':'ridge0';
    if(region===6&&!low)return kind<4?'peak2':kind<7?'peak0':kind<11?'ridge0':'cliff';
    if(region===8&&!low)return kind<5?'cliff':kind<9?'ridge0':kind<11?'peak1':'ridge1';
    if(row===-2)return kind<6?'ridge0':'ridge1';
    if(low)return kind<6?'boulders':kind<9?'ridge0':'ridge1';
    if(region===7){
      if(w<53||h<41)return kind<7?'ridge0':'ridge1';
      return kind<5?'snowpeak1':kind<9?'snowpeak0':kind<11?'peak0':'peak1';
    }
    return kind<4&&h>32?'cliff':kind<7?'ridge0':kind<10?'ridge1':kind===12?'peak0':'peak1';
  }

  // Work in absolute projected ground coordinates. Each cell contributes
  // one diamond to the connected strips beneath the painted escarpment.
  function ridgeCourses(region,cells,stride,tile,joined=false) {
    if(!profiles[region])return null;
    const ice=region===7,fire=region===5;
    const {bank,apron}=profiles[region];
    let {pitch,step,breadth}=profiles[region];
    if(joined){
      // Fewer, broader silhouettes on the continuous ridge. Keep the
      // high points inside the solid rock and step down at the far edge.
      pitch*=ice?.91:fire?1.36:1.23;
      step*=ice?.93:1.16;
      breadth*=ice?1.4:fire?1.04:1.13;
    }
    const footprint=new Set(cells);
    const bands=new Map(),faces=[];
    for(const i of cells){
      const x=i%stride,y=Math.floor(i/stride);
      for(let k=-tile+2;k<tile;k+=4){
        const u=(x-y)*tile+k,v=(x+y+1)*tile/2;
        const col=Math.floor(u/4);
        if(!bands.has(col))bands.set(col,[]);
        bands.get(col).push([v-(tile-Math.abs(k))/2,v+(tile-Math.abs(k))/2]);
      }
    }
    for(const spans of bands.values()){
      spans.sort((a,b)=>a[0]-b[0]);
      let j=0;
      for(const [a,b] of spans){
        if(j&&spans[j-1][1]>=a)spans[j-1][1]=b;
        else spans[j++]=[a,b];
      }
      spans.length=j;
    }
    if(!bands.size)return faces;
    let lo=Infinity,hi=-Infinity;
    for(const col of bands.keys()){lo=Math.min(lo,col*4);hi=Math.max(hi,col*4+4);}
    const supported=(x,y,w)=>{
      const gx=Math.floor((y+x/2)/tile),gy=Math.floor((y-x/2)/tile);
      if(!footprint.has(gy*stride+gx))return false;
      for(let i=Math.floor((x-w/2)/4);i<=Math.floor((x+w/2)/4);i++){
        const span=bands.get(i)?.find(([a,b])=>y>=a-3&&y<=b+2);
        if(!span)return false;
      }
      return true;
    };
    // Fit an irregular apron to the front, then continue the higher
    // courses inward. Each face has a supported foot, even at a bend.
    for(let x=lo+4;x<hi;){
      const seed=stoneSeed(x,region),col=Math.floor(x/4);
      const spacing=pitch*(.69+.39*(seed&255)/255);
      for(const [a,b] of bands.get(col)||[]){
        const roll=reliefNoise(x,b,87);
        const initial=fire?12:ice?17:11;
        for(let row=0;row===0||b-initial-row*step>=a-3;row++){
          const key=stoneSeed(x,row+31*region);
          const u=x+(row?((key&255)/255-.5)*pitch*.5:0);
          const v=Math.max(a+1,b-initial-row*step+((key>>>8&255)/255-.5)*initial*.69);
          const w=pitch*breadth*(.84+.36*(key>>>16&255)/255);
          const high=.45+.54*roll+.27*(key>>>24)/255;
          const shelf=fire&&!row?.44+.46*roll+.29*(key>>>24)/255:high+.12*row;
          // One winding low point crosses several adjacent faces, then
          // tapers away into taller ground as the ridge recedes.
          const crest=smooth((reliefNoise(u+v*.38,v*.44,69)-.25)*2.2);
          const shoulder=ice||region===6?.53+.47*crest:.24+.76*crest;
          const lift=Math.min(1,shoulder+row*.19);
          let h=reliefStyles[region].rise*Math.min(1,shelf)*Math.min(1,.44+(b-a)/85)*lift;
          if(joined){
            const height=reliefStyles[region].rise;
            h=Math.min(height,Math.min(v-a+8,h*(ice?1.23:1.42)));
            h=Math.max(6,h);
          }
          for(const scale of [1,.79,.6,.39,.23]){
            if(!supported(u,v,w*scale*.49))continue;
            faces.push({x:u,y:v,w:w*scale,h:h*scale,seed:key,row});break;
          }
        }
      }
      x+=Math.max(5,Math.round(cells.length<26?Math.min(15,spacing):spacing));
    }
    for(let x=lo+3;x<hi;){
      const k=stoneSeed(x,97),band=bands.get(Math.floor(x/4));
      for(const [a,b] of band||[]){
        const y=Math.max(a,b-3-(k&255)/255*4);
        const w=apron*(.55+.87*(k>>>16&255)/255);
        for(const scale of [1,.68,.42,.25]){
          if(!supported(x,y,w*scale*.54))continue;
          faces.push({x,y,w:w*scale,h:w*scale*(.51+.22*(k>>>8&255)/255),seed:k,row:-1});
          break;
        }
      }
      x+=fire?8+k%7:ice?12+k%9:10+k%7;
    }
    // Walk the projected tile boundaries along the base, including both ends.
    const solidStrip=(x,y,w)=>{
      const left=x-w*.2,right=x+w*.2;
      const at=u=>footprint.has(Math.floor((y+u/2)/tile)+stride*Math.floor((y-u/2)/tile));
      if(!at(left)||!at(right))return false;
      for(const sign of [-1,1]){
        const start=sign*2*y;
        for(let u=start+Math.ceil((left-start)/(2*tile))*2*tile;u<right;u+=2*tile)
          if(!at(u)||!at(Math.min(right,u+.001)))return false;
      }
      return true;
    };
    // Follow the near edge with broad turf, snow or ash banks. Keep
    // the bases on solid ground and never span a pass between strips.
    if(cells.length>10)for(let x=lo+18;x<hi;x+=(joined?50:32)+stoneSeed(x,71)%23){
      for(const [a,b] of bands.get(Math.floor(x/4))||[]){
        if(b-a<14)continue;
        const seed=stoneSeed(x,b);
        const w=81+seed%35;
        const roll=reliefNoise(x,b*.63,67);
        const h=Math.min(reliefStyles[region].rise,bank*(1.17-.40*roll));
        for(const scale of [1,.8,.62,.44]){
          const y=b-2-w*scale*.105;
          if(!supported(x,y,w*scale*.42))continue;
          if(!solidStrip(x,y,w*scale))continue;
          faces.push({x,y,w:w*scale,h:h*scale,seed,row:-3});
          // Continue occasional sheltered benches higher on a broad face.
          const ledge=y-step*1.7;
          if(b-a>step*2.5&&roll<.63&&supported(x,ledge,w*scale*.57)&&solidStrip(x,ledge,w*scale))
            faces.push({x,y:ledge,w:w*scale*.92,h:h*scale*.76,seed:seed>>>1,row:-3});
          break;
        }
      }
    }
    // A limestone formation can turn faster than the course spacing.
    // Underlay the turns with sloping shelves. Leave every open cell clear.
    if(region===1||region===4||(ice&&joined)){
      const columns=new Map();
      const bucket=x=>{
        const key=Math.floor(x/tile);
        if(!columns.has(key))columns.set(key,[]);
        return columns.get(key);
      };
      for(const p of faces)bucket(p.x).push(p);
      for(const i of [...cells].sort((a,b)=>a-b)){
        const gx=i%stride,gy=Math.floor(i/stride);
        const x=(gx-gy)*tile,y=(gx+gy+1)*tile/2;
        const covers=p=>p.y>=y-3&&p.y<=y+p.h*.69&&Math.abs(p.x-x)<p.w*.35;
        if(bucket(x).some(covers)||bucket(x-tile).some(covers)||bucket(x+tile).some(covers))continue;
        const seed=stoneSeed(gx,gy);
        if(ice)faces.push({x,y:y+4,w:42+seed%24,h:25+(seed>>>8)%16,seed,row:-2});
        else faces.push({x,y,w:26+seed%9,h:15+(seed>>>8)%9,seed,row:-2});
      }
    }
    // Narrow corners left between adjacent runs need a single grounded stone.
    if(!faces.length&&cells.length){
      const i=cells.reduce((a,b)=>Math.min(a,b)),x=i%stride,y=Math.floor(i/stride);
      faces.push({x:(x-y)*tile,y:(x+y+1)*tile/2,w:18,h:12,seed:stoneSeed(x,y),row:-1});
    }
    return faces.sort((a,b)=>(a.y-(a.row<0?0:3))-(b.y-(b.row<0?0:3))||a.x-b.x);
  }

  // Emit the same vertices for shared corners. Exterior corners stay
  // on grade, including the banks of a gap inside the rock footprint.
  function reliefMesh(cells,stride,region,tile,emit,heightLimit) {
    if(!cells.length)return;
    let left=stride,top=Infinity,right=0,bottom=0;
    for(const i of cells){
      const x=i%stride,y=Math.floor(i/stride);
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    const w=right-left+1,h=bottom-top+1,steps=cells.length<=24?4:2;
    const occupied=new Uint8Array(w*h);
    for(const i of cells)occupied[(Math.floor(i/stride)-top)*w+i%stride-left]=1;
    const has=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&occupied[y*w+x];
    const columns=w*steps+1,rows=h*steps+1;
    const depth=new Float32Array(columns*rows);
    for(let y=1;y<rows-1;y++)for(let x=1;x<columns-1;x++){
      const a=Math.floor(x/steps),b=Math.floor(y/steps);
      const west=a-Number(x%steps===0),north=b-Number(y%steps===0);
      if(has(a,b)&&has(west,b)&&has(a,north)&&has(west,north))depth[y*columns+x]=Infinity;
    }
    const diagonal=Math.SQRT2;
    for(let y=1;y<rows-1;y++)for(let x=1;x<columns-1;x++){
      const i=y*columns+x;
      if(depth[i])depth[i]=Math.min(depth[i-1]+1,depth[i-columns]+1,
        depth[i-columns-1]+diagonal,depth[i-columns+1]+diagonal);
    }
    for(let y=rows-2;y>0;y--)for(let x=columns-2;x>0;x--){
      const i=y*columns+x;
      if(depth[i])depth[i]=Math.min(depth[i],depth[i+1]+1,depth[i+columns]+1,
        depth[i+columns-1]+diagonal,depth[i+columns+1]+diagonal);
    }
    const style=reliefStyles[region]||reliefStyles[1];
    const z=(x,y,d)=>{
      if(d<=0)return 0;
      const fold=reliefNoise(x+.27*y,y-.17*x,style.grain);
      const breaks=reliefNoise(x+9,y-13,style.grain*.38);
      const width=1-Math.exp(-d*style.pitch/style.rise);
      const drift=Math.min(1,d/.58);
      if(region===1||region===7){
        // Broad shoulders break into lobes where the crest bends inland.
        // Adjacent faces share these world-space vertices at tile edges.
        const lobe=region===7?reliefNoise(x-.48*y,y+.34*x,6.5):
          reliefNoise(x-y,(x+y)*.32,5.4);
        const inlet=reliefNoise(x*.66+y*.37,y*1.3-x*.28,3.7);
        const mass=region===7?.42+.32*fold+.24*lobe+.11*breaks:
          .35+.15*fold+.47*smooth((lobe-.16)/.65)+.1*breaks;
        // Tallyport has low stone below the larger shoulders. Recess the
        // raised faces by different amounts along that low rocky apron.
        const apron=region===1?1.55*smooth((.74-lobe)*2.25)*smooth((inlet+.27)*1.25):0;
        const grade=region===1?smooth(d/(.58+apron)):drift;
        const shoulder=width*style.rise*mass*grade*(2-grade);
        const riseAt=region===7?.6+2*inlet+.9*lobe:.52+1.5*inlet+.8*breaks;
        const ledge=smooth((d-riseAt)/(.68+.78*lobe))*smooth((lobe-.23)*2.4);
        const lift=(region===7?22:16)*ledge;
        const slope=shoulder+lift*(1-shoulder/style.rise);
        return heightLimit?heightLimit(x,y,slope):slope;
      }
      const layer=(d+.17*x-.13*y+2.5*(fold-.5)+1.1*(breaks-.5))/style.beds;
      const eroded=(.5+.5*Math.cos(layer*2*Math.PI))**6;
      const slope=width*style.rise*(.45+.34*fold+.18*breaks)*(1-style.ledge*eroded)*
        drift*(2-drift);
      return heightLimit?heightLimit(x,y,slope):slope;
    };
    const heights=new Float32Array(depth.length);
    const roundBack=region===1&&cells.length>24;
    const insetX=roundBack?new Float32Array(depth.length):null;
    const insetY=roundBack?new Float32Array(depth.length):null;
    for(let y=1;y<rows-1;y++)for(let x=1;x<columns-1;x++){
      const i=y*columns+x;
      const d=depth[i]/steps;
      if(!d)continue;
      const worldX=left+x/steps,worldY=top+y/steps;
      let rise=z(worldX,worldY,d);
      if(roundBack&&d<1.5){
        // Recess a few shallow parts of the uphill-facing rim. Adjacent
        // tiles share these vertices; downhill toes stay on their footing.
        const backX=Math.max(0,depth[i+1]-depth[i-1]);
        const backY=Math.max(0,depth[i+columns]-depth[i-columns]);
        const back=backX+backY;
        if(back>0){
          const across=worldX-worldY,along=(worldX+worldY)*.44;
          const recess=smooth((.38*reliefNoise(across,along,2.8)+.62*reliefNoise(across,along,1.5)-.13)*1.53);
          const inset=.29*recess*(1-smooth(d/.95));
          insetX[i]=inset*backX/back;
          insetY[i]=inset*backY/back;
          const dip=10*recess*smooth(d/.44)*(1-smooth((d-.58)/.92));
          rise=Math.max(0,rise-dip);
          if(heightLimit&&rise>0)rise=heightLimit(worldX+insetX[i],worldY+insetY[i],rise);
        }
      }
      heights[i]=rise;
    }
    const point=(u,v)=>{
      const i=v*columns+u;
      const gx=(heights[i+Number(u<columns-1)]-heights[i-Number(u>0)])*steps/2;
      const gy=(heights[i+Number(v<rows-1)*columns]-heights[i-Number(v>0)*columns])*steps/2;
      return [left+u/steps+(insetX?.[i]??0),top+v/steps+(insetY?.[i]??0),heights[i],depth[i]/steps,gx/tile,gy/tile];
    };
    const face=(a,b,c)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
      const rise=c[2]-a[2],mx=c[0]-a[0],my=c[1]-a[1];
      const nx=(dy*rise-dz*my)/tile,ny=(dz*mx-dx*rise)/tile,nz=dx*my-dy*mx;
      const sun=(.58*nx-.69*ny+.43*nz)/Math.hypot(nx,ny,nz);
      const shade=Math.max(0,Math.min(7,Math.round(3+6*(sun-.43))));
      emit(a,b,c,shade);
    };
    for(const i of cells){
      const x=(i%stride-left)*steps,y=(Math.floor(i/stride)-top)*steps;
      for(let v=y;v<y+steps;v++)for(let u=x;u<x+steps;u++){
        const a=point(u,v),b=point(u+1,v),c=point(u+1,v+1),d=point(u,v+1);
        // Follow the flatter diagonal through a shoulder. A four-sided
        // fan would put a visible apex on each tile.
        if(Math.abs(a[2]-c[2])<=Math.abs(b[2]-d[2])){
          face(a,b,c);face(a,c,d);
        }else{
          face(a,b,d);face(b,c,d);
        }
      }
    }
  }

  // Project compact geometry in world space. The renderer can bin each
  // triangle once, then paint only the patches that reach the camera.
  function reliefVertex([x,y,z,edge,dx,dy],shape,tile) {
    return [(x-y-shape.lo+1)*tile,(x+y-shape.back)*tile/2-z,
      x+y,edge,(dx-dy)*.5,dx+dy];
  }

  const reliefPatch={side:64,pixels:80,detail:88,gutter:1,minDetail:4,byteLimit:1410592,archBytes:19200};
  function reliefScratch(size=reliefPatch.pixels) {
    const n=size*size,padded=(size+2)**2;
    return {depth:new Float32Array(n),edges:new Float32Array(n),dx:new Float32Array(n),
      dy:new Float32Array(n),bump:new Float32Array(padded),grain:new Float32Array(padded)};
  }

  function reliefCache(demand,maxDetail=reliefPatch.detail) {
    const {pixels,gutter,minDetail,byteLimit,archBytes}=reliefPatch;
    const solve=pixels+2;
    // Four solve planes, two padded lighting planes and one coarse RGBA buffer.
    const scratchBytes=4*(5*solve**2+2*(solve+2)**2);
    const available=byteLimit-archBytes-scratchBytes;
    const backing=Math.sqrt(available/(4*(demand+1)))-2*gutter;
    const resolution=Math.min(maxDetail,Math.max(minDetail,Math.floor(backing/minDetail)*minDetail));
    // Reserve one backing for the shared ImageData before counting canvases.
    const capacity=Math.floor(available/(4*(resolution+2*gutter)**2))-1;
    return {detail:resolution,capacity};
  }

  const stonePalettes=[null,
    [139,132,106,.19,.15,34],[115,119,87,.12,.33,39],[167,117,75,.12,-.16,22],
    [133,128,101,.17,.23,46],[78,69,65,.02,.23,34],[98,96,116,.35,-.26,28],
    [115,127,144,-.18,-.38,35],[147,137,123,.15,.25,49]
  ];
  const talusPalettes=[null,
    [111,105,82],[92,98,68],[137,100,69],[110,104,78],
    [63,57,55],[78,77,98],[119,139,159],[115,109,89]
  ];
  const unit=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>{n=unit(n);return n*n*(3-2*n);};
  const seam=n=>Math.abs(n-Math.round(n));

  function referenceStone(bump,grain,j,X,Y,ice) {
    // Displaced stone plates come from uneven neighboring centers. This
    // avoids drawing a periodic fracture or ledge across an entire face.
    const warp=reliefNoise(X,Y,31)-.5,small=reliefNoise(X,Y,8)-.5;
    const broad=reliefNoise(X*.88,Y*.67,52)-.5;
    const u=(X+(ice?-.32:.19)*Y+18*warp+4*small)/(ice?44:26);
    const v=(Y+(ice?.27:-.34)*X+(ice?36:24)*broad+(ice?8:4)*small)/(ice?16:32);
    const ix=Math.floor(u),iy=Math.floor(v);
    let nearest=Infinity,runnerUp=Infinity,centerV=0,chip=0;
    for(let y=iy-1;y<=iy+1;y++)for(let x=ix-1;x<=ix+1;x++){
      const seed=stoneSeed(x,y);
      const a=u-x-.13-(seed&255)*.74/255;
      const b=v-y-.13-((seed>>>8)&255)*.74/255;
      const dist=a*a+b*b;
      if(dist<nearest){runnerUp=nearest;nearest=dist;centerV=b;chip=(seed>>>24)/255;}
      else if(dist<runnerUp)runnerUp=dist;
    }
    const joint=smooth((.21-(runnerUp-nearest))*4.8);
    const fracture=joint*smooth((small+.19+broad*.86)*2.5)*smooth((centerV+.16)*4.1)*chip;
    const crown=smooth((.42-nearest)*2.7);
    const slab=crown*(ice?.36+.64*chip:chip**1.7)*(ice?1-.76*centerV:1+.3*centerV);
    const mineral=reliefNoise(X*1.22,Y*1.55,2.3)-.5;
    bump[j]=(ice?33:31)*broad+13*warp+(ice?6.1:7.7)*slab-
      (ice?1.7:1.3)*fracture+1.9*small+.75*mineral;
    grain[j]=16*warp+18*small+34*mineral+6*slab-6*fracture;
  }

  function paintReliefPatch(out,scratch,triangles,indices,region,anchorX,anchorY,ox,oy,
    size=reliefPatch.pixels,span=reliefPatch.side,clearance) {
    const {depth,edges,dx,dy,bump,grain}=scratch;
    depth.fill(-Infinity);
    out.fill(0);
    const step=span/size,rx=1/step,wide=size+2;
    for(const at of indices){
      const ax=triangles[at],ay=triangles[at+1],bx=triangles[at+6],by=triangles[at+7],
        cx=triangles[at+12],cy=triangles[at+13];
      const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(Math.abs(det)<1e-7)continue;
      const left=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-ox)*rx-.5));
      const right=Math.min(size-1,Math.floor((Math.max(ax,bx,cx)-ox)*rx-.5));
      const top=Math.max(0,Math.ceil((Math.min(ay,by,cy)-oy)*rx-.5));
      const bottom=Math.min(size-1,Math.floor((Math.max(ay,by,cy)-oy)*rx-.5));
      for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
        const X=ox+(x+.5)*step-cx,Y=oy+(y+.5)*step-cy;
        const a=((by-cy)*X+(cx-bx)*Y)/det,b=((cy-ay)*X+(ax-cx)*Y)/det,c=1-a-b;
        if(Math.min(a,b,c)<-1e-5)continue;
        const j=y*size+x;
        const blend=k=>triangles[at+k]*a+triangles[at+6+k]*b+triangles[at+12+k]*c;
        const z=blend(2);
        if(z<depth[j])continue;
        depth[j]=z;edges[j]=blend(3);dx[j]=blend(4);dy[j]=blend(5);
      }
    }
    const [red,green,blue,lean,tilt,beds]=stonePalettes[region]||stonePalettes[1];
    const talus=talusPalettes[region]||talusPalettes[1];
    const ice=region===7,fire=region===5,sand=region===3,reference=region===1||ice;
    for(let y=0;y<wide;y++)for(let x=0;x<wide;x++){
      const X=anchorX+ox+(x-.5)*step,Y=anchorY+oy+(y-.5)*step,j=y*wide+x;
      if(reference){referenceStone(bump,grain,j,X,Y,ice);continue;}
      // Tilt and perturb the strata as in the design study. The small
      // relief field supplies cracks and grain, separate from the slope.
      const broad=reliefNoise(X*.87,Y,38)-.5;
      const rough=reliefNoise(X,Y*1.18,13)-.5;
      const drift=reliefNoise(X*.9+29,Y*.72,77)-.5;
      const u=X+lean*Y+18*broad+8*rough,v=Y+tilt*X+28*broad+11*rough+28*drift;
      // Bedding runs through a shoulder at different lengths. Faults
      // peter out and offset the beds instead of drawing a grid.
      const bed=v/beds+.32*rough+.7*drift;
      const vertical=u/(fire?24:62)+.45*rough+.8*drift;
      const bedCut=smooth((.095-seam(bed))/.095)*smooth((.25-rough+drift*.48)*2.8);
      const fault=smooth((.065-seam(vertical))/.065)*smooth((rough+.22+drift*.6)*2.5);
      const crack=Math.max(bedCut*(sand?.87:.57),fault*(fire?.91:.48));
      const fold=seam(u/(sand?55:74)+.9*broad+.84*drift);
      const chip=reliefNoise(u*1.7,v*.84,4.8)-.5,dust=reliefNoise(X*1.7,Y,2.5)-.5;
      bump[j]=fold*(fire?9:16)+11*broad+4*rough+2.1*chip+.65*dust-crack*(fire?4.6:3.5);
      grain[j]=19*broad+11*rough+15*chip+10*dust-13*crack;
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const j=y*size+x;
      if(depth[j]===-Infinity)continue;
      const clear=clearance?Number(clearance(ox+(x+.5)*step,oy+(y+.5)*step)):1;
      if(!clear)continue;
      const k=(y+1)*wide+x+1,Z=bump[k],d=edges[j];
      const textureSlope=(reference?.43:.54)*rx;
      const nx=(bump[k+1]-bump[k-1])*textureSlope+dx[j]*.62;
      const ny=(bump[k+wide]-bump[k-wide])*textureSlope+dy[j]*.52;
      const norm=1/Math.sqrt(nx*nx+ny*ny+1);
      const sun=unit((.68*nx+.68*ny+.39)*norm);
      const shade=1/(1+.065*Math.max(0,bump[k-1]-Z,bump[k-wide]-Z));
      const light=(.57+.88*sun)*shade,tone=grain[k];
      let r=red*light+tone,g=green*light+tone,b=blue*light+tone+(1-light)*12;
      const u=anchorX+ox+(x+.5)*step,v=anchorY+oy+(y+.5)*step;
      const mottled=reliefNoise(u,v,23);
      if(reference){
        const upper=ny*norm;
        const recess=Math.max(0,bump[k-1]-Z,bump[k-wide]-Z)*rx;
        const visibility=1/(1+.37*recess);
        const lighting=(ice?.62:.51)+(ice?.68:.9)*sun*(.55+.45*visibility);
        if(ice){
          // Fill the illuminated shelves with snow. Steep exposed faces
          // keep the blue shadows that separate the overlapping ledges.
          const elevation=smooth((Z+8)/21);
          const basin=reliefNoise(u*.83,v*1.17,44);
          const drift=reliefNoise((u+.37*v)*.88,v*.87,21);
          const snow=smooth((.43*elevation+.23*mottled+.32*basin+.15*drift+.31*upper+.14*visibility-
            .19*Math.abs(nx*norm)-.49)*3.1);
          const white=159+31*visibility+31*sun+23*upper+tone*.48;
          r=110*lighting+tone;g=123*lighting+tone;b=139*lighting+tone;
          r+=(white-r)*snow;g+=(white+11-g)*snow;b+=(white+24-b)*snow;
        }else{
          // Pale limestone catches the sun on each buttress. Moss picks
          // up along broad shoulders and breaks into smaller patches.
          const moss=smooth((.55*mottled+.42*reliefNoise(u*.81,v*.93,66)+
            .22*upper-.29*Math.abs(nx*norm)-.18*smooth((d-1.2)/1.45)-.31)*4.0);
          const sunStone=smooth((sun-.49)*2.4);
          r=(171+20*sunStone-39*moss)*lighting+tone;
          g=(166+15*sunStone-23*moss)*lighting+tone;
          b=(147+13*sunStone-44*moss)*lighting+tone;
        }
      }else if(sand){
        const layer=(reliefNoise(u*.23,v-.21*u+Z,10)-.5)*26;
        r+=layer*.75;g+=layer;b+=layer*.8;
      }else if(region===2||region===4||region===8){
        const moss=smooth((mottled-.45-Math.abs(nx*norm)*.22)*3.3);
        r-=moss*13;g+=moss*3;b-=moss*15;
      }else if(fire){
        const rust=smooth((mottled-.5)*3.1)*(1-sun*.56);
        r+=18*rust;g+=5*rust;b-=2*rust;
      }
      // Short fans of weathered material interrupt the toe. Keep the fade
      // inside the emitted surface and leave the protected pad transparent.
      const fan=reliefNoise(u*.73+29,v*1.15,7.5);
      const chips=reliefNoise(u,v*1.27,2.8);
      const edgeBase=.025+.22*(1-fan)**2+.075*(.5-chips);
      const bank=region===1?reliefNoise(u*.76,v*.42,14):0;
      const cutoff=region===1?Math.min(.28,edgeBase+.2*smooth((bank-.15)*1.48)):edgeBase;
      const width=region===1?.22:.34+.24*(1-fan);
      const edge=smooth((d-cutoff)/width);
      const weather=(1-smooth(d/(region===1?.64+1.04*bank:.82)))*(.36+.48*fan);
      const dust=tone*.66+(chips-.5)*16;
      const moss=region===1?smooth((bank-.45)*1.9)*12:0;
      r+=(talus[0]+dust-moss-r)*weather;
      g+=(talus[1]+dust+moss*.49-g)*weather;
      b+=(talus[2]+dust-moss*.81-b)*weather;
      const i=j*4;
      out[i]=r;out[i+1]=g;out[i+2]=b;out[i+3]=Math.round(edge*255*clear);
    }
    return out;
  }

  // Keep the relief solve at its original density. Resample one padded
  // patch at a slightly finer display scale, then pick out mineral grain
  // at that scale. The final patches share the same world sampling lattice.
  function finishReliefPatch(out,source,region,anchorX,anchorY,ox,oy,size=reliefPatch.detail,
    solve=reliefPatch.pixels,span=reliefPatch.side,clearance,gutter=reliefPatch.gutter) {
    const stride=(solve+2)*4,step=span/size,density=solve/size;
    const width=size+2*gutter;
    const startX=Math.round((anchorX+ox)*size/span),startY=Math.round((anchorY+oy)*size/span);
    const fleck=(x,y)=>{
      let k=Math.imul(x+241,374761393)^Math.imul(y-157,668265263);
      k=Math.imul(k^(k>>>13),1274126177);
      return (k^(k>>>16))>>>0;
    };
    for(let row=0;row<width;row++){
      const y=row-gutter,v=(y+.5)*density+.5,vy=Math.floor(v),fy=v-vy,gy=startY+y;
      const nextRow=fy?stride:0;
      for(let col=0;col<width;col++){
        const x=col-gutter,at=(row*width+col)*4;
        const clear=clearance?Number(clearance(ox+(x+.5)*step,oy+(y+.5)*step)):1;
        if(!clear){out.fill(0,at,at+4);continue;}
        const u=(x+.5)*density+.5,ux=Math.floor(u),fx=u-ux,gx=startX+x;
        // At equal densities the outer samples already sit on the exact
        // edge of the solve buffer. Keep zero weights inside that buffer.
        const nextCol=fx?4:0;
        const a=vy*stride+ux*4,b=a+nextCol,c=a+nextRow,d=c+nextCol;
        const w0=source[a+3]*(1-fx)*(1-fy),w1=source[b+3]*fx*(1-fy),
          w2=source[c+3]*(1-fx)*fy,w3=source[d+3]*fx*fy;
        const alpha=w0+w1+w2+w3;
        if(alpha<.5){out.fill(0,at,at+4);continue;}
        const color=k=>(source[a+k]*w0+source[b+k]*w1+source[c+k]*w2+source[d+k]*w3)/alpha;
        const red=color(0),green=color(1),blue=color(2),luma=(red+2*green+blue)/4;
        const fine=fleck(gx,gy),cluster=fleck((gx+gy*.31)|0,gy>>2);
        let micro=((fine&255)-127)*.085+((cluster&255)-127)*.06;
        if(region===1||region===7){
          // Small fractures and mineral flakes stay fixed to the rock.
          // Their lengths taper before they can read as another long vein.
          const X=anchorX+ox+(x+.5)*step,Y=anchorY+oy+(y+.5)*step;
          const pocket=reliefNoise(X,Y,10);
          const flake=reliefNoise(X*1.8+.7*Y+5*pocket,Y-.21*X,3.4);
          const chip=smooth((pocket-.27)*2.7);
          micro+=(region===7?16:22)*(flake-.5)+(region===7?18:25)*chip*
            (smooth((flake-.66)*7)-.73*smooth((.24-flake)*6));
        }
        const scale=region===7?1.15:region===5?.90:1;
        const grit=(fine>>>24)>246&&(cluster>>>24)>91?(region===7&&luma>145?25:17):
          (fine>>>24)<11?-14:0;
        out[at]=red+scale*micro+grit*(region===7?.8:1);
        out[at+1]=green+scale*micro+grit;
        out[at+2]=blue+scale*micro+grit*(region===7?1.12:.85);
        out[at+3]=Math.min(alpha,clear*255);
      }
    }
    return out;
  }

  // Fit the upright painting into the available space on its existing
  // footing. The ground painting and collision keep the surveyed cells.
  // Clearance is measured in short horizontal bands so a road at one
  // end can leave a taller face on the other flank.
  function fitCrest(shape, tile, sourceHeight, roadElevation) {
    const width = (shape.hi - shape.lo + 2) * tile;
    const height = (shape.front - shape.back) * tile / 2;
    const left = width * .035, right = width - left;
    const top = -.45 * sourceHeight, bottom = height * .88;
    const original = {left, top, width: right - left, height: bottom - top};
    const band = tile / 2, bands = Math.ceil(width / band);
    const clearance = new Float64Array(bands).fill(top);
    let constrained = false;
    for (let j = 0; j < bands; j++) {
      const lo = Math.max(left, j * band), hi = Math.min(right, (j + 1) * band);
      if (hi <= lo) continue;
      const u0 = shape.lo - 1 + lo / tile, u1 = shape.lo - 1 + hi / tile;
      const front = Math.max(frontDepth(shape, u0), frontDepth(shape, u1));
      if (!Number.isFinite(front)) continue;
      // Integer tile centers on the diagonals. The projected diamond
      // spans one tile to either side and half a tile up and down.
      for (let u = Math.ceil(u0 - 1); u <= Math.floor(u1 + 1); u++) {
        const side = Math.max(u0 - u, u - u1, 0);
        const halfDepth = 1 - side;
        // Include raised road decks and landings outside the flat-plane
        // bounds. Their actual projected elevation is applied below.
        const lastX = Math.floor((front + halfDepth + u - 1) / 2) + 3;
        const firstX = Math.floor((shape.back + 2 * top / tile + u - 1) / 2) - 3;
        for (let x = firstX; x <= lastX; x++) {
          const y = x - u, depth = x + y + 1;
          const elevation = roadElevation(x, y);
          if (elevation == null) continue;
          const center = (depth - shape.back) * tile / 2 - elevation;
          const halfHeight = halfDepth * tile / 2;
          const lower = center + halfHeight + 1;
          const upper = center - halfHeight - 1;
          const face = (front - shape.back) * tile / 2;
          if (lower <= top || upper >= Math.min(face, bottom)) continue;
          clearance[j] = Math.max(clearance[j], lower);
          constrained = true;
        }
      }
    }
    if (!constrained) return original;

    let best = null, bestArea = 0;
    const available = right - left;
    for (const fraction of [1, .8, .6, .4]) {
      const span = available * fraction;
      for (const position of fraction === 1 ? [0] : [0, .5, 1]) {
        const start = left + (available - span) * position;
        let safeTop = top;
        for (let j = Math.floor(start / band); j < Math.ceil((start + span) / band); j++) {
          safeTop = Math.max(safeTop, clearance[j]);
        }
        const rise = bottom - safeTop;
        const area = span * rise;
        if (rise < tile / 2 || area <= bestArea) continue;
        best = {left: start, top: safeTop, width: span, height: rise};
        bestArea = area;
      }
    }
    return best;
  }

  // Join touching peak stamps once, before the camera can influence which
  // pieces are visible. Keep each union within a single range-sized window.
  function ridgeGroups(stamps,stride) {
    const owner=new Map(),groups=[];
    const root=g=>{
      while(g.parent)g=g.parent;
      return g;
    };
    const join=(a,b)=>{
      if(!b)return a;
      b=root(b);
      if(a===b||a.r!==b.r)return a;
      const x=Math.min(a.x,b.x),y=Math.max(a.y,b.y);
      const w=Math.max(a.x+a.w,b.x+b.w)-x,h=y-Math.min(a.y-a.h,b.y-b.h);
      if(w>64||h>64||a.size+b.size>1536)return a;
      if(a.size<b.size)[a,b]=[b,a];
      b.parent=a;
      Object.assign(a,{x,y,w,h,size:a.size+b.size});
      return a;
    };
    for(const {cells,r} of stamps){
      if(!cells.length)continue;
      let x=stride,right=0,top=Infinity,y=0;
      for(const i of cells){
        const u=i%stride,v=Math.floor(i/stride);
        x=Math.min(x,u);right=Math.max(right,u+1);
        top=Math.min(top,v);y=Math.max(y,v+1);
      }
      let group={x,y,w:right-x,h:y-top,r,size:cells.length,cells};
      groups.push(group);
      for(const i of cells){
        group=join(group,owner.get(i));
        group=join(group,owner.get(i-stride));
        group=join(group,owner.get(i+stride));
        if(i%stride)group=join(group,owner.get(i-1));
        if(i%stride<stride-1)group=join(group,owner.get(i+1));
      }
      for(const i of cells)owner.set(i,group);
    }
    for(const g of groups){
      const body=root(g);
      body.base??=new Set();
      for(const i of g.cells)body.base.add(i);
    }
    return groups.filter(g=>!g.parent);
  }

  // Only take a step into the back slope if the neighbouring walkable
  // cells can still reach one another by cardinal moves around its rim.
  // Test against earlier additions too so two slopes cannot pinch a pass.
  function thickenRidge(base,stride,free,open,stamp) {
    const candidates=new Set();
    for(const i of base){
      for(const v of [i-stride,i-1]){
        if(!base.has(v)&&((base.has(v+1)&&base.has(v+stride))||base.has(v+2)||base.has(v+2*stride)))candidates.add(v);
      }
      if(base.has(i-1)||base.has(i-stride))candidates.add(i-stride-1);
    }
    for(const v of candidates){
      if(base.has(v)||!free(v))continue;
      const n=open(v-stride),e=open(v+1),s=open(v+stride),w=open(v-1);
      const count=n+e+s+w;
      if(!count)continue;
      const links=Number(n&&e&&open(v-stride+1))+Number(e&&s&&open(v+stride+1))+
        Number(s&&w&&open(v+stride-1))+Number(w&&n&&open(v-stride-1));
      if(links>=count-1){
        base.add(v);
        stamp(v);
      }
    }
  }

  const bucketSize = 64;
  function indexRanges(ranges) {
    const bins = new Map();
    for (const range of ranges) {
      for (let y = Math.floor((range.y-range.h)/bucketSize); y <= Math.floor(range.y/bucketSize); y++) {
        for (let x = Math.floor(range.x/bucketSize); x <= Math.floor((range.x+range.w)/bucketSize); x++) {
          const key = x + ',' + y;
          if (!bins.has(key)) bins.set(key, []);
          bins.get(key).push(range);
        }
      }
    }
    return bins;
  }

  function* visibleRanges(bins, x0, y0, x1, y1) {
    const drawn = new Set();
    for (let y = Math.floor(y0/bucketSize); y <= Math.floor(y1/bucketSize); y++) {
      for (let x = Math.floor(x0/bucketSize); x <= Math.floor(x1/bucketSize); x++) {
        for (const range of bins.get(x + ',' + y) || []) {
          if (drawn.has(range)) continue;
          drawn.add(range);
          yield range;
        }
      }
    }
  }

  return { regions, widths, plan, artFor, saddle, contact, frontDepth, fitCrest, reliefStyles, reliefMesh, profiles, ridgePiece, ridgeCourses,
    reliefVertex,reliefPatch,reliefCache,reliefScratch,paintReliefPatch,finishReliefPatch,ridgeGroups,thickenRidge,indexRanges,visibleRanges };
})();
if (typeof module !== 'undefined') module.exports = MountainTerrain;
