/* Animal-free plates, with the contact plane stored as percentages of the image. */
const TamingHabitats = (() => {
  const plates = {
    'reed-bank': {region:2,name:'Reed bank',tag:'bank',ground:[56,86],water:[44,75],perch:[75,62],overhead:[53,37]},
    'willow-wood': {region:2,name:'Willow wood',tag:'ground',ground:[56,86],water:[47,80],perch:[74,57],overhead:[54,34]},
    'tidal-inlet': {region:2,name:'Tidal inlet',tag:'shallows',ground:[57,85],water:[44,74],perch:[71,62],overhead:[53,33]},
  };
  function compatible(animal) {
    return Object.keys(plates).filter(id=>plates[id].region===animal.region&&
      (!animal.habitats||animal.habitats.includes(plates[id].tag)));
  }
  function select(animal, sight) {
    const options=compatible(animal);
    if(options.includes(sight.attempt?.plate))return sight.attempt.plate;
    if(!options.length)return null;
    const preferred=options.filter(id=>plates[id].tag===sight.terrain);
    const index=(sight.life+(sight.epoch||0))%options.length;
    return preferred.length&&index===0 ? preferred[0] : options[index];
  }
  const url = id => Object.hasOwn(plates,id) ? 'art/taming/'+id+'.webp' : '';
  return {plates,compatible,select,url};
})();
if(typeof module!=='undefined')module.exports=TamingHabitats;
