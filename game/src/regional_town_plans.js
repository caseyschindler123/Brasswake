/* World coordinates, ground materials and architect parcels for regional construction. */
const RegionalTownPlans = (() => {
  // Each line is [width in tiles, ground tile, successive center cells].
  // Civic space is [west, north, east, south, rounded corner, ground tile].
  const regions = [null, null,
    { // Brackwater: two arms of a plank fork, smaller working decks at the junction.
      frame:[602,1005,664,1038], base:1,
      routes:[[3,6,[[604,1023],[618,1023],[630,1017],[649,1017],[652,1014],[652,998]]],
        [2,6,[[632,1017],[635,1025],[645,1027],[661,1026]]],
        [2,6,[[612,1023],[618,1031],[633,1033]]],
        [2,6,[[625,1014],[641,1014],[647,1012],[653,1005]]]],
      courts:[[626,1014,636,1023,2,6],[616,1017,621,1022,1,6]],
      greens:[[629,1027,633,1030,1,1],[646,1021,650,1024,1,1]] },
    { // Haverly: wagon loop around common ground, with a narrow school lane.
      frame:[538,745,600,794], base:1,
      routes:[[3,2,[[539,775],[549,775],[555,768],[572,766],[585,764],[598,764]]],
        [3,2,[[549,775],[554,781],[562,783],[575,782],[586,780],[590,770],[585,764]]],
        [2,2,[[563,767],[562,760],[564,753],[569,745]]],
        [2,2,[[580,782],[582,790],[590,790]]]],
      courts:[[555,765,575,768,1,2],[559,770,577,779,3,1]],
      greens:[[561,772,574,777,2,1]] },
    { // Four Fords: broad stone mouth, two narrow spokes and a turning court.
      frame:[315,682,383,727], base:1,
      routes:[[4,3,[[314,708],[329,708],[338,705],[346,704],[357,700],[381,701]]],
        [3,3,[[345,704],[353,709],[356,716],[372,715],[378,707],[381,701]]],
        [2,2,[[339,705],[330,699],[335,692],[341,690],[350,685]]],
        [2,2,[[356,716],[353,722],[346,724],[340,724]]]],
      courts:[[339,701,355,707,2,3],[336,713,346,720,2,2]],
      greens:[[344,709,350,714,1,1]] },
    { // Cinderwick: weights on the main street, hot workshops in the outer yards.
      frame:[66,501,138,546], base:5,
      routes:[[4,3,[[72,516],[89,518],[101,518],[112,518],[122,516],[134,516]]],
        [3,3,[[105,518],[110,529],[120,531],[132,531]]],
        [2,2,[[82,517],[88,526],[85,533],[79,535]]],
        [2,2,[[110,529],[108,539],[94,542]]],
        [2,2,[[101,518],[104,512],[108,506]]]],
      courts:[[84,515,100,520,1,3],[114,528,124,533,1,3]],
      greens:[[96,524,100,528,1,5]] },
    { // Kell: lower court, a turning incline and a clear archive terrace.
      frame:[583,406,642,458], base:1,
      routes:[[4,3,[[586,435],[596,435],[606,435],[619,435],[634,435],[640,435]]],
        [3,3,[[604,434],[602,428],[589,426],[589,421],[597,419],[610,423],[619,423]]],
        [2,2,[[601,436],[600,443],[594,449]]],
        [2,3,[[619,435],[624,442],[617,446],[615,455]]],
        [2,2,[[627,433],[632,437],[632,440],[636,445]]]],
      courts:[[596,432,616,437,2,3],[608,421,619,424,1,3]],
      greens:[[605,427,615,430,1,1]] },
    { // Highwatch: wind-sheltered lodge court and a low track across the pass.
      frame:[610,134,668,176], base:1,
      routes:[[3,3,[[614,165],[626,164],[634,155],[640,153],[642,148]]],
        [3,3,[[634,155],[643,156],[650,162],[661,162],[668,169]]],
        [2,2,[[616,174],[629,174],[638,173],[647,174],[658,172],[665,175]]],
        [2,3,[[621,162],[624,156],[626,150],[632,147]]]],
      courts:[[632,149,645,155,2,3],[648,159,658,164,1,3]],
      greens:[[632,157,637,160,1,1],[637,166,641,171,1,1]] },
    { // Aldermoot: a marble civic axis, narrower side lanes and separate greens.
      frame:[251,136,409,264], base:1,
      routes:[[5,3,[[330,135],[330,160],[330,180],[330,201],[330,234],[330,265]]],
        [4,3,[[250,200],[277,200],[312,200],[330,200],[351,200],[380,200],[411,200]]],
        [3,3,[[287,142],[285,162],[287,184],[287,199],[287,228],[285,249]]],
        [3,3,[[369,142],[368,167],[372,181],[370,202],[374,225],[375,246]]],
        [3,2,[[251,249],[268,249],[290,249],[312,249],[330,249]]],
        [3,3,[[268,176],[290,175],[315,174],[329,174],[348,175],[371,175],[393,177]]],
        [3,2,[[269,223],[301,224],[330,225],[359,225],[392,223]]],
        [2,2,[[259,163],[271,165],[279,170],[286,172]]],
        [2,2,[[389,191],[392,204],[398,217],[397,231],[385,236]]]],
      courts:[[316,157,346,169,3,3],[310,196,343,214,3,3],[351,194,373,204,2,3],
        [300,217,312,223,2,3],[268,205,280,216,2,3]],
      greens:[[319,164,324,169,1,1],[336,164,343,170,1,1],[314,204,321,210,2,1],
        [336,205,341,211,1,1],[337,234,352,244,2,1],[280,190,286,195,1,1],
        [356,213,366,218,2,1],[304,184,311,195,1,1],[348,181,354,191,1,1],
        [306,232,322,243,2,1],[370,150,379,159,2,1]] },
  ];
  const architects = [null,
    [321,924,5,5,'south',1,[[322,929]]],
    [653,1022,6,5,'east',3,[[659,1025]]],
    [558,755,6,5,'south',4,[[562,760],[562,761],[562,762],[562,763],[562,764]]],
    [324,692,6,5,'east',3,[[330,695],[330,696],[330,697],[330,698],[330,699],[331,699],[332,699],[333,699],[334,699],[335,699],[336,699]]],
    [102,523,6,5,'east',1,[[108,524]]],
    [627,439,5,5,'east',1,[[632,440],[632,439],[632,438],[632,437],[632,436]]],
    [620,148,4,5,'east',2,[[624,150],[625,150],[626,150]]],
    [321,185,6,5,'south',4,[[325,190],[326,190],[327,190],[328,190]]],
  ];

  function distance(x,y,[ax,ay],[bx,by]){
    const dx=bx-ax,dy=by-ay;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(x-ax-dx*t,y-ay-dy*t);
  }

  function inCourt(x,y,[left,top,right,bottom,corner]){
    if(x<left||x>right||y<top||y>bottom)return false;
    return Math.min(x-left,right-x)+Math.min(y-top,bottom-y)>=corner;
  }

  function layout(r,open,doors){
    const plan=regions[r],cells=new Map();
    if(!plan)return cells;
    const [left,top,right,bottom]=plan.frame;
    const index=(x,y)=>(y-top)*(right-left+1)+x-left;
    const within=(x,y)=>x>=left&&x<=right&&y>=top&&y<=bottom;
    const add=(x,y,tier,tile)=>{if(within(x,y)&&open(x,y))cells.set(index(x,y),{x,y,tier,tile});};
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      add(x,y,'yard',plan.base);
      for(const box of plan.courts)if(inCourt(x,y,box))add(x,y,'court',box[5]);
      for(const [w,tile,points] of plan.routes){
        if(points.slice(1).some((b,i)=>distance(x,y,points[i],b)<=w/2))add(x,y,w>=3?'main':'lane',tile);
      }
      for(const box of plan.greens)if(inCourt(x,y,box)&&cells.get(index(x,y))?.tier!=='main')add(x,y,'green',box[5]);
    }
    // Find all local thresholds' nearest public route with one multi-source flood.
    const q=[...cells.values()].filter(c=>['main','lane','court'].includes(c.tier)&&c.tile>=2);
    const predecessor=new Map(q.map(p=>[index(p.x,p.y),null]));
    for(let i=0;i<q.length;i++){
      const p=q[i];
      for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
        const x=p.x+dx,y=p.y+dy,j=index(x,y);
        if(!within(x,y)||!open(x,y)||predecessor.has(j))continue;
        predecessor.set(j,p);
        q.push({x,y});
      }
    }
    for(const {x,y} of doors){
      if(!within(x,y))continue;
      let p={x,y};
      while(predecessor.get(index(p.x,p.y))){
        const old=cells.get(index(p.x,p.y));
        if(old?.tier!=='walk')add(p.x,p.y,'walk',r===2?6:r===3||r===7?2:3);
        p=predecessor.get(index(p.x,p.y));
      }
    }
    return cells;
  }
  return {regions,architects,layout};
})();
if(typeof module!=='undefined')module.exports=RegionalTownPlans;
