/* Final-surface ecology. The public survey, path costs and solid tiles remain
   the authority for travel. Relief here means exposure, never a new wall. */
const HabitatAtlas=(()=>{
  const names=['meadow','forest','marsh','coast','river','lake','scrub','desert','volcanic','ridge','alpine','town'];
  const [MEADOW,FOREST,MARSH,COAST,RIVER,LAKE,SCRUB,DESERT,VOLCANIC,RIDGE,ALPINE,TOWN]=names.map((_,i)=>i);
  const chains=[
    [[885,369],[1080,320],[1310,286],[1515,244],[1795,365],[1875,505],[1850,694],[1945,820]],
    [[1385,540],[1504,912],[1390,1090],[1240,1260]],
    [[1485,1470],[1555,1655],[1506,1799],[1440,1985],[1240,2045]],
    [[310,1150],[254,1360],[303,1601],[420,1780]]
  ];
  function distance(line,x,y){
    let best=Infinity;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],u=b[0]-a[0],v=b[1]-a[1],dx=x-a[0],dy=y-a[1];
      const f=Math.max(0,Math.min(1,(dx*u+dy*v)/(u*u+v*v)));
      best=Math.min(best,(dx-u*f)**2+(dy-v*f)**2);
    }
    return Math.sqrt(best);
  }
  const wetBase=[0,.53,.84,.33,.6,.21,.78,.48,.54];
  // Canopy includes gaps between trees. Leave the Four Fords plain open,
  // keep the sheltered Kell forest deep and restrict Cinderwick to pockets.
  const grove=[0,.52,.32,.515,.523,.48,.39,.35,.38];
  const unit=v=>Math.max(0,Math.min(1,v));
  // Distances are in eight-tile blocks. Keep the wet edges separate from
  // salt water, and exclude lava altogether.
  function spread(a,w,h){
    for(let y=0;y<h;y++)for(let x=0,i=y*w;x<w;x++,i++){
      if(x)a[i]=Math.min(a[i],a[i-1]+1);
      if(y)a[i]=Math.min(a[i],a[i-w]+1);
    }
    for(let y=h-1;y>=0;y--)for(let x=w-1,i=y*w+x;x>=0;x--,i--){
      if(x<w-1)a[i]=Math.min(a[i],a[i+1]+1);
      if(y<h-1)a[i]=Math.min(a[i],a[i+w]+1);
    }
  }
  function create(m,geography,landscape){
    const {w,h,t,b,reg,o}=m,cols=Math.ceil(w/8),rows=Math.ceil(h/8),cells=cols*rows;
    const height=new Uint8Array(cells),wet=new Uint8Array(cells),cover=new Uint8Array(cells);
    const ocean=new Uint8Array(cells).fill(32),fresh=new Uint8Array(cells).fill(32);
    const trees=new Uint8Array(cells),rock=new Uint8Array(cells),shore=new Uint8Array(cells);
    const block=(x,y)=>(y>>3)*cols+(x>>3);
    for(let y=0;y<h;y++)for(let x=0,i=y*w;x<w;x++,i++){
      const j=block(x,y);
      if(t[i]===4){
        if(!b[i])ocean[j]=0;
        else if(b[i]!==5){
          fresh[j]=0;
          if(b[i]===12&&!shore[j]){
            const {bodyId:id,habitat}=geography.freshwaterAt(x,y)||{};
            shore[j]=id==='central-lake'&&habitat?.startsWith('lake-')||id==='highwatch-north-lake'||
              id==='highwatch-saddle-lake'?LAKE:RIVER;
          }
        }
      }else if(t[i]===9)rock[j]++;
      else if(o[i]>0&&o[i]<4)trees[j]++;
    }
    spread(ocean,cols,rows);spread(fresh,cols,rows);
    // Follow observed water corridors rather than putting a lake in every
    // hollow. Distinguish the central lake itself from the rivers feeding it.
    for(let i=0;i<cells;i++)if(!shore[i]&&fresh[i]===1){
      if(i%cols&&shore[i-1]===LAKE&&!fresh[i-1]||
         i%cols<cols-1&&shore[i+1]===LAKE&&!fresh[i+1]||
         shore[i-cols]===LAKE&&!fresh[i-cols]||shore[i+cols]===LAKE&&!fresh[i+cols])shore[i]=LAKE;
    }
    for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
      const n=j*cols+k,x=Math.min(w-1,k*8+4),y=Math.min(h-1,j*8+4),i=y*w+x,r=reg[i]||1;
      if(!b[i]&&ocean[n]===0){cover[n]=COAST;wet[n]=220;continue;}
      const fine=landscape.field(x/27,y/27,958),broad=landscape.field(x/83,y/83,959);
      const jitter=(fine-.5)*22+(broad-.5)*26;
      let ridge=0;
      if(r===5)ridge=.89*unit(1-(distance(chains[3],x,y)+jitter)/113);
      else if(r!==2){
        if(y<950)ridge=unit(1-(distance(chains[0],x,y)+jitter)/163);
        if(y>416&&y<1420)ridge=Math.max(ridge,.86*unit(1-(distance(chains[1],x,y)+jitter)/112));
        if(y>1360&&y<2160)ridge=Math.max(ridge,.83*unit(1-(distance(chains[2],x,y)+jitter)/90));
      }
      const water=fresh[n],sea=ocean[n],near=unit((4-water)/4);
      const basin=r===3&&x>1550&&Math.hypot((x-1690)/169,(y-1653)/162)<1+jitter*.007;
      const upland=unit((r===7?.23:.05)+.27*rock[n]/64+.77*ridge-.23*near);
      const damp=unit(wetBase[r]+(broad-.5)*.28+near*.23+(sea<=1?.07:0)-upland*.13-(basin&&water>1?.32:0));
      height[n]=Math.round(upland*255);wet[n]=Math.round(damp*255);
      const density=(trees[n]*2+(trees[n-cols]||0)+(trees[n+cols]||0)+
        (k>0?trees[n-1]:0)+(k<cols-1?trees[n+1]:0))/6;
      const woods=unit(density/9)*.51+broad*.3+fine*.19+near*.06>grove[r];
      const uplandRock=upland>.57||(rock[n]>39&&r!==2);
      cover[n]=geography.inTown(x,y,3)?TOWN:
        r===7&&upland>.8?ALPINE:
        r===5?uplandRock?RIDGE:sea<2?COAST:woods&&upland<.36?FOREST:upland>.33||fine<.45?VOLCANIC:SCRUB:
        sea===0&&r!==2?COAST:
        water<2&&shore[n]===LAKE?LAKE:
        r===2?rock[n]>44?RIDGE:woods&&water>0&&sea>0?FOREST:MARSH:
        water===0&&shore[n]===RIVER?RIVER:
        basin&&water>=2&&sea>=3&&!uplandRock?DESERT:
        uplandRock?RIDGE:
        sea===1&&r===1?COAST:
        water===0&&r===4&&fine<.58?MARSH:
        woods?FOREST:r===3?SCRUB:MEADOW;
    }
    // Reuse the high bit for salt spray. Only four byte planes survive generation.
    const tidal=128;
    for(let n=0;n<cells;n++)if(ocean[n]<=1)shore[n]|=tidal;
    const sample=(x,y)=>block(Math.max(0,Math.min(w-1,x)),Math.max(0,Math.min(h-1,y)));
    function zone(x,y){
      const X=Math.max(0,Math.min(w-1,x|0)),Y=Math.max(0,Math.min(h-1,y|0)),i=Y*w+X,n=block(X,Y);
      if(t[i]===4)return !b[i]?COAST:b[i]===5?VOLCANIC:(shore[n]&~tidal)===LAKE?LAKE:RIVER;
      if(t[i]===9)return cover[n]===ALPINE?ALPINE:RIDGE;
      if(t[i]===5&&(shore[n]&tidal))return COAST;
      if(cover[n]===DESERT&&reg[i]!==3)return MEADOW;
      return cover[n];
    }
    // Paint only natural ground. Roads, surveyed cliffs and banks keep their materials.
    function palette(i){
      const base=b[i]===9?reg[i]||3:b[i];
      if(t[i]>1)return base;
      const z=cover[block(i%w,Math.floor(i/w))];
      if(z===DESERT&&reg[i]===3)return 9;
      if(z!==RIVER&&z!==LAKE&&z!==MARSH&&z!==COAST&&z!==TOWN){
        const border=m.north?.border?.(i%w,Math.floor(i/w),reg[i]);
        if(border)return border;
      }
      if(z===SCRUB||z===RIDGE&&reg[i]!==5&&reg[i]!==7)return 11;
      if(z===FOREST&&reg[i]===5)return 3;
      if(z===MARSH)return 2;
      if(z===MEADOW&&reg[i]===8)return 4;
      return base;
    }
    return {w,h,palette,habitat:(x,y)=>names[cover[sample(x,y)]],at:(x,y)=>names[zone(x,y)],region:(x,y)=>reg[Math.min(h-1,Math.max(0,y|0))*w+Math.min(w-1,Math.max(0,x|0))],
      altitude:(x,y)=>height[sample(x,y)]/255,moisture:(x,y)=>wet[sample(x,y)]/255,
      bytes:height.byteLength+wet.byteLength+cover.byteLength+shore.byteLength,
      zone};
  }
  function dress(m){
    // Reuse every solid footprint. No change to traversal or to the
    // generation stream used to place homes, roads, resources and animals.
    for(const p of m.props){
      if(!/^sc_(cactus[012]|sandstone[01]|palm[01]|dune|thorn|dbones|pot|oasis)$/.test(p.kind))continue;
      const zone=m.ecology.at(p.x,p.y);
      if(zone==='desert'&&!/^sc_(palm|oasis)/.test(p.kind))continue;
      if(p.solid)p.kind=zone==='desert'?'sc_cactus1':zone==='ridge'||zone==='volcanic'?'rock0':'bush';
      else p.kind=zone==='desert'?'sc_thorn':zone==='ridge'||zone==='volcanic'?'rock1':'flowers';
    }
  }
  return {create,dress};
})();
if(typeof module!=='undefined')module.exports=HabitatAtlas;
