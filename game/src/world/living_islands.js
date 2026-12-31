/* New-world coastal relief. The ordinary water, hull and cast validators still
   own access. All coordinates below are survey controls in world tiles. */
const LivingIslands = (() => {
  // Elliptical lobes use local alongshore and seaward axes, half widths and
  // rotation in radians. The last two points are a dry landing and a bank.
  const coasts = [
    {region:7,x:1723,y:185,dx:1,dy:0,
      capes:[[-16,-4,6.2,16,-.28],[-26,3,5.7,5.4,.4],[24,1,7,13,.6],[41,-6,5,11,.1]],
      stacks:[[-30,37,2,3,.5],[16,15,2,4,.2],[22,21,2,2,0],[4,49,3,2,0]],
      keys:[
        ['Granite Toe',[[-4,32,17,10,-.44],[6,22,6,7,.25],[-15,40,8.5,6,.25]],[1728,199],[1735,205]],
        ['Shingle Ramp',[[-34,15,7,4.2,.7],[-29,19,4,4,0]],[1684,196],[1696,206]],
        ['Stepped Peak',[[29,43,12,6.5,-.88],[35,34,6,5,.2]],[1758,213],[1749,239]]
      ]},
    {region:3,x:1684,y:2008,dx:1,dy:0,
      capes:[[-30,5,13,15,.42],[-22,12,9,5,.5],[18,-7,14,9,-.36],[12,-3,10,5,-.8]],
      stacks:[[33,11,2,3,0],[-34,42,2,2,0]],
      keys:[
        ['Shell Apron',[[-17,34,12,7,.38],[-9,38,7.6,5.8,-.6],[-24,28,5,6,.22]],[1659,2031],[1663,2048]],
        ['Sandstone Notch',[[20,21,8.5,5,-.65],[26,16,4,4.4,.5]],[1709,2021],[1709,2032]],
        ['Outer Sand Tongue',[[25,49,6,4.6,.45],[18,47,5.7,3.5,-.23]],[1702,2051],[1709,2062]]
      ]},
    {region:2,x:1878,y:2388,dx:0,dy:-1,
      capes:[[-16,2,20,14,.3],[-30,8,14,7,.6],[3,3,16,15,-.45],[14,5,9,16,-.73],[30,-3,13,16,.5],[-1,15,4,8,.7]],
      stacks:[],
      keys:[
        ['Reed Cut',[[3,37,16,5,-.4],[13,29,9,4,-.85],[-10,40,7,4,.05]],[1900,2371],[1923,2396]],
        ['Shell Bar',[[-32,29,9,6,.18],[-25,33,5.5,4,.7]],[1901,2423],[1904,2428]],
        ['Open Point',[[34,35,5,11,-.28],[36,45,4,6,.9]],[1904,2357],[1919,2348]]
      ]},
    {region:5,x:117,y:1578,dx:0,dy:1,
      capes:[[-7,-7,18,12,.25],[-15,0,7,10,.22],[13,-8,10,13,.8],[29,-9,11,6,-.7]],
      stacks:[[32,22,3,4,.6],[-34,36,3,2,.7],[-4,14,2,2,0],[-8,18,1.8,2,0]],
      keys:[
        ['Black Sand Gap',[[12,30,12,12,.2],[22,35,6,6,.3],[8,19,6,4,-.4]],[103,1586],[79,1606]],
        ['Kelp Stack',[[-26,21,9,5,-.28],[-31,19,5,4,.9]],[102,1545],[102,1548]],
        ['Outer Slab',[[-12,50,9,5,-.42],[-6,46,3.5,4,.3]],[72,1563],[62,1566]]
      ]}
  ];

  // The shore is a closed contour. A trail starts at the landing, follows
  // local offsets through the ridge, and ends at a bank or lookout.
  const voyages = [
    {id:'O1',name:'Lantern Key',region:1,x:692,y:2163,radius:15,
      shore:[[-13,-3],[-7,-10],[0,-12],[8,-8],[11,-3],[5,0],[4,4],[8,3],[11,2],[10,6],[4,10],[-4,10],[-7,6],[-11,4]],
      rock:[[-4,-3,6,4,-.5]],trail:[[0,9],[1,3],[2,1]]},
    {id:'O2',name:'Crooked Spit',region:2,x:1360,y:3032,radius:20,
      shore:[[-16,-7],[-11,-10],[8,-10],[17,-6],[12,-2],[8,-4],[-6,-4],[-10,0],[-8,4],[10,3],[16,6],[12,9],[-6,12],[-17,7],[-19,0]],
      rock:[],trail:[[1,-10],[-7,-8],[-14,0],[-8,8],[7,6]]},
    {id:'O3',name:'Pale Steps',region:3,x:1590,y:2105,radius:18,
      shore:[[-15,-5],[-8,-11],[3,-14],[10,-9],[13,-1],[17,2],[8,10],[5,14],[-3,12],[-8,8],[-4,5],[-5,1],[-14,2]],
      rock:[[3,-4,7,5,.6],[6,5,3,3,0]],trail:[[-7,-11],[-7,-7],[-9,0]]},
    {id:'O4',name:'Split Shingle',region:4,x:552,y:1742,radius:14,
      shore:[[-12,1],[-8,-8],[-2,-11],[4,-8],[8,-9],[12,-5],[11,3],[6,3],[1,8],[-7,11],[-5,4]],
      rock:[[-2,-2,3,7,.63]],trail:[[11,-2],[5,0],[2,5]]},
    {id:'O5',name:'Kiln Rock',region:5,x:82,y:1180,radius:21,
      shore:[[-17,-6],[-9,-15],[1,-18],[13,-10],[15,-2],[11,3],[16,7],[11,13],[2,14],[-6,18],[-14,11],[-15,5],[-6,1],[-6,-3],[-16,-1]],
      rock:[[1,-6,6,8,-.45],[0,8,8,4,-.3],[-10,-7,4,3,.15]],
      trail:[[11,10],[9,5],[6,3],[-4,0],[-6,0]],zones:[['salt-reef',-10,0,3,'fish-kilnfin']]},
    {id:'O6',name:'Kettle Reef',region:6,x:1935,y:1187,radius:19,
      shore:[[-14,-10],[-7,-16],[5,-12],[12,-14],[16,-7],[10,-3],[16,7],[6,14],[-4,13],[-11,9],[-16,2]],
      rock:[[4,-4,6,9,-.4],[2,8,7,3,.1]],trail:[[-15,0],[-7,-2],[-6,3],[-3,3]]},
    {id:'O7',name:'Seal Stair',region:7,x:1867,y:263,radius:18,
      shore:[[-16,-4],[-9,-9],[1,-8],[6,-15],[13,-7],[16,1],[9,6],[7,13],[-2,15],[-5,7],[-15,4]],
      rock:[[4,0,6,8,.38],[-6,-4,4,3,-.15]],trail:[[-15,0],[-6,1],[-4,6]],
      zones:[['cold-shelf',8,-25,6]]},
    {id:'O8',name:'Quill Bank',region:8,x:574,y:759,radius:16,
      shore:[[-13,-7],[-8,-12],[3,-9],[11,-4],[10,2],[13,7],[4,10],[-6,13],[-9,6],[-14,3]],
      rock:[[-3,-3,8,4,.7]],trail:[[10,5],[6,6],[-6,4],[-11,0]]},
    {id:'R1',name:'Compass Crag',region:1,x:330,y:2690,radius:32,
      shore:[[-28,0],[-24,-9],[-15,-14],[-11,-22],[-4,-19],[1,-12],[9,-11],[16,-17],[23,-12],[26,-4],[30,0],[25,10],[14,13],[5,11],[1,9],[-6,9],[-14,17],[-23,15]],
      rock:[[-13,-5,9,10,.42],[12,-1,11,8,-.45]],trail:[[-3,9],[-8,6],[-4,3],[-1,0],[-3,-6],[1,-11]],
      zones:[['warm-shelf',26,-20,6],['warm-current',38,-29,8,'fish-sunspindle'],['weed-line',-28,20,6]]},
    {id:'R2',name:'The Drowned Ring',region:2,x:1110,y:3100,radius:28,
      shore:[[24,-5],[20,-12],[10,-17],[-7,-19],[-17,-15],[-24,-6],[-25,5],[-19,13],[-7,16],[3,15],[9,18],[19,14],[25,6],[18,4],[6,8],[-6,9],[-15,5],[-16,-1],[-10,-8],[4,-10],[12,-9],[17,-3]],
      rock:[],trail:[[-5,15],[1,11],[10,14],[17,9],[19,5]],zones:[['salt-cove',17,1,5,'fish-ring-lantern'],['weed-line',29,-18,6]]},
    {id:'R3',name:'Sounding Spire',region:6,x:2080,y:1340,radius:30,
      shore:[[-12,13],[-12,6],[-18,-2],[-11,-13],[2,-24],[10,-20],[12,-11],[15,-4],[11,4],[10,13],[3,23],[-4,26],[-9,20]],
      rock:[[3,-9,7,11,.1],[-8,-6,6,4,-.56],[1,11,7,9,.25]],trail:[[-11,10],[-7,7],[-9,2],[-4,0],[-2,2]],
      zones:[['deep-slope',22,-7,6],['canyon',35,7,9,'fish-the-soundless-oar']]},
    {id:'R4',name:'The Last Cairn',region:8,x:300,y:250,radius:34,
      shore:[[-30,1],[-26,-11],[-16,-16],[-13,-24],[-6,-21],[2,-24],[15,-20],[22,-11],[28,-9],[30,1],[22,16],[13,13],[9,21],[-2,17],[-10,23],[-17,17],[-20,11],[-26,12]],
      rock:[[-15,-6,9,9,-.45],[1,-14,8,7,.2],[15,-4,7,10,-.48],[-14,12,6,4,.37],[13,9,5,4,.1]],
      trail:[[-2,17],[2,14],[-7,12],[-4,8],[-9,5],[-7,1]],lake:[1,2,7,5,.15],
      zones:[['north-lake',-2,2,4,'fish-cairn-mirror']]}
  ];

  const {hypot, sin, cos, abs} = Math;
  function measure([x,y,a,b,t]){
    const c=cos(t),s=sin(t),radius=Math.min(a,b);
    const width=hypot(a*c,b*s)*(1+2/radius);
    const height=hypot(b*c,a*s)*(1+2/radius);
    return (u,v)=>{
      const dx=u-x,dy=v-y;
      if(abs(dx)>width||abs(dy)>height)return -Infinity;
      const p=(dx*c+dy*s)/a,q=(dy*c-dx*s)/b;
      return (1-Math.sqrt(p*p+q*q))*radius;
    };
  }
  function lobes(parts){
    const masks=parts.map(measure);
    return (u,v)=>{
      let z=-Infinity;
      for(const f of masks)z=Math.max(z,f(u,v));
      return z;
    };
  }
  function edge(u,v){
    return .51*sin(u*.52+v*.26+1.4*sin(v*.54))+.45*cos(v*.78+u*.26)+
      .23*sin(u*1.95+v*1.1)+.25*cos(v*1.5-u*1.9);
  }
  function inside(u,v,points){
    let within=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [x,y]=points[i], [x1,y1]=points[j];
      if((y>v)!==(y1>v)&&u<(x1-x)*(v-y)/(y1-y)+x)within=!within;
    }
    return within;
  }
  function creek(u,v){
    return v< -7&&u>=41||v<18&&v>=-2&&abs(u+35+v*.21+1.21*sin(v*.39))<1.6||
      v>0&&(abs(u+5+3.5*sin(.27*v)+v*.16)<1.2+.055*v||
      v>5&&v<=22&&abs(u-(v-7)*1.6+10+sin(v))<2.17||
      v>2&&v<=21&&abs(u+14+v*.94+2*sin(.38*v))<1.88||
      v<22&&abs(u-18-3*sin(.55*v))<1.45);
  }
  function nearshore(coast,sites,add){
    const {x,y,dx,dy,region,keys,capes,stacks}=coast;
    const xy=(u,v)=>[x+dx*u-dy*v,y+dy*u+dx*v];
    const group=keys.map(([name,parts,landing,bank],k)=>{
      const [u,v]=parts[0], [x,y]=xy(u,v);
      return {name,x,y,id:'N'+region+'-'+(k+1),region,landing,bank};
    });
    sites.push(...group);
    const shore=lobes(capes),spires=lobes(stacks);
    const bays=keys.map(([,parts])=>lobes(parts));
    const ridges=keys.map(([,[[a,b,rx,ry,t]]])=>measure([a+.3,b-.65,rx*.8,ry*.7,t]));
    const cove=measure(region===3?[-5,3,13,12,-.26]:[1,2,8,8,-.1]);
    for(let v=-21;v<=60;v++)for(let u=-49;u<=49;u++){
      const noise=edge(u,v),cape=shore(u,v)+noise;
      const inlet=region===2?creek(u,v):(region===3||region===5)&&cove(u,v)+noise>0;
      let site=null, dry=cape>0&&!inlet, stone=region!==2&&
        (region!==3||u< -19||u>9)&&cape>(region===3?3:1.7);
      if(v>5)for(let k=0;k<keys.length;k++){
        const z=bays[k](u,v)+noise*(region===2?.53:region===3?.79:1.16);
        if(z<=0)continue;
        const ridge=ridges[k](u,v)+noise*.85;
        site=group[k];
        dry=true;
        stone=region!==2&&ridge>(region===3?.75:.12)&&z>1.4;
      }
      if(spires(u,v)+noise*.45>0){dry=true;stone=true;}
      if(dry)add(x+dx*u-dy*v,y+dy*u+dx*v,region,site,stone);
    }
  }

  function offshore(site,add,lake){
    const {x,y,radius,shore,rock,region,trail}=site;
    const peaks=lobes(rock),pool=site.lake&&measure(site.lake);
    for(let v=-radius;v<=radius;v++)for(let u=-radius;u<=radius;u++){
      if(u*u+v*v>radius*radius||!inside(u+.42*edge(u,v),v+.45*edge(v,u),shore))continue;
      if(pool&&pool(u,v)+.35*edge(u,v)>0){
        lake(x+u,y+v,site);
        continue;
      }
      let path=false;
      for(let k=1;k<trail.length;k++){
        const [a,b]=trail[k-1], dx=trail[k][0]-a,dy=trail[k][1]-b;
        const t=Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dy)/(dx*dx+dy*dy)));
        if(hypot(u-a-t*dx,v-b-t*dy)<=1.25){path=true;break;}
      }
      const stone=!path&&peaks(u,v)+edge(u,v)*.6>0;
      add(x+u,y+v,region,site,stone,path);
    }
  }

  // Keep a one-cell footprint for every painted cliff and peak. The scene's
  // existing ridge pass renders this exact solid mask and leaves trails open.
  function relief(land,w){
    const pending=new Set();
    for(const [i,p] of land)if(p.stone)pending.add(i);
    const ridges=[];
    for(const seed of pending){
      const cells=[seed],r=land.get(seed).region;
      pending.delete(seed);
      let x0=w,x1=0,y0=Infinity,y1=0;
      for(const i of cells){
        const x=i%w,y=Math.floor(i/w);
        x0=Math.min(x,x0);x1=Math.max(x,x1);
        y0=Math.min(y,y0);y1=Math.max(y,y1);
        for(const j of [i-1,i+1,i-w,i+w])if(pending.delete(j))cells.push(j);
      }
      const art={r,kind:'sc_ridge0',x:x0-1,y:y1+1,w:x1-x0+2,h:y1-y0+2,rockBase:y1+1,joinedRidge:true};
      ridges.push({art,cells:Uint32Array.from(cells).sort()});
    }
    return ridges;
  }

  // Each map owns its own small overlay. Never mutate the survey controls or
  // leave references to a previous world when switching character households.
  function prepare(m){
    if(m.w!==2176||m.h!==3264)return null;
    if(m.livingIslands)return m.livingIslands;
    const {w}=m,land=new Map(),lake=new Map(),sites=[];
    const beaches=new Map();
    const ferry=new Set((m.ferries||[]).flatMap(f=>(f.path||[]).map(([x,y])=>y*w+x)));
    const ocean=i=>m.t[i]===4&&m.b[i]===0&&!m.o?.[i]&&!m.occ?.has(i)&&!ferry.has(i)&&
      !m.freshwater?.has(i)&&!m.blackwake?.original?.has(i)&&!m.harbourHullWater?.has(i)&&
      !m.bridgeWater?.has(i)&&!m.roadFordCells?.has(i)&&!m.regionalWaterUnder?.has(i);
    function add(x,y,region,site,stone,path=false){
      const i=y*w+x;
      // Mainland lobes add material to open sea only. Older land, local ponds
      // and any intervening settlement, landing or surveyed route stay fixed.
      if(!ocean(i))return;
      land.set(i,{region,site,stone,path});
      if(site?.trail&&!stone){
        if(!beaches.has(site))beaches.set(site,[]);
        beaches.get(site).push(i);
      }
    }
    for(const c of coasts)nearshore(c,sites,add);
    for(const control of voyages){
      const site={...control};
      sites.push(site);
      offshore(site,add,(x,y,s)=>{if(ocean(y*w+x))lake.set(y*w+x,s);});
    }
    const steps=[-1,1,-w,w];
    for(const i of land.keys())if(!steps.some(d=>land.has(i+d)||m.t[i+d]!==4))land.delete(i);
    // Nearest point to each planned beach with a straight, clear approach.
    // At a workboat beach the transom needs an additional wet cell either side.
    for(const site of sites){
      if(!site.trail)continue;
      const [u,v]=site.trail[0],margin=site.id[0]==='R'?1:0;
      let best=Infinity;
      for(const i of beaches.get(site)||[]){
        if(!land.has(i))continue;
        const x=i%w,y=Math.floor(i/w),distance=(x-site.x-u)**2+(y-site.y-v)**2;
        if(distance>=best)continue;
        direction:for(const d of steps){
          const side=abs(d)===1?w:1;
          for(let n=1;n<=9;n++)for(let j=-margin;j<=margin;j++){
            const k=i+n*d+j*side;
            if(land.has(k)||lake.has(k)||!ocean(k))continue direction;
          }
          best=distance;
          site.landing=[x,y];
          site.berth=[(i+d)%w,Math.floor((i+d)/w)];
          break;
        }
      }
      if(!site.landing)throw Error('Inaccessible island '+site.id);
    }
    for(const [i,{region,stone,path}] of land){
      // Terminate the trail before the wet margin. Road tiles suppress
      // natural bank art and would cut a square notch into the beach.
      const shore=path&&steps.some(d=>!land.has(i+d)&&m.t[i+d]===4);
      m.t[i]=stone?9:path&&!shore?2:5;
      m.solid[i]=stone?1:0;
      m.b[i]=m.reg[i]=region;
      m.seen[i]=stone?0:1;
      m.keep[i]=1;
      m.surface[i]=stone||path?0:region===5?4:region===6||region===7?5:0;
    }
    for(const [i,site] of lake){
      m.b[i]=12;
      m.reg[i]=site.region;
      m.freshwater.add(i);
    }
    // Fit the first six tiles offshore. The shortest distance follows the
    // local shoreline, including the inside wall of the ring's flooded cut.
    const fringe=new Map();
    const stencil=[];
    for(let v=-6;v<=6;v++)for(let u=-6;u<=6;u++){
      const d2=u*u+v*v;
      if(d2<=36)stencil.push({d2,offset:v*w+u});
    }
    for(const [i,p] of land){
      if(!steps.some(d=>m.t[i+d]===4))continue;
      for(const {offset,d2} of stencil){
        const k=i+offset;
        if(m.t[k]!==4)continue;
        const cell=fringe.get(k);
        if(cell){
          if(cell.d2>d2){cell.d2=d2;cell.site=p.site;cell.region=p.region;cell.stone=p.stone;}
        }else if(lake.has(k)||ocean(k)){
          fringe.set(k,{d2,site:p.site,region:p.region,stone:p.stone});
        }
      }
    }
    const water=new Map(),grounds=new Map();
    const catalog=typeof FishingCatalog==='undefined'?require('../fishing_catalog'):FishingCatalog;
    function setWater(i,site,habitat,discoveryId){
      if(!grounds.has(site))grounds.set(site,new Map());
      const profiles=grounds.get(site),key=discoveryId||habitat;
      if(!profiles.has(key)){
        const {salinity,depth,substrate,cover,current}=catalog.habitats[habitat];
        const groundId='lw:'+(site.id[0]==='N'?site.id.split('-')[0]:site.id);
        profiles.set(key,Object.freeze({
          groundId,islandId:site.id,bodyId:salinity==='fresh'?'cairn-lake':'outer-sea',
          region:site.region,salinity,depth:depth==='middle'?'mid':depth,substrate,cover,current,
          habitat,openWater:salinity!=='fresh',...(discoveryId?{discoveryId}:{})
        }));
      }
      water.set(i,profiles.get(key));
    }
    for(const [i,{site,region,d2,stone}] of fringe){
      if(!site)continue;
      const x=i%w,y=Math.floor(i/w),near=site.landing;
      const landing=(x-near[0])**2+(y-near[1])**2<64;
      let kind=landing?'salt-cove':stone?'salt-reef':d2>20?'salt-shoal':
        region===2||region===3?'sand-shore':region===5||region>=6?'salt-reef':'salt-cove';
      if(site.id==='O3'&&x>site.x+8)kind='salt-reef';
      if(site.id==='N3-2'&&!landing)kind='salt-reef';
      if(site.id==='N2-1'&&!landing)kind='reed-estuary';
      if(site.id==='N2-2'&&!landing)kind='sand-shore';
      if(site.id==='N5-1'&&!landing)kind='sand-shore';
      setWater(i,site,kind);
    }
    for(const [i,s] of lake)setWater(i,s,'north-lake');
    for(const site of sites)for(const [kind,u,v,r,id] of site.zones||[]){
      for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
        const i=(site.y+v+j)*w+site.x+u+k;
        if(j*j+k*k>r*r||!(kind==='north-lake'?lake.has(i):ocean(i)))continue;
        setWater(i,site,kind,id);
      }
    }
    m.livingIslands={sites,ridges:relief(land,w),water,fringe};
    return m.livingIslands;
  }

  function fitBed(m){
    const state=m.livingIslands;
    if(!state?.fringe||!m.waterBed||!m.shoreField)return;
    const tint=[0,244,201,147,42,9];
    for(const [i,{d2,region,site,stone}] of state.fringe){
      if(m.t[i]!==4)continue;
      const x=i%m.w,y=Math.floor(i/m.w),water=state.water.get(i);
      const landing=site&&hypot(x-site.landing[0],y-site.landing[1])<6;
      const lake=water?.salinity==='fresh';
      const arch=site?.id==='O5'&&x<site.x-5&&abs(y-site.y)<3;
      // The saddle runs into the western cove. The exposed ridge
      // still drops straight into the tarn on the opposite side.
      const escarpment=lake&&y<site.y-1&&x>site.x+1;
      const drop=stone||arch||escarpment||site?.id==='R3'&&x>site.x+8;
      const material=drop?4:lake?(x<site.x-2?3:y>=site.y+5?1:2):landing?1:region===2?3:region===5?6:region===3?1:2;
      const distance=Math.sqrt(d2);
      const shelf=lake?(x<site.x-2?2.2:1.5):landing?3:region===2?3.5:region===3?2.6:region===7?.8:1.5;
      const level=drop?distance<2?4:5:
        d2===1&&[1,3,6].includes(material)?1:
        distance<=shelf*.67?2:distance<=shelf?3:distance<shelf+2.4?4:5;
      m.waterBed[i]=material*8+level;
      m.shoreField[i]=tint[level];
    }
    // Distance, bank and slope are now represented by the packed bed.
    state.fringe=null;
  }

  function profile(m,x,y){
    if(!m?.livingIslands||!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=m.w||y<0||y>=m.h)return null;
    const i=y*m.w+x;
    return m.t[i]===4?m.livingIslands.water.get(i)||null:null;
  }
  return Object.freeze({prepare,fitBed,profile});
})();
if(typeof module!=='undefined')module.exports=LivingIslands;
