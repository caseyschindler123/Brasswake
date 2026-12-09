// Revision 4 is a surface-grid migration. Venue and dungeon floor coordinates remain local.
const WorldExpansionSave = ((geography) => {
  const revision=4;
  const ecology=typeof OutdoorEcology==='undefined'?require('./outdoor_ecology'):OutdoorEcology;
  const farm=typeof Farm==='undefined'?require('./farm'):Farm;
  const movedRooms=[
    {id:"dojo-1",x:329,y:922,w:13,h:7,dx:3},
    {id:"casino-1",x:315,y:936,w:14,h:7,dx:-2},
    {id:"cartographer-1",x:323,y:910,w:8,h:7,dx:-1},
    {id:"building-1-335-909",x:334,y:910,w:5,h:4,dx:1},
  ];
  const record=value=>value&&typeof value==="object"&&!Array.isArray(value);
  const oldPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&
    p[0]>=0&&p[0]<768&&p[1]>=0&&p[1]<1152;
  function surface(point,r,bodyId,venueId){
    if(!oldPoint(point))return point;
    const [x,y]=point;
    if(bodyId==="central-lake")return [x+791,y+990];
    const region=geography.surveyedTowns[r]?r:geography.surveyedRegion(x,y);
    const room=region===1&&movedRooms.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&
      (y<b.y+b.h||y===b.y+b.h&&venueId?.startsWith(b.id)));
    return geography.fromTownSurvey(region,x+(room?.dx||0),y);
  }
  function movePair(object,r,bodyId){
    if(record(object)&&oldPoint([object.x,object.y]))
      [object.x,object.y]=surface([object.x,object.y],r,bodyId);
  }
  function moveHome(home){
    if(!record(home)||!oldPoint([home.x,home.y]))return;
    const [oldX,oldY]=[home.x,home.y];
    movePair(home,home.r);
    const dx=home.x-oldX,dy=home.y-oldY;
    const tile=key=>{
      if(typeof key!=='string'||!/^\d+,\d+$/.test(key))return key;
      const [x,y]=key.split(',').map(Number);
      return (x+dx)+','+(y+dy);
    };
    if(Array.isArray(home.land))home.land=home.land.map(tile);
    if(record(home.gate))home.gate={...home.gate,from:tile(home.gate.from),to:tile(home.gate.to)};
    for(const stall of Object.values(home.stalls||{})){
      if(record(stall)&&Number.isInteger(stall.x)&&Number.isInteger(stall.y)){
        stall.x+=dx;stall.y+=dy;
      }
    }
    if(record(home.cleared)){
      home.cleared=Object.fromEntries(Object.entries(home.cleared).map(([id,object])=>{
        if(!record(object))return [id,object];
        const key=tile(object.key);
        const migratedId=id===object.key+':'+object.scenery?key+':'+object.scenery:id;
        return [migratedId,{...object,key,
          ...(object.id===id?{id:migratedId}:{})}];
      }));
    }
  }
  function migrateSlot(slot){
    if(!record(slot)||slot.wv>=revision)return;
    const fleet=Array.isArray(slot.boats?.fleet)?slot.boats.fleet:[];
    const active=fleet.find(boat=>boat?.id===slot.boats.active);
    if(slot.pos)slot.pos=surface(slot.pos,active?undefined:slot.region,active?.bodyId,slot.interior?.id);
    if(slot.interior?.back)slot.interior.back=surface(slot.interior.back,slot.region,undefined,slot.interior.id);
    if(slot.dungeon?.back)slot.dungeon.back=surface(slot.dungeon.back,slot.dungeon.r);
    if(slot.deathPending?.at)slot.deathPending.at=surface(slot.deathPending.at,slot.deathPending.r);
    movePair(slot.remains,slot.remains?.r);
    for(const body of Object.values(slot.surfaceBodies||{}))movePair(body,body?.r);
    for(const boat of fleet){
      if(!record(boat))continue;
      movePair(boat,undefined,boat.bodyId);
      if(boat.land)boat.land=surface(boat.land,undefined,boat.bodyId);
    }
    slot.wv=revision;
  }
  function migrateWorld(world){
    if(!record(world))return;
    for(const slot of world.slots||[])migrateSlot(slot);
    if(world.wv>=revision)return;
    for(const home of world.homes||[])moveHome(home);
    for(const [key,patch] of Object.entries(world.farm?.patches||{})){
      if(!Array.isArray(patch?.pos))continue;
      const parts=key.split(':');
      const region=parts[0]==='ecology'?ecology.routes[parts[1]]?.region:Number(parts[0]);
      patch.pos=surface(patch.pos,patch.region??patch.r??region);
    }
    for(const [species,sighting] of Object.entries(world.farm?.sightings||{}))
      if(Array.isArray(sighting?.pos))sighting.pos=surface(sighting.pos,farm.animals[species]?.region);
    for(const actor of world.adventurers?.people||[]){
      if(!actor?.scene&&Array.isArray(actor?.at))actor.at=surface(actor.at,actor.region);
    }
    world.wv=revision;
  }
  function migrateFishing(world,active,index,worldId,waterAt,stanceAt,now){
    const marker="fishingLayout";
    if(world[marker]>=revision&&world.slots.every(s=>!s||s[marker]>=revision))return null;
    const fishing=typeof WorldExpansionFishing==='undefined'?require('./world_expansion_fishing'):WorldExpansionFishing;
    const legacy=typeof LegacyFishingWater==='undefined'?require('./legacy_fishing_water'):LegacyFishingWater;
    const casts=typeof FishingCast==='undefined'?require('./fishing_cast'):FishingCast;
    const originals=world.slots.map((s,i)=>i===index&&active?.path?active:s);
    const candidate={...world,slots:originals.map(s=>s&&({...s,
      ...(s.fishingCast?{fishingCast:structuredClone(s.fishingCast)}:{})
    }))};
    const options={moveSurface:surface,legacyWaterAt:legacy.at,currentWaterAt:waterAt,currentStanceAt:stanceAt,
      now,revision,worldId,marker,
      matchesWater:({source,water})=>source.bodyId==="tallyport-river"&&
        water.bodyId==="central-lake"&&water.name===(source.salinity==="brackish"?"Tallyport Estuary":"Tallyport River"),
    };
    let result=fishing.migrate(candidate,options),retired=0;
    if(!result.ok){
      for(const {id} of result.unresolved)for(const s of candidate.slots){
        const book=s?.fishingCast;
        if(book?.active?.id===id){
          if(!casts.retireSurveyCast(s,worldId,id,now))throw Error("Unresolved paid fishing cast "+id);
          retired++;
        }else if(book?.last?.id===id&&book.last.landing){
          const landing=book.last.landing;
          landing.legacyWaterTile=landing.waterTile;
          delete landing.waterTile;
        }
      }
      result=fishing.migrate(candidate,options);
      if(!result.ok)throw Error("Could not restore the saved fishing record");
    }
    if(candidate.fishingWater)world.fishingWater=candidate.fishingWater;
    world[marker]=revision;
    for(const [i,s] of originals.entries()){
      if(!s)continue;
      if(candidate.slots[i].fishingCast)s.fishingCast=candidate.slots[i].fishingCast;
      s[marker]=revision;
    }
    return {...result,retired};
  }
  return {revision,migrateWorld,migrateFishing};
})(typeof module==='undefined'?Geography:require('./geography'));
if(typeof module!=='undefined')module.exports=WorldExpansionSave;
