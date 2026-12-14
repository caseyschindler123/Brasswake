/* Match the water sampled by the same cast opportunity used by the scene. */
const FishingHabitats = (() => {
  const legends = {
    'bellwater-tench': {bodies:['central-lake'],regions:[4],hint:'Reedy coves around Central Lake at dawn or dusk.'},
    'lamplight-char': {bodies:['central-lake','highwatch-north-lake'],regions:[3,4,6,7],hint:'Cold water in Central Lake and Highwatch’s North Lake.'},
    'starwake-sail': {sites:['western-warm-current'],access:'boat',regions:[1],hint:'The western current off Tallyport at dusk. Bring an offshore boat.'},
    'needleback': {bodies:['wild-pool:3'],access:'shore',regions:[6],hint:'A small, still wilderness pond in Kell.'},
    'silt-crown': {bodies:['aldermoot-river'],regions:[8],hint:'The slow edges of Aldermoot Run.'},
    'cinder-veil': {bodies:['cinderwick-spring'],regions:[5],hint:'Weedy margins in Cold Spring Pond at dusk.'},
    'lantern-thread': {bodies:['kell-cave-pool'],access:'shore',regions:[6],hint:'Still cave-mouth water near Kell.'},
    'north-glass': {bodies:['highwatch-north-lake'],regions:[7],hint:'Rocky water along Highwatch’s North Lake.'},
    'islet-ribbon': {sites:['black-sand-islet'],access:'boat',regions:[5],hint:'Open water close to Black Sand Islet.'},
    'frost-shelf-ray': {bounds:[1647,220,7],access:'boat',regions:[7],hint:'The outer shelf off Highwatch. Bring an offshore boat.'},
    'shingle-crown': {sites:['shingle-reef'],access:'boat',regions:[6],hint:'The salt reef off Kell.'},
    'reedfire-pike': {bodies:['brackwater-pocket','haverly-reed-pond'],regions:[2,3],hint:'Among reeds in Brackwater’s Freshwater Pocket and Haverly’s Reed Pond.'},
  };
  function waterMatches(key,water) {
    const rule=legends[key];
    if(!rule)return true;
    if(!water || !rule.regions.includes(water.region))return false;
    if(rule.bounds){
      const [x,y,radius]=rule.bounds;
      const point=water.waterTile;
      if(water.bodyId!=='outer-sea' || !water.openWater || water.depth!=='deep' ||
          !point || Math.hypot(point[0]-x,point[1]-y)>radius)return false;
    }
    return (!rule.access || rule.access===water.access) &&
      (!rule.bodies || rule.bodies.includes(water.bodyId)) &&
      (!rule.sites || rule.sites.includes(water.groundId)) && water.patchReachable!==false;
  }
  function entry(key) {
    const rule=legends[key];
    return rule ? {...rule,regions:[...rule.regions],
      ...(rule.bounds?{bounds:[...rule.bounds]}:{}),...(rule.bodies?{bodies:[...rule.bodies]}:{}),...(rule.sites?{sites:[...rule.sites]}:{})} : null;
  }
  return Object.freeze({entry,waterMatches});
})();
if(typeof module!=='undefined')module.exports=FishingHabitats;
