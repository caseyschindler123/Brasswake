
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Northern=require('../src/northern_biomes');
const Geography=require('../src/geography');
const Landscape=require('../src/landscape');

function cross(a,b) {
  const p=Geography.regionAnchors[a],q=Geography.regionAnchors[b];
  const midpoint=p.map((v,i)=>(v+q[i])/2), span=Math.hypot(q[0]-p[0],q[1]-p[1]);
  return Array.from({length:81},(_,i)=>midpoint.map((m,j)=>m+(i-40)*(q[j]-p[j])/span));
}
const keys={6:'kell',7:'highwatch',8:'aldermoot'};

test('all three surveyed seams have a repeatable 30–50 tile blend at actual world scale',()=>{
  const build=()=>Northern.create(...Geography.size,Geography.regionAnchors);
  const first=build(),second=build();
  assert.ok(first.cacheBytes<2*1024*1024);
  for(const [a,b] of [[8,7],[7,6],[8,6]]){
    const points=cross(a,b);
    const data=points.map(p=>first.at(...p));
    assert.deepEqual(points.slice().reverse().map(p=>second.at(...p)).reverse(),data);
    assert.equal(data[0][keys[a]],1);
    assert.equal(data.at(-1)[keys[b]],1);
    const blend=data.filter(v=>v[keys[a]]>.002&&v[keys[b]]>.002).length;
    assert.ok(blend>=30&&blend<=50,a+'/'+b+' measured width '+blend);
    for(let i=1;i<data.length;i++){
      const v=data[i],p=data[i-1];
      for(const key of Object.values(keys))assert.ok(Math.abs(v[key]-p[key])<.12,a+'/'+b+' '+key);
      assert.ok(Math.abs(v.snow-p.snow)<.15,a+'/'+b+' frost drift');
      assert.ok(Math.abs(v.highwatch+v.aldermoot+v.kell-1)<.006);
    }
    const sourcePoint=points[40];
    assert.ok(Geography.land(...sourcePoint),a+'/'+b+' surveyed land');
  }
});

test('the actual three-way junction mixes snow, mist, light and all woodland families',()=>{
  const [p,a,b]=[8,7,6].map(r=>Geography.regionAnchors[r]);
  const v=a.map((n,i)=>n-p[i]),u=b.map((n,i)=>n-p[i]);
  const square=([x,y])=>x*x+y*y;
  const k=(square(a)-square(p))/2,h=(square(b)-square(p))/2;
  const determinant=v[0]*u[1]-v[1]*u[0];
  const x=(k*u[1]-h*v[1])/determinant,y=(v[0]*h-u[0]*k)/determinant;
  assert.ok(Geography.land(x,y));
  const climate=Northern.create(...Geography.size,Geography.regionAnchors).at(x,y);
  assert.ok(Object.values(keys).every(key=>climate[key]>.18&&climate[key]<.52));
  const weather=Northern.weather(climate), day=Northern.tone([], [168,154,96],climate,false,false);
  assert.ok(weather.snow>.18&&weather.mote>.18&&weather.ambient>.04&&weather.ambient<.13);
  assert.ok(day.every(n=>n>75&&n<210));
});

test('the same registered roots supply warm pine, winter pine and birch before fungi',()=>{
  const sample=(r,profile)=>{
    const trees=[];
    for(let y=510;y<540;y++)for(let x=944;x<974;x++){
      const appearance=Northern.foliage(x,y,r,r,profile);
      trees.push(Landscape.tree(x,y,appearance.region,r,appearance));
    }
    return trees;
  };
  const warm=sample(8,{highwatch:0,kell:0,evergreen:.82});
  const cold=sample(7,{highwatch:1,kell:0,evergreen:0});
  const birch=sample(8,{highwatch:0,kell:.26,evergreen:.14});
  const cave=sample(6,{highwatch:0,kell:1,evergreen:0});
  assert.ok(warm.filter(tree=>tree.r===7&&tree.snowless).length>550);
  assert.ok(warm.some(tree=>tree.r===8));
  assert.ok(cold.every(tree=>tree.r===7&&!tree.snowless));
  assert.ok(birch.some(tree=>tree.r===6)&&birch.every(tree=>tree.r!==6||tree.species===1));
  assert.ok(cave.some(tree=>tree.key==='tree-inkcap')&&cave.some(tree=>tree.key==='tree-shelfcap'));
  assert.deepEqual(warm.map(({x,y})=>[x,y]),cold.map(({x,y})=>[x,y]));
  assert.deepEqual(warm,sample(8,{highwatch:0,kell:0,evergreen:.82}));
});

test('biome appearance never claims roads, decks, ocean, lava or a natural shoreline',()=>{
  const w=7,h=6,t=new Uint8Array(w*h),reg=new Uint8Array(w*h).fill(8);
  const m={w,h,t,reg,surface:new Uint8Array(w*h)};
  const idx=(x,y)=>y*w+x;
  const categories=[[1,1,2],[2,1,3],[3,1,4],[3,2,5],[4,1,6],[5,1,9],[5,2,0]];
  for(const [x,y,tile] of categories)t[idx(x,y)]=tile;
  t[idx(2,4)]=5;t[idx(4,4)]=5;m.surface[idx(4,4)]=5;
  t[idx(5,4)]=4;reg[idx(5,4)]=5;
  const saved=[t.slice(),reg.slice(),m.surface.slice()];
  const allowed=categories.map(([x,y])=>Northern.natural(m,idx(x,y)));
  assert.deepEqual(allowed,[false,false,false,false,false,true,true]);
  assert.equal(Northern.natural(m,idx(2,4)),true);
  assert.equal(Northern.natural(m,idx(4,4)),false);
  assert.equal(Northern.natural(m,idx(5,4)),false);
  assert.deepEqual([t,reg,m.surface],saved);
});
