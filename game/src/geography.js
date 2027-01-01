const Geography = ((original,geography) => {
  // One world is active at a time. Drop the previous revision's raster on
  // switch. Functions captured by an old hydrology map still close over its
  // own water, even while the next world is being prepared.
  let selected=original;
  const api=geography(original);
  api.waterAtlas=()=>selected;
  api.selectWaters=enabled=>{
    if((enabled===true)!==(selected!==original)){
      const channels=typeof LivingChannels==='undefined'?require('./world/living_channels'):LivingChannels;
      const atlas=enabled===true?channels.survey(original):original;
      Object.assign(api,geography(atlas));
      selected=atlas;
    }
    return selected;
  };
  return api;
})(typeof module==='undefined'?WorldAtlas:require('./world_atlas'),atlas=>{
  // Coordinates from the northwest corner in 16px world tiles.
  const size = Object.freeze(atlas.size);
  const [width, height] = size;
  const tuples = rows => Object.freeze(rows.map(row => row && Object.freeze(row)));
  const surveyedTowns = tuples([null, [320, 930], [640, 1020], [570, 770], [350, 700],
    [100, 520], [610, 430], [640, 150], [330, 200]]);
  const surveyedWidth = 768, surveyedHeight = 1152;
  const towns = tuples(atlas.towns);
  const regionAnchors = tuples(atlas.regionAnchors || atlas.towns);
  const townDeltas = tuples(regionAnchors.map((p,i)=>p&&p.map((n,j)=>n-surveyedTowns[i][j])));
  const fromTownSurvey = (r,x,y) => [x+townDeltas[r][0],y+townDeltas[r][1]];
  const toTownSurvey = (r,x,y) => [x-townDeltas[r][0],y-townDeltas[r][1]];
  const surveyedCell = (r,i) => {
    const [x,y]=fromTownSurvey(r,i%surveyedWidth,Math.floor(i/surveyedWidth));
    return y*width+x;
  };
  const mainland = [1, 3, 4, 6, 7, 8];
  const roadLinks = tuples([[1, 4], [1, 3], [3, 4], [3, 6], [4, 8], [4, 6], [6, 7], [6, 8], [7, 8]]);

  // Town footprints include service yards. Aldermoot's walls fit its dry rectangle.
  const cities = tuples(towns.map((town, r) => {
    if (!town) return null;
    const [x, y] = town;
    if(r===4&&atlas.lakefront)return atlas.lakefront.bounds.slice();
    return r === 8 ? [x - 80, y - 65, x + 80, y + 65] : [x - 26, y - 21, x + 26, y + 14];
  }));
  const city = r => cities[r] || null;
  function inTown(x, y, pad = 0) {
    for (let r = 1; r < cities.length; r++) {
      const [x0, y0, x1, y1] = cities[r];
      if (x >= x0 - pad && y >= y0 - pad && x <= x1 + pad && y <= y1 + pad) return r;
    }
    return 0;
  }

  // Authored coastal bends, in clockwise order. Large inlets are part of the
  // outline, so coast variation never creates an arbitrary border of water.
  const surveyedOutlines = [
    { id: 1, points: [
      [236, 165], [232, 113], [264, 81], [318, 83], [365, 48], [413, 65],
      [451, 96], [486, 94], [528, 60], [570, 54], [596, 92], [627, 101],
      [669, 81], [705, 121], [711, 179], [678, 222], [683, 266], [646, 296],
      [660, 330], [714, 347], [720, 401], [703, 451], [675, 484], [683, 526],
      [653, 567], [661, 615], [714, 635], [721, 680], [685, 727], [688, 767],
      [663, 805], [631, 821], [627, 859], [577, 884], [554, 855], [522, 876],
      [503, 917], [468, 939], [470, 978], [445, 1004], [447, 1034], [404, 1071],
      [349, 1067], [305, 1038], [281, 999], [274, 970], [254, 949], [257, 926],
      [229, 904], [211, 874], [233, 843], [228, 800], [248, 768], [233, 743],
      [209, 706], [222, 651], [256, 631], [276, 593], [257, 555], [270, 522],
      [251, 491], [218, 477], [221, 442], [207, 408], [226, 380], [262, 388],
      [283, 356], [255, 332], [231, 322], [218, 290], [234, 261], [220, 231],
      [225, 202],
    ] },
    { id: 2, points: [
      [592, 949], [620, 931], [656, 939], [672, 929], [704, 950], [723, 977],
      [714, 1001], [739, 1030], [723, 1054], [725, 1081], [688, 1100],
      [660, 1114], [631, 1093], [599, 1101], [565, 1081], [572, 1056],
      [544, 1032], [553, 1008], [576, 992], [565, 964],
    ] },
    { id: 5, points: [
      [54, 429], [77, 403], [106, 384], [137, 409], [161, 416], [178, 448],
      [169, 485], [187, 513], [178, 552], [154, 580], [170, 611], [134, 644],
      [98, 650], [68, 631], [54, 607], [28, 591], [23, 548], [39, 516],
      [25, 488], [27, 457],
    ] },
    { id: 9, points: [[164, 234], [176, 228], [188, 240], [178, 249], [166, 244]] },
    { id: 10, points: [[171, 266], [185, 260], [192, 273], [184, 285], [174, 279]] },
    { id: 11, points: [[177, 818], [187, 809], [201, 823], [188, 833], [178, 828]] },
    { id: 12, points: [[511, 1051], [525, 1042], [536, 1055], [526, 1072], [513, 1064]] },
    { id: 13, points: [[698, 859], [711, 849], [725, 861], [718, 878], [702, 871]] },
    { id: 14, points: [[487, 50], [500, 44], [506, 52], [498, 63], [489, 57]] },
  ];
  const outlines = atlas.land.map((points,i)=>({ id:[1,2,5,9,10,11,12,13,14][i],points }));

  outlines.push({id:0,points:atlas.capitalBay});

  // These coordinates are on the land side of each landing. The scene owns
  // the pier footprint, walkable gangway, and the ship's route through water.
  const landing = (region, landmass, tile) => Object.freeze({ region, landmass, tile: Object.freeze(tile) });
  const islandMass = r => r===2||r===5?r:1;
  const ferries = Object.freeze(atlas.ferries.map(([id,r,from,s,to])=>Object.freeze({
    id,from:landing(r,islandMass(r),from),to:landing(s,islandMass(s),to),
  })));

  // A closed spline rounds the large turns. Small waves displace the perimeter
  // in tile units to give the shore a mix of long slopes and short irregularities.
  function shore(points, scale) {
    const line = [];
    const n = points.length;
    const curve = (a, b, c, d, t) => b + t * ((c - a) + t * ((2 * a - 5 * b + 4 * c - d) + t * (-a + 3 * b - 3 * c + d))) / 2;
    for (let i = 0; i < n; i++) {
      const a = points[(i + n - 1) % n], b = points[i], c = points[(i + 1) % n], d = points[(i + 2) % n];
      const steps = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2);
      for (let j = 0; j < steps; j++) {
        const t = j / steps, x = curve(a[0], b[0], c[0], d[0], t), y = curve(a[1], b[1], c[1], d[1], t);
        const dx = 3.2 * Math.sin(y / 13 + x / 37) + 1.3 * Math.sin((x + y) / 4.4);
        const dy = 3.6 * Math.sin(x / 15 - y / 47) + 1.2 * Math.sin((x - y) / 5.1);
        line.push([x + dx * scale, y + dy * scale]);
      }
    }
    return line;
  }

  // Rasterize tile centers with a half-open scanline rule. The private mask is
  // reused by collision, terrain and map consumers and costs one byte per tile.
  function compile(outlines,width,height) {
    const mask = new Uint8Array(width * height);
    for (const { id, points } of outlines) {
      const rows = Array.from({ length: height }, () => []);
      const line = id===0?points:shore(points,id>8?.35:1);
      for (let i = 0; i < line.length; i++) {
        const [ax, ay] = line[i], [bx, by] = line[(i + 1) % line.length];
        const start = Math.max(0, Math.ceil(Math.min(ay, by) - .5));
        const end = Math.min(height, Math.ceil(Math.max(ay, by) - .5));
        for (let y = start; y < end; y++) rows[y].push(ax + (y + .5 - ay) * (bx - ax) / (by - ay));
      }
      for (let y = 0; y < height; y++) {
        const row = rows[y].sort((a, b) => a - b), offset = y * width;
        for (let j = 0; j < row.length; j += 2) {
          const start = Math.max(0, Math.ceil(row[j] - .5));
          const end = Math.min(width, Math.ceil(row[j + 1] - .5));
          mask.fill(id, offset + start, offset + end);
        }
      }
    }
    return mask;
  }
  let mask;
  const inBounds = (x, y) => x >= 0 && x < width && y >= 0 && y < height;
  function landmass(x, y) {
    if (!inBounds(x, y)) return 0;
    if (!mask) mask = compile(outlines,width,height);
    return mask[Math.floor(y) * width + Math.floor(x)];
  }
  let surveyedMask;
  function surveyedLandmass(x,y) {
    if(x<0||x>=surveyedWidth||y<0||y>=surveyedHeight)return 0;
    surveyedMask ||= compile(surveyedOutlines,surveyedWidth,surveyedHeight);
    return surveyedMask[Math.floor(y)*surveyedWidth+Math.floor(x)];
  }
  function surveyedRegion(x,y){
    const mass=surveyedLandmass(x,y);
    return mass===2||mass===5?mass:nearestMainland(surveyedTowns,x,y);
  }
  const land = (x, y) => landmass(x, y) !== 0;

  // Water and skerries use the nearest mainland region for local palette and
  // fishing context. Only an inhabited island uses its island region ID.
  function region(x, y) {
    if (!inBounds(x, y)) return 0;
    const mass = landmass(x, y);
    if (mass === 2 || mass === 5) return mass;
    return nearestMainland(regionAnchors,x,y);
  }
  function nearestMainland(anchors,x,y){
    let best=Infinity,result=0;
    for(const r of mainland){
      const [tx,ty]=anchors[r];
      const d = (x - tx) ** 2 + (y - ty) ** 2;
      if (d < best) { best = d; result = r; }
    }
    return result;
  }

  // On one raster row the difference between two squared town distances
  // is linear in x. Fill each region's inclusive run and retain tie order.
  function terrainRow(y,regions,landCells){
    mask ||= compile(outlines,width,height);
    const offset=y*width;
    for(const [order,r] of mainland.entries()){
      const [x,ty]=regionAnchors[r],base=x*x+(y-ty)**2;
      let left=0,right=width-1;
      for(const [other,s] of mainland.entries()){
        if(r===s)continue;
        const [u,sy]=regionAnchors[s],step=2*(u-x);
        const limit=u*u+(y-sy)**2-base-Number(other<order);
        if(step>0)right=Math.min(right,Math.floor(limit/step));
        else if(step<0)left=Math.max(left,Math.ceil(limit/step));
        else if(limit<0){right=-1;break;}
      }
      if(left<=right)regions.fill(r,offset+left,offset+right+1);
    }
    for(let x=0;x<width;x++){
      const i=offset+x,mass=mask[i];
      if(mass===2||mass===5)regions[i]=mass;
      landCells[x]=!mass?0:x<2||x>=width-2||!mask[i-2]||!mask[i+2]||
        !mask[i-width*2]||!mask[i+width*2]?2:1;
    }
  }

  // Surveyed water uses tile-centre polygons. The mainland mask remains the
  // parent landmass for authored roads, towns and old coordinate identities.
  const surveyedBodies = [
    {bodyId:'central-lake',name:'Central Lake',region:4,habitat:'lake-basin',points:[[331,518],[340,495],[360,482],[382,487],[401,476],[426,472],[448,486],[471,497],[487,522],[485,546],[468,568],[449,574],[434,568],[422,575],[411,581],[397,583],[389,584],[384,581],[383,575],[380,574],[378,579],[374,575],[367,566],[363,557],[342,548]]},
    {bodyId:'central-lake',name:'Haverly Inflow',channel:'Haverly',region:3,habitat:'gravel-inflow',points:[[466,515],[493,495],[519,481],[536,477],[550,488],[547,493],[532,486],[516,491],[477,516]]},
    {bodyId:'central-lake',name:'Kell Inflow',channel:'Kell',region:6,habitat:'cold-inflow',points:[[435,484],[447,456],[476,449],[498,454],[509,442],[513,447],[502,464],[477,458],[457,466],[447,488]]},
    {bodyId:'central-lake',name:'Four Fords Outlet',channel:'Four Fords',outlet:true,region:4,habitat:'silt-outlet',points:[[397,571],[402,584],[397,601],[390,614],[384,631],[375,640],[356,652],[352,646],[371,635],[378,625],[382,610],[390,597],[394,583],[390,574]]},
    {bodyId:'tallyport-meadow',name:'Meadow Pond',region:1,habitat:'meadow-pond',points:[[352,952],[357,943],[367,941],[375,946],[377,955],[371,962],[360,963],[354,959]]},
    {bodyId:'haverly-reed-pond',name:'Reed Pond',region:3,habitat:'reed-pond',points:[[513,798],[520,787],[533,790],[541,799],[535,809],[522,811]]},
    {bodyId:'brackwater-pocket',name:'Freshwater Pocket',region:2,habitat:'freshwater-pocket',points:[[662,1067],[667,1056],[680,1054],[687,1061],[683,1071],[670,1076]]},
    {bodyId:'cinderwick-spring',name:'Cold Spring Pond',region:5,habitat:'spring-pond',points:[[134,552],[137,543],[147,539],[157,544],[158,554],[151,560],[141,559]]},
    {bodyId:'kell-cave-pool',name:'Cave-mouth Pool',region:6,habitat:'cave-pool',points:[[571,488],[581,480],[592,483],[597,493],[589,503],[578,505],[571,500]]},
    {bodyId:'highwatch-north-lake',name:'North Lake',region:7,habitat:'north-lake',points:[[581,218],[593,209],[608,213],[614,227],[608,240],[595,244],[580,238],[575,229]]},
    {bodyId:'aldermoot-river',name:'Aldermoot Run',region:8,habitat:'river-run',points:[[340,338],[350,333],[361,341],[372,337],[379,324],[389,322],[392,327],[381,337],[377,348],[361,352],[351,344],[340,347]]},
  ];
  const earlierWaterBounds=surveyedBodies.map(({points})=>({points,
    x0:Math.min(...points.map(p=>p[0])),x1:Math.max(...points.map(p=>p[0])),
    y0:Math.min(...points.map(p=>p[1])),y1:Math.max(...points.map(p=>p[1]))}));
  const surveyedWater=(x,y)=>!surveyedLandmass(x,y)||earlierWaterBounds.some(({points,x0,x1,y0,y1})=>
    x>=x0&&x<x1&&y>=y0&&y<y1&&insideShape(x+.5,y+.5,points));
  const routes=new Map(atlas.rivers.map(([id,points])=>[id,points]));
  const northernLakes=[
    ['highwatch-west-tarn','West Tarn',1340,299,13,16],
    ['highwatch-east-tarn','East Tarn',1462,290,14,12],
    ['highwatch-saddle-lake','Saddle Lake',1355,351,17,11],
  ].map(([bodyId,name,x,y,w,h])=>({bodyId,name,kind:'lake',region:7,habitat:'north-lake',
    points:tuples([[x-w,y-2],[x-w*.55,y-h],[x+w*.22,y-h*.83],[x+w,y-h*.31],
      [x+w*.75,y+h*.63],[x+w*.08,y+h],[x-w*.66,y+h*.69]].map(p=>p.map(Math.round)))}));
  const northReaches=atlas.watershed.north.map((points,i)=>({
    bodyId:'highwatch-river',reachId:['highwatch-trunk','highwatch-north-lake-outlet','highwatch-east-tarn-outlet'][i],
    name:'Highwatch River',kind:'river',region:7,habitat:'river-run',points:tuples(points),
  }));
  const westTarnOutlet={bodyId:'highwatch-river',reachId:'highwatch-west-tarn-outlet',name:'Highwatch River',
    kind:'stream',region:7,habitat:'river-run',points:tuples(atlas.watershed.west||[[1340,299],[1343,319],[1351,330],[1355,344]])};
  const streamReaches=atlas.watershed.streams.map((points,i)=>({
    bodyId:'stream-'+String(i+1).padStart(2,'0'),name:'Stream',kind:'stream',habitat:'river-run',
    points:tuples(i<7?points.slice().reverse():points),
  }));
  const fittedStreams=new Map();
  const mainDrainage={
    'highwatch-west-tarn':['highwatch-west-tarn-outlet'],
    'highwatch-west-tarn-outlet':['highwatch-saddle-lake'],
    'highwatch-east-tarn':['highwatch-east-tarn-outlet'],
    'highwatch-east-tarn-outlet':['highwatch-saddle-lake'],
    'highwatch-north-lake':['highwatch-north-lake-outlet'],
    'highwatch-north-lake-outlet':['highwatch-trunk'],
    'highwatch-saddle-lake':['highwatch-trunk'],
    'highwatch-trunk':['central-lake'],
    'central-lake':['kell','haverly','four-fords'],
    kell:['sea'],haverly:['sea'],'four-fords':['tallyport'],tallyport:['estuary'],estuary:['sea'],sea:[],
  };
  function drainage() {
    if(!freshwater)compileFreshwater();
    const receivers=new Map(Object.entries(mainDrainage));
    for(const [id,{receiver}] of fittedStreams)receivers.set(id,[receiver]);
    const ranks=new Map(), visiting=new Set();
    function rank(id){
      if(ranks.has(id))return ranks.get(id);
      if(visiting.has(id))throw Error('Closed watercourse at '+id);
      visiting.add(id);
      const downstream=receivers.get(id)||[];
      const height=downstream.length?1+Math.max(...downstream.map(rank)):0;
      ranks.set(id,height);
      visiting.delete(id);
      return height;
    }
    for(const id of receivers.keys())rank(id);
    return [...ranks].map(([id,rank])=>({id,rank,receivers:[...(receivers.get(id)||[])]}));
  }
  const streamPools=streamReaches.map(stream=>({
    bodyId:stream.bodyId+'-pool',poolId:stream.bodyId+'-pool',reachId:stream.bodyId,name:'Stream Pool',
    kind:'pool',habitat:'river-pool',points:stream.points.slice(-1),poolRadius:3,
  }));
  const freshwaterBodies = Object.freeze([...surveyedBodies.map((body,i)=>{
    const points=i===0?atlas.basin:body.channel?routes.get(body.channel):
      body.points.map(([x,y])=>fromTownSurvey(body.region,x,y));
    return Object.freeze({...body,points:tuples(points)});
  }),
  Object.freeze({bodyId:'central-lake',name:'Tallyport River',region:1,habitat:'river-run',outlet:true,points:tuples(atlas.tallyport)}),
  Object.freeze({bodyId:'central-lake',name:'Tallyport Estuary',region:1,habitat:'estuary',salinity:'brackish',outlet:true,points:tuples(atlas.estuary)}),
  ...atlas.riverDeltas.filter(delta=>delta.id!=='four-fords').map(delta=>Object.freeze({
    bodyId:'central-lake',name:delta.name,region:delta.region,habitat:'estuary',salinity:'brackish',points:tuples(delta.cut),
  })),
  ]);
  const chartParts=[...freshwaterBodies,...northernLakes,...northReaches,westTarnOutlet,...streamReaches,...streamPools];
  const waterIndex=Object.fromEntries(freshwaterBodies.map((part,i)=>[part.name,i+1]));
  const codeOf=part=>chartParts.indexOf(part)+1;
  const lakeIslands = Object.freeze([
    { name:'Heron Rock', region:4, at:[457,517], terrain:'rock', points:[[446,520],[448,516],[450,515],[451,510],[455,511],[458,507],[460,511],[465,509],[468,514],[465,516],[472,518],[468,521],[463,520],[463,524],[458,522],[454,525],[450,522]] },
    { name:'Willow Isle', region:4, at:[445,545], terrain:'sand', points:[[454,536],[446,537],[441,541],[440,547],[443,554],[450,557],[458,556],[464,552],[465,548],[462,547],[459,551],[453,552],[449,550],[447,546],[448,542],[453,540],[457,540],[458,538]] },
  ].map(island => {
    const shift=([x,y])=>[x+791,y+990];
    return Object.freeze({...island,at:Object.freeze(shift(island.at)),points:tuples(island.points.map(shift))});
  }));
  const lakeLaunch = Object.freeze({region:4,x:1137,y:1615,dx:0,dy:-1,id:'central-lake-launch',bodyId:'central-lake'});

  function insideShape(x,y,points) {
    let inside = false;
    for (let i=0, j=points.length-1; i<points.length; j=i++) {
      const [a,b]=points[i],[c,d]=points[j];
      if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) inside=!inside;
    }
    return inside;
  }

  // Distance from dry ground supplies depth consistently, including the two
  // island shelves. Habitat remains a local profile inside the same water body.
  let freshwater;
  function compileFreshwater() {
    const BodyIndex=chartParts.length+atlas.pools.length<256?Uint8Array:Uint16Array;
    const body = new BodyIndex(width*height), island = new Uint8Array(body.length), depth = new Uint8Array(body.length);
    const bounds = points => points.reduce(([x0,y0,x1,y1],[x,y]) => [Math.min(x0,x),Math.min(y0,y),Math.max(x1,x),Math.max(y1,y)], [width,height,0,0]);
    function draw(parts, layer, offset=0) {
      for (const [id,{points}] of parts.entries()) {
        // Same half-open cell centres as insideShape. Evaluate the edges
        // once per row so the extra lake bends don't multiply tile work.
        const [,top,,bottom]=bounds(points),crossings=[];
        for(let y=top;y<bottom;y++){
          const mid=y+.5;
          crossings.length=0;
          for(let i=0,j=points.length-1;i<points.length;j=i++){
            const [a,b]=points[i],[c,d]=points[j];
            if((b>mid)!==(d>mid))crossings.push(Math.ceil((c-a)*(mid-b)/(d-b)+a-.5));
          }
          crossings.sort((a,b)=>a-b);
          for(let i=0;i<crossings.length;i+=2)
            layer.fill(id+offset+1,y*width+crossings[i],y*width+crossings[i+1]);
        }
      }
    }
    draw([freshwaterBodies[0]],body);
    const brush=(x,y,r,k,allowed,preserve=false)=>{
      for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
        if(dx*dx+dy*dy>r*r||!land(x+dx,y+dy)||allowed&&!allowed(x+dx,y+dy))continue;
        const i=(y+dy)*width+x+dx;
        if(!preserve||!body[i])body[i]=k;
      }
    };
    const channel=(points,breadth,k,allowed,preserve=false)=>{
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[u,v]=points[i];
        const n=Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)));
        let prior=null;
        for(let j=0;j<=n;j++){
          const radius=(typeof breadth==='function'?breadth(i,j/n):breadth)>>1;
          const xx=Math.round(x+(u-x)*j/n),yy=Math.round(y+(v-y)*j/n);
          if(radius===0&&prior&&prior[0]!==xx&&prior[1]!==yy){
            const corner=land(xx,prior[1])&&(!allowed||allowed(xx,prior[1]))?[xx,prior[1]]:[prior[0],yy];
            brush(...corner,0,k,allowed,preserve);
          }
          brush(xx,yy,radius,k,allowed,preserve);
          prior=[xx,yy];
        }
      }
    };
    const channelIndex=Object.fromEntries(freshwaterBodies.filter(part=>part.channel)
      .map(part=>[part.channel,waterIndex[part.name]]));
    for(const [id,points,breadth] of atlas.rivers)
      channel(points,breadth,channelIndex[id],id==='Kell'?atlas.kellBank:null);
    channel(atlas.tributary,5,waterIndex['Four Fords Outlet']);
    // Keep the Card Room frontage, both eastern door aprons and the
    // Training Hall corner on dry supporting ground.
    const townWater=(x,y)=>!(x===994&&y>=2112&&y<=2122)&&!(x===995&&y===2121)&&
      !(x===981&&y===2134)&&!(x===999&&y===2102);
    channel(atlas.tallyport,5,waterIndex['Tallyport River'],townWater);
    for(const [y,...runs] of atlas.tallyportBends)for(const [left,right] of runs)
      for(let x=left;x<=right;x++)if(land(x,y)&&townWater(x,y))body[y*width+x]=waterIndex['Tallyport River'];
    channel(atlas.estuary,9,waterIndex['Tallyport Estuary']);
    draw(freshwaterBodies.slice(4,surveyedBodies.length),body,4);
    for(const [poolIndex,pool] of atlas.pools.entries())for(let j=0;j<pool.length;j+=2){
      const [start,length]=[pool[j],pool[j+1]];
      for(let i=start;i<start+length;i++)
        if(!body[i]&&land(i%width,Math.floor(i/width)))body[i]=chartParts.length+poolIndex+1;
    }
    const bars=new Map();
    for(const feature of [...atlas.riverDeltas,...atlas.riverBars]){
      const [x0,y0,x1,y1]=bounds(feature.cut), cells=[];
      const code=waterIndex[feature.name]||channelIndex[feature.reach];
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
        const i=y*width+x;
        if(body[i]||!land(x,y)||!insideShape(x+.5,y+.5,feature.cut))continue;
        if(insideShape(x+.5,y+.5,feature.bar))cells.push(i);
        else body[i]=code;
      }
      bars.set(feature.id,cells);
    }
    const key=(x,y)=>y*width+x;
    const protectedBanks=new Set();
    for(const {approach:[x,y]} of atlas.fishingDestinations.values())protectedBanks.add(key(x,y));
    for(const [x,y] of atlas.ruralDestinations.values())protectedBanks.add(key(x,y));
    const rural=(x,y)=>!inTown(x,y,4)&&!protectedBanks.has(key(x,y));
    draw(northernLakes,body,freshwaterBodies.length);
    const trunk=northReaches[0];
    channel(trunk.points,(i,t)=>{
      const progress=atlas.trunkProgress?.(i,t)??(i-1+t)/(trunk.points.length-1);
      return Math.round(5+6*Math.min(1,progress*8)+8*Math.max(0,(progress-.82)/.18));
    },codeOf(trunk),rural,true);
    for(const reach of [...northReaches.slice(1),westTarnOutlet]){
      const width=reach.kind==='river'?5:1;
      channel(reach.points,width,codeOf(reach),rural,true);
    }
    for(const [index,reach] of streamReaches.entries()){
      const course=[reach.points[0]];
      let departed=false,receiver=null;
      survey: for(let i=1;i<reach.points.length;i++){
        const [x,y]=reach.points[i-1],[u,v]=reach.points[i];
        const n=Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)));
        for(let j=1;j<=n;j++){
          const xx=Math.round(x+(u-x)*j/n),yy=Math.round(y+(v-y)*j/n);
          const code=body[key(xx,yy)];
          if(!land(xx,yy)){
            receiver='sea';
          }else if(!code){
            departed=true;
          }else if(departed){
            const part=chartParts[code-1];
            receiver=part?.reachId||part?.bodyId||'wild-pool:'+(code-chartParts.length);
          }
          if(receiver){
            course.push([xx,yy]);
            break survey;
          }
        }
        course.push([u,v]);
      }
      fittedStreams.set(reach.bodyId,{points:course,receiver});
      channel(course,atlas.streamWidths?.[index]??(reach.points.length>15?3:1),codeOf(reach),rural,true);
      const pocket=atlas.streamPockets?.[reach.bodyId];
      if(pocket)brush(pocket[0],pocket[1],2,codeOf(reach),rural,true);
    }
    for(const pool of streamPools){
      const stream=fittedStreams.get(pool.reachId);
      if(stream.receiver)continue;
      stream.receiver=pool.bodyId;
      const [x,y]=stream.points.at(-1);
      if(body[y*width+x]!==codeOf(streamReaches.find(part=>part.bodyId===pool.reachId)))continue;
      brush(x,y,pool.poolRadius,codeOf(pool),(xx,yy)=>{
        const code=body[yy*width+xx];
        return rural(xx,yy)&&(!code||chartParts[code-1]?.bodyId===pool.reachId);
      });
    }
    draw(lakeIslands,island);
    const cells=[];
    for (let i=0; i<body.length; i++) {
      if (island[i]) body[i]=0;
      if (!body[i]) continue;
      cells.push(i);
      depth[i]=1+Math.min(body[i-1]?depth[i-1]:0,body[i-width]?depth[i-width]:0);
    }
    for (let j=cells.length-1; j>=0; j--) {
      const i=cells[j];
      depth[i]=Math.min(depth[i],1+Math.min(body[i+1]?depth[i+1]:0,body[i+width]?depth[i+width]:0));
    }
    freshwater={body,island,depth,cells,bars};
    return freshwater;
  }

  function localHabitat(part,x,y,bank) {
    const {habitat}=part;
    if (habitat==='lake-basin') {
      x-=791;y-=990;
      if (y<503&&bank>=6) return 'lake-cold-drop';
      if (x>442&&y>=510&&y<=554) return bank<=5?'lake-rock':'lake-channel';
      if (y>558) return x>418?'lake-weed':'lake-cove';
      if (bank<=5) return x>410?'lake-weed':'lake-rock';
      return 'lake-basin';
    }
    if (habitat==='gravel-inflow') return x>1440?'river-riffle':'gravel-inflow';
    if (habitat==='cold-inflow') return x<1310?'cold-inflow':'river-riffle';
    if (habitat==='silt-outlet') return y<1660?'silt-outlet':y<1815?'river-pool':'river-run';
    if (habitat==='river-run'&&part.region===8) return toTownSurvey(8,x,y)[0]<360?'river-pool':'river-run';
    if (habitat==='cave-pool') return toTownSurvey(6,x,y)[1]>499?'cave-outflow':'cave-pool';
    return habitat;
  }

  const habitats = Object.freeze({
    'lake-basin':['soft-silt','open','still'],
    'lake-cove':['soft-silt','reed','still'],
    'lake-weed':['soft-silt','weed','still'],
    'lake-rock':['rock','none','still'],
    'lake-channel':['gravel','open','slow'],
    'lake-cold-drop':['gravel','open','slow'],
    'meadow-pond':['soft-silt','weed','still'],
    'reed-pond':['soft-silt','reed','still'],
    'freshwater-pocket':['soft-silt','reed','still'],
    'spring-pond':['gravel','weed','still'],
    'north-lake':['gravel','open','still'],
    'gravel-inflow':['gravel','none','fast'],
    'cold-inflow':['gravel','none','fast'],
    'river-riffle':['gravel','none','fast'],
    'river-run':['gravel','none','moderate'],
    'river-pool':['soft-silt','wood','slow'],
    estuary:['soft-silt','reed','tidal'],
    'silt-outlet':['soft-silt','reed','slow'],
    'cave-pool':['rock','shade','still'],
    'cave-outflow':['gravel','shade','moderate'],
  });

  function inlandWater(x,y){
    return inBounds(x,y)&&!!(freshwater||compileFreshwater()).body[y*width+x];
  }
  function freshwaterAt(x,y) {
    if (!Number.isInteger(x)||!Number.isInteger(y)||!inBounds(x,y)) return null;
    const {body,depth}=freshwater||compileFreshwater(),index=y*width+x;
    const pool=body[index]-chartParts.length;
    const part=pool>0?{bodyId:'wild-pool:'+pool,name:'Wilderness pool',region:region(x,y),habitat:'meadow-pond'}:chartParts[body[index]-1];
    if (!part) return null;
    const bank=depth[index], habitat=localHabitat(part,x,y,bank);
    const [substrate,cover,current]=habitats[habitat], deep=['lake-basin','lake-channel','lake-cold-drop','north-lake'].includes(habitat);
    return {bodyId:part.bodyId,name:part.name,region:part.region||region(x,y),kind:part.kind||null,reachId:part.reachId||(part.kind==='stream'?part.bodyId:null),poolId:part.poolId||null,salinity:part.salinity||'fresh',outlet:!!part.outlet,
      depth:bank<=3?'shallow':deep&&bank>=8?'deep':'mid',
      substrate,cover,current,habitat,bank};
  }

  function forEachFreshwater(visit) {
    const water=freshwater||compileFreshwater();
    for (const i of water.cells) {
      const x=i%width, y=Math.floor(i/width);
      visit(x,y,freshwaterAt(x,y));
    }
  }
  function riverBars() {
    return (freshwater||compileFreshwater()).bars;
  }

  function lakeIslandAt(x,y) {
    if (!inBounds(x,y)) return null;
    const water=freshwater||compileFreshwater();
    return lakeIslands[water.island[Math.floor(y)*width+Math.floor(x)]-1]||null;
  }
  return { size, towns, regionAnchors, surveyedTowns, surveyedLandmass, surveyedRegion, surveyedWater, fromTownSurvey, toTownSurvey, surveyedCell, city, inTown, roadLinks, ferries, landmass, land, region, terrainRow,
    freshwaterBodies, northReaches, westTarnOutlet, streamReaches, northernLakes,
    drainage, streamCourse(id){if(!freshwater)compileFreshwater();return fittedStreams.get(id)||null;}, inlandWater, freshwaterAt, forEachFreshwater, riverBars, lakeIslands, lakeIslandAt, lakeLaunch };
});

if (typeof module !== 'undefined') module.exports = Geography;
