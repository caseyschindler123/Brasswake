/* Regional wildlife IDs match the wildlife painting manifest and hunt records.
   New species use one stall and keep companion-only capabilities. */
const TamingCatalog = (() => {
  const bands=[0,15,30,45,60,75,85,95];
  const scarcity=[[1,1],[.6,3],[.25,6],[.1,12]];
  const regional = [
    [
      ['a09','Harbour Seal',2,2,'food:fish','Sheltered harbour shallows',['shallows'],'water',37],
      ['a10','Pelican',1,1,'food:fish','On the tidal shore and old pilings',['bank','shallows'],'perch',25],
      ['a11','Dock Cat',0,0,'food:fish','Weathered quayside',['ground'],'ground',23],
      ['a12','Oystercatcher',0,0,'food:fish','Tidal beaches and banks',['bank'],'ground',19],
    ],[
      ['a13','Grey Heron',2,1,'food:fish','Reed banks and quiet inlets',['bank','shallows'],'ground',24],
      ['a14','River Otter',3,2,'food:marshpike','Shallow bends beside the reed banks',['bank','shallows'],'water',32],
      ['a15','Bullfrog',0,0,'food:meat','Muddy banks and shallow pools',['bank','shallows'],'ground',15],
      ['a16','Mallard',1,0,'oats','Sheltered pools and inlets',['bank','shallows'],'water',23],
    ],[
      ['a18','Badger',3,2,'food:meat','Stony burrow banks and hedgerows',['rock','hedge'],'ground',31],
      ['a19','Grey Partridge',0,0,'oats','Grass and hedgerow edges',['ground','hedge'],'ground',20],
      ['a20','Stoat',2,1,'food:meat','Stony slopes and cover',['rock','hedge'],'ground',25],
    ],[
      ['a21','Hedgehog',0,0,'food:meat','Orchard edges and open meadow',['ground','hedge'],'ground',20],
      ['a22','Barn Owl',3,2,'food:meat','Sheltered barn edges and branches',['hedge'],'perch',26],
      ['a23','Greylag Goose',1,1,'oats','Low banks and grazing meadow',['bank','ground'],'ground',28],
      ['a24','Brown Hare',2,1,'carrot','Meadow and orchard edges',['ground','hedge'],'ground',24],
    ],[
      ['a25','Fire Salamander',4,2,'food:meat','Sheltered rock hollows',['hollow','rock'],'ground',27],
      ['a26','Raven',2,1,'food:meat','Dark scree and overhanging rocks',['rock','hollow'],'perch',22],
      ['a27','Rock Lizard',1,0,'food:meat','Dry stone and terrace margins',['rock','ground'],'ground',22],
      ['a28','Mouflon',5,2,'pear','Open terraces along the slopes',['ground','rock'],'ground',39],
    ],[
      ['a29','Horseshoe Bat',3,1,'food:meat','Sheltered cave-mouth ledges and vaults',['rock','hollow'],'overhead',23],
      ['a30','Olm',6,3,'food:fish','Shallow limestone pools',['shallows'],'water',27],
      ['a31','Cave Cricket',1,0,'oats','Dry caverns and crevices',['hollow'],'ground',15],
      ['a32','Cave Mole',4,2,'food:meat','Loose cavern floors and margins',['hollow','rock'],'ground',22],
    ],[
      ['a33','Arctic Fox',5,2,'food:meat','Snowy clearings and sheltered ledges',['ground','rock','snow'],'ground',29],
      ['a34','Snow Hare',3,1,'carrot','Sheltered clearings and snowfield edges',['ground','snow'],'ground',25],
      ['a36','Ptarmigan',4,1,'oats','Rocky ledges and exposed snow',['rock','snow'],'ground',21],
    ],[
      ['a37','White Pigeon',0,0,'oats','Cobbled lanes and stone ledges',['ground','hedge'],'perch',19],
      ['a38','Peacock',4,2,'oats','Garden verges and courtyards',['hedge','ground'],'ground',35],
      ['a39','Swan',5,2,'oats','The shallow edge of ornamental water',['shallows'],'water',34],
      ['a40','Stray Terrier',1,1,'food:meat','Cobbled lanes near garden cover',['ground','hedge'],'ground',28],
    ],
  ];
  const animals=Object.fromEntries(regional.flatMap((rows,index)=>rows.map(
    ([sprite,name,band,rarity,food,habitat,habitats,pose,profileSize])=>{
      const [chance,guarantee]=scarcity[rarity];
      return [sprite,{sprite,name,region:index+1,gate:bands[band],circle:band+1,rarity,food,habitat,habitats,pose,profileSize,chance,guarantee}];
    })));
  Object.assign(animals, {
    'marsh-boar': {name:'Marsh boar',sprite:'a3',region:2,gate:85,circle:7,rarity:3,
      food:'clover',habitat:'Reeded banks beyond Brackwater',habitats:['bank'],pose:'ground',
      profileSize:35,chance:.08,guarantee:14,legend:true},
    'terrace-fox': {name:'Terrace fox',sprite:'a4',region:5,gate:95,circle:8,rarity:3,
      food:'food:meat',habitat:'Dry scree above Cinderwick',habitats:['rock'],pose:'ground',
      profileSize:26,chance:.08,guarantee:14,legend:true},
  });
  animals.a30={...animals.a30,legend:true};
  function index(animals,page=0) {
    const entries=Object.entries(animals).sort(([id,a],[other,b])=>a.gate-b.gate||
      a.name.localeCompare(b.name,'en')||id.localeCompare(other,'en'));
    const pages=Math.max(1,Math.ceil(entries.length/6)), current=Math.min(pages-1,Math.max(0,Math.trunc(page)||0));
    return {entries:entries.slice(current*6,current*6+6),current,pages};
  }
  return {animals,bands,index};
})();
if(typeof module!=='undefined')module.exports=TamingCatalog;
