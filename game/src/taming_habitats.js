/* Animal-free plates, with the contact plane stored as percentages of the image. */
const TamingHabitats = (() => {
  const plates = {
    'reed-bank': {region:2,name:'Reed bank',tag:'bank',ground:[56,86],water:[44,75],perch:[75,62],overhead:[53,37]},
    'willow-wood': {region:2,name:'Willow wood',tag:'ground',ground:[56,86],water:[47,80],perch:[74,57],overhead:[54,34]},
    'tidal-inlet': {region:2,name:'Tidal inlet',tag:'shallows',ground:[57,85],water:[61,63],perch:[71,62],overhead:[53,33]},
  };
  // The other regions reuse painted game scenery. Framing preserves the foreground
  // at the contact specified for each pose. The source images stay in their art packs.
  const scenery=[
    [1,'tidal-beach','Tidal beach','bank','taming/tidal-inlet.webp','20% 72%',1.09,[56,88],[38,77],[26,68],[58,35]],
    [1,'harbour-shallows','Sheltered harbour shallows','shallows','bg/I01.jpg','69% 34%',1.32,[68,88],[50,43],[80,59],[56,31]],
    [1,'weathered-quay','Weathered quayside','ground','bg/I01.jpg','35% 66%',1.03,[57,85],[44,51],[29,72],[55,38]],
    [3,'grassy-slope','Grassy hill slope','ground','bg/I03.jpg','55% 57%',1.03,[55,85],[48,76],[64,66],[48,35]],
    [3,'field-hedge','Hedgerow field edge','hedge','bg/I04.jpg','15% 37%',1.23,[52,88],[37,77],[78,61],[52,36]],
    [3,'burrow-bank','Stony burrow bank','rock','bg/I03.jpg','95% 53%',1.35,[64,90],[49,77],[74,65],[56,34]],
    [4,'grazing-meadow','Grazing meadow','ground','bg/I04.jpg','56% 62%',1.03,[57,88],[39,78],[70,57],[44,38]],
    [4,'orchard-edge','Orchard edge','hedge','taming/willow-wood.webp','77% 36%',1.16,[49,87],[45,74],[85,61],[55,31]],
    [4,'river-ford','Shallow river ford','bank','bg/I02.jpg','64% 42%',1.15,[62,88],[43,61],[75,64],[56,36]],
    [5,'dry-terrace','Dry terrace','ground','bg/I05.jpg','42% 76%',1.04,[58,90],[46,78],[75,63],[51,34]],
    [5,'dark-scree','Dark scree slope','rock','bg/I05.jpg','92% 38%',1.28,[54,87],[42,75],[74,68],[54,35]],
    [5,'rock-hollow','Sheltered rock hollow','hollow','bg/I13.jpg','48% 64%',1.12,[54,90],[40,74],[74,58],[56,32]],
    [6,'cave-ledge','Cave-mouth ledge','rock','bg/I06.jpg','85% 40%',1.2,[54,90],[42,74],[75,61],[57,24]],
    [6,'limestone-pool','Limestone pool','shallows','bg/I10.jpg','30% 36%',1.1,[64,86],[50,55],[72,55],[56,28]],
    [6,'dry-cavern','Dry cavern floor','hollow','bg/I12.jpg','56% 55%',1.03,[56,86],[44,73],[74,56],[62,29]],
    [7,'snowy-clearing','Snowy forest clearing','ground','bg/I07.jpg','17% 46%',1.2,[54,87],[43,76],[74,66],[57,35]],
    [7,'alpine-ledge','Sheltered alpine ledge','rock','bg/I07.jpg','91% 43%',1.35,[65,88],[48,77],[74,64],[57,35]],
    [7,'wind-cut-snow','Wind-cut snowfield','snow','bg/I07.jpg','50% 79%',1.03,[54,87],[44,76],[71,67],[57,35]],
    [8,'cobbled-lane','Cobbled lane','ground','bg/I08.jpg','36% 63%',1.12,[57,88],[44,73],[76,56],[55,34]],
    [8,'garden-verge','Garden verge','hedge','bg/I08.jpg','88% 45%',1.32,[66,90],[44,76],[76,60],[54,34]],
    [8,'ornamental-pool','Sheltered ornamental pool','shallows','bg/I09.jpg','52% 37%',1.15,[66,85],[48,48],[77,58],[54,34]],
  ];
  for(const [region,id,name,tag,source,framing,zoom,ground,water,perch,overhead] of scenery){
    plates[id]={region,name,tag,source,framing,zoom,ground,water,perch,overhead};
  }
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
  const url = id => Object.hasOwn(plates,id) ? 'art/'+(plates[id].source||'taming/'+id+'.webp') : '';
  return {plates,compatible,select,url};
})();
if(typeof module!=='undefined')module.exports=TamingHabitats;
